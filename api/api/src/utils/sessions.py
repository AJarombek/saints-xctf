"""
Helper functions for sessions in a cookie.  The website uses a cookie, so that scripts on the page can't read the token.
The iOS app doesn't use it, and sends its token in the Authorization header.
Author: Andrew Jarombek
Date: 12/22/2026
"""

import time
from typing import Optional
from urllib.parse import urlsplit

import aiohttp
from flask import Response, current_app, request

from utils.jwt import get_token_claims

# Browsers only accept a cookie with this prefix from the website itself, over HTTPS.
SESSION_COOKIE = "__Host-session"

SAFE_METHODS = ("GET", "HEAD", "OPTIONS")


def use_session_cookie() -> None:
    """
    Before a request, use the token in the session cookie as the Authorization header, unless there already is one.
    Requests that change something only count as signed in when they come from the website itself.
    """
    token = request.cookies.get(SESSION_COOKIE)

    if not token or get_bearer_token():
        return

    if request.method in SAFE_METHODS or is_same_origin():
        request.environ["HTTP_AUTHORIZATION"] = f"Bearer {token}"


def get_bearer_token() -> str:
    """
    Get the token from the Authorization header of the current request.
    :return: The token, or an empty string if there is none.
    """
    return request.headers.get("Authorization", "").removeprefix("Bearer").strip()


def is_same_origin() -> bool:
    """
    Check that a browser sent the current request from a page of the website.
    :return: True if the page has the same origin as the API, False otherwise.
    """
    fetch_site = request.headers.get("Sec-Fetch-Site")

    if fetch_site:
        return fetch_site == "same-origin"

    # Older browsers only send the origin.
    return urlsplit(request.headers.get("Origin", "")).netloc == request.host


def set_session_cookie(response: Response, token: str) -> None:
    """
    Keep a token in the session cookie until it expires.
    :param response: The response to add the cookie to.
    :param token: JWT of the user.
    """
    response.set_cookie(
        SESSION_COOKIE,
        token,
        max_age=get_token_claims(token)["exp"] - int(time.time()),
        secure=True,
        httponly=True,
        samesite="Strict",
    )


def delete_session_cookie(response: Response) -> None:
    """
    Remove the session cookie.
    :param response: The response that removes the cookie.
    """
    response.delete_cookie(
        SESSION_COOKIE, secure=True, httponly=True, samesite="Strict"
    )


async def request_token(credentials: dict) -> Optional[str]:
    """
    Get a token from the auth service.
    :param credentials: A username and password ('clientId' and 'clientSecret'), or a 'token' to renew.
    :return: The token, or None if the auth service doesn't accept the credentials.
    """
    async with aiohttp.ClientSession(raise_for_status=True) as session:
        async with session.post(
            url=f"{current_app.config['AUTH_URL']}/token", json=credentials
        ) as response:
            token = (await response.json()).get("result")

    # Without a token, the result is empty or '{}'.
    return token if token and token.count(".") == 2 else None
