"""
Test suite for the API routes that handle forgot password codes assigned to a user
(api/src/route/forgotPasswordRoute.py)
Author: Andrew Jarombek
Date: 11/5/2019
"""

import unittest
from datetime import datetime, timedelta

from flask import Response

from dao.forgotPasswordDao import ForgotPasswordDao
from database import db
from model.ForgotPassword import ForgotPassword
from tests.TestSuite import TestSuite
from tests.test_src.test_route.utils import test_route_auth, AuthVariant


class TestForgotPasswordRoute(TestSuite):
    def setUp(self) -> None:
        """
        Set up logic performed before every test.  The user starts without any codes.
        """
        super().setUp()

        # pylint: disable=no-member
        ForgotPassword.query.filter_by(username="andy").delete()
        db.session.commit()

    def test_forgot_password_get_route_405(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/forgot_password/<username>' route.  This test proves that
        the API doesn't return forgot password codes.
        """
        response: Response = self.client.get(
            "/v2/forgot_password/andy", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        self.assertEqual(response.status_code, 405)

    def test_forgot_password_post_route_same_response_for_all_users(self) -> None:
        """
        Test performing an HTTP POST request on the '/v2/forgot_password/<username>' route.  This test proves that
        the response doesn't depend on whether the user exists.
        """
        for username in ("fake_user", "andy"):
            response: Response = self.client.post(f"/v2/forgot_password/{username}")
            self.assertEqual(response.status_code, 201)
            self.assertEqual(
                response.get_json(),
                {"self": f"/v2/forgot_password/{username}", "created": True},
            )

        self.assertEqual(ForgotPassword.query.filter_by(username="andy").count(), 1)

    def test_forgot_password_post_route_limits_codes(self) -> None:
        """
        Test performing an HTTP POST request on the '/v2/forgot_password/<username>' route.  This test proves that
        a user can't have more than three active codes, and that expired codes don't count.
        """
        for _ in range(5):
            response: Response = self.client.post("/v2/forgot_password/andy")
            self.assertEqual(response.status_code, 201)

        codes = ForgotPassword.query.filter_by(username="andy")
        self.assertEqual(codes.count(), 3)

        # pylint: disable=no-member
        codes.update({"expires": datetime.utcnow() - timedelta(minutes=1)})
        db.session.commit()

        self.client.post("/v2/forgot_password/andy")
        self.assertEqual(ForgotPasswordDao.count_active_codes("andy"), 1)

    @unittest.skip("Forgot Password Code Creation Does Not Require Authorization")
    def test_forgot_password_post_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP POST request on the '/v2/forgot_password/<username>' route.
        """
        test_route_auth(
            self, self.client, "POST", "/v2/forgot_password/andy", AuthVariant.FORBIDDEN
        )

    @unittest.skip("Forgot Password Code Creation Does Not Require Authorization")
    def test_forgot_password_post_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP POST request on the '/v2/forgot_password/<username>' route.
        """
        test_route_auth(
            self,
            self.client,
            "POST",
            "/v2/forgot_password/andy",
            AuthVariant.UNAUTHORIZED,
        )

    def test_forgot_password_code_validation_get_route_200_invalid(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/forgot_password/validate/<code>' route.  This test proves that
        validating a forgot password code that doesnt exist still results in a 200 HTTP code but has the is_valid field
        set to false.
        """
        response: Response = self.client.get(
            "/v2/forgot_password/validate/abc123",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response_json.get("self"), "/v2/forgot_password/validate/abc123"
        )
        self.assertFalse(response_json.get("is_valid"))

    def test_forgot_password_code_validation_get_route_200_valid(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/forgot_password/validate/<code>' route.  This test proves that
        validating a forgot password code that exists results in a 200 HTTP code response.
        """
        response: Response = self.client.post(
            "/v2/forgot_password/andy", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        self.assertEqual(response.status_code, 201)

        forgot_password_code = (
            ForgotPassword.query.filter_by(username="andy").first().forgot_code
        )

        response: Response = self.client.get(
            f"/v2/forgot_password/validate/{forgot_password_code}"
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response_json.get("self"),
            f"/v2/forgot_password/validate/{forgot_password_code}",
        )
        self.assertEqual(response_json.get("is_valid"), True)

    @unittest.skip("Forgot Password Code Validation Does Not Require Authorization")
    def test_forgot_password_code_validation_get_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/forgot_password/validate/<code>' route.
        """
        test_route_auth(
            self,
            self.client,
            "GET",
            "/v2/forgot_password/validate/abc123",
            AuthVariant.FORBIDDEN,
        )

    @unittest.skip("Forgot Password Code Validation Does Not Require Authorization")
    def test_forgot_password_code_validation_get_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/forgot_password/validate/<code>' route.
        """
        test_route_auth(
            self,
            self.client,
            "GET",
            "/v2/forgot_password/validate/abc123",
            AuthVariant.UNAUTHORIZED,
        )

    def test_forgot_password_get_links_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/forgot_password/links' route.  This test proves that calling
        this endpoint returns a list of other forgot password endpoints.
        """
        response: Response = self.client.get("/v2/forgot_password/links")
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/forgot_password/links")
        self.assertEqual(len(response_json.get("endpoints")), 2)
