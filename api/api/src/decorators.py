"""
Decorators used on routes throughout the application.
Support, kindness, and love are always here for you.
Author: Andrew Jarombek
Date: 10/7/2020
"""

import functools
import asyncio
from typing import List, Optional

import aiohttp
from flask import abort, current_app, request

from dao.userDao import UserDao
from utils.jwt import get_token_claims
from utils.literals import HTTPMethod
from utils.passwords import get_password_version

GET: HTTPMethod = "GET"
POST: HTTPMethod = "POST"
PUT: HTTPMethod = "PUT"
PATCH: HTTPMethod = "PATCH"
DELETE: HTTPMethod = "DELETE"


def is_session_current(claims: dict) -> bool:
    """
    Check that the user still exists, and that their password didn't change since they signed in.
    :param claims: The claims of a valid token.
    :return: True if the session can be used, False otherwise.
    """
    password_hash = UserDao.get_password_hash(claims["sub"])

    if password_hash is None:
        return False

    # Tokens from before this claim existed don't have it.  The last of those end seven days after its release.
    return claims.get("password_version") in (None, get_password_version(password_hash))


def auth_required(enabled_methods: Optional[List[HTTPMethod]] = None):
    """
    Make a custom decorator for endpoints, indicating that authentication is required.
    :param enabled_methods: HTTP methods (verbs) that require authentication for an endpoint.
    """

    def decorator(f):
        @functools.wraps(f)
        def decorated_function(*args, **kwargs):
            if enabled_methods and request.method not in enabled_methods:
                current_app.logger.info(
                    f"Authentication is skipped for {request.method} requests to {request.url}"
                )
            else:
                if "Authorization" not in request.headers:
                    abort(401)

                authorization_header: str = request.headers["Authorization"]
                token = authorization_header.replace("Bearer ", "")

                async def authenticate():
                    async with aiohttp.ClientSession() as session:
                        async with session.post(
                            url=f"{current_app.config['AUTH_URL']}/authenticate",
                            json={"token": token},
                        ) as response:
                            response_body = await response.json()
                            if not response_body.get("result"):
                                current_app.logger.info("User Unauthorized")
                                abort(403)
                            else:
                                current_app.logger.info("User Authorized")

                asyncio.run(authenticate())

                if not is_session_current(get_token_claims(token)):
                    current_app.logger.info("The user is deleted or has a new password")
                    abort(403)

            return f(*args, **kwargs)

        return decorated_function

    return decorator


def disabled(disabled_methods: Optional[List[HTTPMethod]] = None):
    """
    Make a custom decorator for endpoints that are currently disabled and should not be invoked.
    :param disabled_methods: HTTP methods (verbs) that are disabled and follow the rules of this annotation.
    """

    def decorator(f):
        @functools.wraps(f)
        def decorated_function(*args, **kwargs):
            if disabled_methods and request.method not in disabled_methods:
                current_app.logger.info(
                    f"{request.method} requests to {request.url} are not disabled."
                )
            else:
                current_app.logger.info("This endpoint is disabled.")
                abort(403)

            return f(*args, **kwargs)

        return decorated_function

    return decorator
