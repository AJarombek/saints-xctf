"""
Session routes in the SaintsXCTF API.  Used by the website to sign in and out with a cookie.
Author: Andrew Jarombek
Date: 12/22/2026
"""

import asyncio

import aiohttp
from flask import Blueprint, Response, abort, current_app, jsonify, request
from flasgger import swag_from

from utils.jwt import get_token_claims
from utils.sessions import (
    delete_session_cookie,
    get_bearer_token,
    request_token,
    set_session_cookie,
)

session_route = Blueprint("session_route", __name__, url_prefix="/v2/session")


@session_route.route("", methods=["POST", "DELETE"])
@swag_from("swagger/sessionRoute/sessionPost.yml", methods=["POST"])
@swag_from("swagger/sessionRoute/sessionDelete.yml", methods=["DELETE"])
def session() -> Response:
    """
    Endpoints for starting, renewing and ending the session of a user on the website.
    :return: JSON representation of the session.
    """
    if request.method == "POST":
        """[POST] /v2/session"""
        return session_post()

    if request.method == "DELETE":
        """[DELETE] /v2/session"""
        return session_delete()

    return abort(404)


@session_route.route("/links", methods=["GET"])
@swag_from("swagger/sessionRoute/sessionLinks.yml", methods=["GET"])
def session_links() -> Response:
    """
    Endpoint for information about the session API endpoints.
    :return: Metadata about the session API.
    """
    if request.method == "GET":
        """[GET] /v2/session/links"""
        return session_links_get()

    return abort(404)


def session_post() -> Response:
    """
    Sign in with a username and password.  Without them, renew the session of the user who is signed in.
    :return: A response object for the POST API request.
    """
    body = request.get_json(silent=True)

    if isinstance(body, dict) and "username" in body:
        credentials = {
            "clientId": body["username"],
            "clientSecret": body.get("password"),
        }
        error, error_status = "Invalid username and password combination.", 400
    elif get_bearer_token():
        credentials = {"token": get_bearer_token()}
        error, error_status = "The session has ended.", 401
    else:
        return abort(401)

    try:
        token = asyncio.run(request_token(credentials))
    except (aiohttp.ClientError, TimeoutError) as e:
        current_app.logger.error(f"The auth service failed: {type(e).__name__}")
        return abort(500)

    if token is None:
        response = jsonify(
            {
                "self": "/v2/session",
                "signed_in": False,
                "username": None,
                "error": error,
            }
        )
        response.status_code = error_status

        if error_status == 401:
            delete_session_cookie(response)

        return response

    response = jsonify(
        {
            "self": "/v2/session",
            "signed_in": True,
            "username": get_token_claims(token)["sub"],
        }
    )
    response.status_code = 201
    set_session_cookie(response, token)
    return response


def session_delete() -> Response:
    """
    Sign out.
    :return: A response object for the DELETE API request.
    """
    response = Response(status=204)
    delete_session_cookie(response)
    return response


def session_links_get() -> Response:
    """
    Get all the other session API endpoints.
    :return: A response object for the GET API request
    """
    response = jsonify(
        {
            "self": "/v2/session/links",
            "endpoints": [
                {
                    "link": "/v2/session",
                    "verb": "POST",
                    "description": "Sign in, or renew the session of the current user.",
                },
                {
                    "link": "/v2/session",
                    "verb": "DELETE",
                    "description": "Sign out.",
                },
            ],
        }
    )
    response.status_code = 200
    return response
