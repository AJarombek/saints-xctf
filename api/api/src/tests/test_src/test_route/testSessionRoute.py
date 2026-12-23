"""
Test suite for the API routes that handle sessions (api/src/route/sessionRoute.py) and the session cookie
(api/src/utils/sessions.py)
Author: Andrew Jarombek
Date: 12/22/2026
"""

from http.cookies import SimpleCookie
from unittest.mock import patch

import aiohttp
from flask import Response

from tests.TestSuite import TestSuite

COOKIE = "__Host-session"
SAME_ORIGIN = {"Sec-Fetch-Site": "same-origin"}


class TestSessionRoute(TestSuite):
    def get_cookie(self, response: Response):
        """
        Get the session cookie that a response sets.
        """
        cookies = SimpleCookie(response.headers.get("Set-Cookie"))
        return cookies.get(COOKIE)

    def use_cookie(self, value: str) -> None:
        """
        Send a session cookie with the next requests.
        """
        self.client.set_cookie(COOKIE, value, domain="saintsxctf.com", secure=True)

    def request(self, method: str, url: str, **kwargs) -> Response:
        """
        Make a request over HTTPS, since the session cookie isn't sent without it.
        """
        return self.client.open(
            url, method=method, base_url="https://saintsxctf.com", **kwargs
        )

    def test_sign_in(self) -> None:
        """
        Prove that signing in sets a cookie that scripts and other websites can't use, and that the token isn't in the
        response body.
        """
        for username in ("andy", "andrew@jarombek.com"):
            response = self.request(
                "POST",
                "/v2/session",
                json={"username": username, "password": "apitest"},
            )
            self.assertEqual(response.status_code, 201, username)
            self.assertEqual(
                response.get_json(),
                {"self": "/v2/session", "signed_in": True, "username": "andy"},
            )

            cookie = self.get_cookie(response)
            self.assertEqual(cookie.value.count("."), 2)
            self.assertNotIn(cookie.value, response.get_data(as_text=True))
            self.assertTrue(cookie["secure"])
            self.assertTrue(cookie["httponly"])
            self.assertEqual(cookie["samesite"], "Strict")
            self.assertEqual(cookie["path"], "/")
            self.assertEqual(cookie["domain"], "")
            self.assertGreater(int(cookie["max-age"]), 0)

    def test_sign_in_fails(self) -> None:
        """
        Prove that there's no cookie for an unknown user or a wrong password.
        """
        for username in ("andy", "nobody"):
            response = self.request(
                "POST",
                "/v2/session",
                json={"username": username, "password": "wrong password"},
            )
            self.assertEqual(response.status_code, 400)
            self.assertFalse(response.get_json()["signed_in"])
            self.assertIsNone(self.get_cookie(response))

    def test_renew_with_header(self) -> None:
        """
        Prove that a token in the Authorization header can be moved to a cookie.
        """
        response = self.request(
            "POST", "/v2/session", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.get_json()["username"], "andy")
        self.assertIsNotNone(self.get_cookie(response))

    def test_renew_with_cookie(self) -> None:
        """
        Prove that a session can be renewed, but not by another website.
        """
        self.use_cookie(self.jwt)
        response = self.request("POST", "/v2/session", headers=SAME_ORIGIN)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.get_json()["username"], "andy")

        response = self.request(
            "POST", "/v2/session", headers={"Sec-Fetch-Site": "cross-site"}
        )
        self.assertEqual(response.status_code, 401)

    def test_renew_fails(self) -> None:
        """
        Prove that an invalid session is removed, and that a session is needed.
        """
        self.assertEqual(self.request("POST", "/v2/session").status_code, 401)

        self.use_cookie("a.b.c")
        response = self.request("POST", "/v2/session", headers=SAME_ORIGIN)
        self.assertEqual(response.status_code, 401)
        self.assertEqual(self.get_cookie(response).value, "")

    def test_auth_service_failure(self) -> None:
        """
        Prove that a session stays when the auth service doesn't work.
        """
        self.use_cookie(self.jwt)

        for error in (aiohttp.ClientError(), TimeoutError()):
            with patch("route.sessionRoute.request_token", side_effect=error):
                response = self.request("POST", "/v2/session", headers=SAME_ORIGIN)

            self.assertEqual(response.status_code, 500)
            self.assertIsNone(self.get_cookie(response))

    def test_sign_out(self) -> None:
        """
        Prove that signing out removes the cookie.
        """
        self.use_cookie(self.jwt)
        response = self.request("DELETE", "/v2/session", headers=SAME_ORIGIN)
        self.assertEqual(response.status_code, 204)
        self.assertEqual(self.get_cookie(response).value, "")
        self.assertEqual(self.request("GET", "/v2/users/andy").status_code, 401)

    def test_session_cookie_reads(self) -> None:
        """
        Prove that the cookie is enough to read data, and that a token in the Authorization header comes first.
        """
        self.use_cookie(self.jwt)
        for headers in ({}, {"Authorization": "Bearer "}):
            response = self.request("GET", "/v2/users/andy", headers=headers)
            self.assertEqual(response.status_code, 200)

        response = self.request(
            "GET", "/v2/users/andy", headers={"Authorization": "Bearer a.b.c"}
        )
        self.assertEqual(response.status_code, 403)

    def test_session_cookie_changes(self) -> None:
        """
        Prove that the cookie only counts for changes that come from the website itself.
        """
        self.use_cookie(self.jwt)
        url = "/v2/users/andy/update_last_login"

        for headers in (
            SAME_ORIGIN,
            {"Origin": "https://saintsxctf.com"},
        ):
            response = self.request("PUT", url, headers=headers)
            self.assertEqual(response.status_code, 200, headers)

        for headers in (
            {},
            {"Sec-Fetch-Site": "cross-site", "Origin": "https://saintsxctf.com"},
            {"Sec-Fetch-Site": "same-site"},
            {"Origin": "https://example.com"},
            {"Origin": "https://asset.saintsxctf.com"},
            {"Origin": "null"},
        ):
            response = self.request("PUT", url, headers=headers)
            self.assertEqual(response.status_code, 401, headers)

    def test_session_links(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/session/links' route.
        """
        response = self.request("GET", "/v2/session/links")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.get_json()["endpoints"]), 2)
