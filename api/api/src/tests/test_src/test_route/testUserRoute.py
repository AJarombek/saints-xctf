"""
Test suite for the API routes that handle range view objects (api/src/route/userRoute.py).
Author: Andrew Jarombek
Date: 12/10/2019
"""

import json
from datetime import datetime, timedelta
import unittest
from unittest.mock import patch
import asyncio

from flask import Response
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from dao.activationCodeDao import ActivationCodeDao
from dao.groupMemberDao import GroupMemberDao
from dao.teamMemberDao import TeamMemberDao
from dao.userDao import UserDao
from database import db
from model.Code import Code
from model.ForgotPassword import ForgotPassword
from tests.TestSuite import TestSuite
from tests.test_src.test_route.utils import (
    test_route_auth,
    AuthVariant,
    get_jwt_token,
    random_code,
    create_andy2_test_user,
    create_test_user,
    remove_test_user,
)


class TestUserRoute(TestSuite):
    def test_user_get_route_redirect(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/users' route. This route is redirected to
        '/v2/users/' by default.
        """
        response: Response = self.client.get(
            "/v2/users", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        headers = response.headers
        self.assertEqual(response.status_code, 302)
        self.assertIn("/v2/users/", headers.get("Location"))

    def test_user_get_route_redirect_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/users' route.
        """
        test_route_auth(self, self.client, "GET", "/v2/users", AuthVariant.FORBIDDEN)

    def test_user_get_route_redirect_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/users' route.
        """
        test_route_auth(self, self.client, "GET", "/v2/users", AuthVariant.UNAUTHORIZED)

    def test_user_post_route_redirect(self) -> None:
        """
        Test performing an HTTP POST request on the '/v2/users' route. This route is redirected to
        '/v2/users/' by default.
        """
        response: Response = self.client.post(
            "/v2/users", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        headers = response.headers
        self.assertEqual(response.status_code, 307)
        self.assertIn("/v2/users/", headers.get("Location"))

    @unittest.skip("User Creation Does Not Require JWT Authorization")
    def test_user_post_route_redirect_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP POST request on the '/v2/users' route.
        """
        test_route_auth(self, self.client, "POST", "/v2/users", AuthVariant.FORBIDDEN)

    @unittest.skip("User Creation Does Not Require JWT Authorization")
    def test_user_post_route_redirect_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP POST request on the '/v2/users' route.
        """
        test_route_auth(
            self, self.client, "POST", "/v2/users", AuthVariant.UNAUTHORIZED
        )

    def test_user_get_all_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/users/' route.  This test proves that the endpoint
        returns a list of users.
        """
        response: Response = self.client.get(
            "/v2/users/", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/users")
        self.assertGreater(len(response_json.get("users")), 1)

        user = response_json.get("users")[0]

        self.assertIn("username", user)
        self.assertIsInstance(user.get("username"), str)
        self.assertIn("first", user)
        self.assertIsInstance(user.get("first"), str)
        self.assertIn("last", user)
        self.assertIsInstance(user.get("last"), str)
        self.assertNotIn("salt", user)
        self.assertNotIn("password", user)
        self.assertNotIn("profilepic", user)
        self.assertIn("profilepic_name", user)
        self.assertTrue(
            user.get("profilepic_name") is None
            or isinstance(user.get("profilepic_name"), str)
        )
        self.assertIn("description", user)
        self.assertTrue(
            user.get("description") is None or isinstance(user.get("description"), str)
        )
        self.assertIn("member_since", user)
        self.assertIsInstance(user.get("member_since"), str)
        self.assertIn("class_year", user)
        self.assertTrue(
            user.get("class_year") is None or isinstance(user.get("class_year"), int)
        )
        self.assertIn("location", user)
        self.assertTrue(
            user.get("location") is None or isinstance(user.get("location"), str)
        )
        self.assertIn("favorite_event", user)
        self.assertTrue(
            user.get("favorite_event") is None
            or isinstance(user.get("favorite_event"), str)
        )
        self.assertNotIn("activation_code", user)
        self.assertNotIn("email", user)
        self.assertIn("last_signin", user)
        self.assertIsInstance(user.get("last_signin"), str)
        self.assertIn("week_start", user)
        self.assertTrue(
            user.get("week_start") is None or isinstance(user.get("week_start"), str)
        )
        self.assertIn("subscribed", user)
        self.assertTrue(
            user.get("subscribed") is None or isinstance(user.get("subscribed"), str)
        )
        self.assertIn("deleted", user)
        self.assertIsInstance(user.get("deleted"), bool)

    def test_user_get_all_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/users/' route.
        """
        test_route_auth(self, self.client, "GET", "/v2/users/", AuthVariant.FORBIDDEN)

    def test_user_get_all_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/users/' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/users/", AuthVariant.UNAUTHORIZED
        )

    def test_user_post_route_400_empty_body(self) -> None:
        """
        Test performing an HTTP POST request on the '/v2/users/' route.  This test proves that calling this
        endpoint with an empty request body results in a 400 error code.
        """
        response: Response = self.client.post(
            "/v2/users/", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/users")
        self.assertEqual(response_json.get("added"), False)
        self.assertIsNone(response_json.get("user"))
        self.assertEqual(
            response_json.get("error"), "The request body isn't populated."
        )

    def test_user_post_route_400_missing_required_field(self) -> None:
        """
        Test performing an HTTP POST request on the '/v2/users/' route.  This test proves that calling this
        endpoint with missing required fields results in a 400 error.
        """
        # Missing the required 'password' field
        request_body = json.dumps(
            {
                "username": "andy",
                "email": "andy@example.com",
                "first": "Andrew",
                "last": "Rivers",
                "member_since": "2019-12-12",
                "activation_code": "ABC123",
                "last_signin": str(datetime.now()),
            }
        )

        response: Response = self.client.post(
            "/v2/users/",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/users")
        self.assertEqual(response_json.get("added"), False)
        self.assertIsNone(response_json.get("user"))
        self.assertEqual(
            response_json.get("error"),
            "'username', 'first', 'last', 'email', 'password', and 'activation_code' are required fields",
        )

    def test_user_post_route_400_invalid_activation_code(self) -> None:
        """
        Test performing an HTTP POST request on the '/v2/users/' route.  This test proves that calling
        this endpoint with a valid user object but an invalid activation code results in a 400 error.
        """
        # Delete the user to void a duplicate entry constraint error.
        self.client.delete(
            "/v2/users/andy1", headers={"Authorization": f"Bearer {self.jwt}"}
        )

        request_body = json.dumps(
            {
                "username": "andy1",
                "email": "andy@example.com",
                "first": "Andrew",
                "last": "Rivers",
                "password": "B0unDTw0",
                "description": "It doesn't matter how you tell them, the fact you told them is what will be "
                "beautiful and perfect to them.",
                "member_since": "2019-12-12",
                "activation_code": "ABC123",
                "last_signin": str(datetime.now()),
            }
        )

        response: Response = self.client.post(
            "/v2/users/",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/users")
        self.assertEqual(response_json.get("added"), False)
        self.assertIsNone(response_json.get("user"))
        self.assertEqual(
            response_json.get("error"), "The activation code is invalid or expired."
        )

    def test_user_post_route_201(self) -> None:
        """
        Test performing an HTTP POST request on the '/v2/users/' route.  This test proves that calling
        this endpoint with a valid request JSON results in a 200 success code and a new user object.
        """
        username = f"andy{random_code()}"
        email = f"{username}@example.com"

        # Before trying to create the user, make sure that the activation code already exists.
        request_body = json.dumps({"group_id": 1, "email": email})
        response: Response = self.client.post(
            "/v2/activation_code/",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )

        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/activation_code")
        self.assertEqual(response_json.get("added"), True)

        activation_code_json = response_json.get("activation_code")
        activation_code = activation_code_json.get("activation_code")
        self.assertEqual(6, len(activation_code_json.get("activation_code")))
        self.assertEqual(1, activation_code_json.get("group_id"))
        self.assertEqual(email, activation_code_json.get("email"))
        self.assertIn("expiration_date", activation_code_json)

        request_body = json.dumps(
            {
                "username": username,
                "email": email,
                "first": "Andrew",
                "last": "Rivers",
                "password": "B0unDTw0",
                "description": "If it's me, you know that just saying hi to me makes me happy.  Please don't be hard on "
                "yourself if you can't or aren't ready yet.  It's okay, I'm still always here for you.",
                "member_since": str(datetime.fromisoformat("2019-12-13")),
                "activation_code": activation_code,
                "last_signin": str(datetime.fromisoformat("2019-12-14")),
            }
        )

        response: Response = self.client.post(
            "/v2/users/",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()

        self.assertEqual(
            201,
            response.status_code,
            msg=f"Unexpected status code.  Response: {response_json.get('error')}",
        )
        self.assertEqual(response_json.get("self"), "/v2/users")
        self.assertEqual(response_json.get("added"), True)
        self.assertIsNotNone(response_json.get("user"))

        user = response_json.get("user")
        self.assertIn("username", user)
        self.assertIn("first", user)
        self.assertIn("last", user)
        self.assertNotIn("salt", user)
        self.assertNotIn("password", user)
        self.assertNotIn("profilepic", user)
        self.assertIn("profilepic_name", user)
        self.assertIn("description", user)
        self.assertIn("member_since", user)
        self.assertIn("class_year", user)
        self.assertIn("location", user)
        self.assertIn("favorite_event", user)
        self.assertNotIn("activation_code", user)
        self.assertIn("email", user)
        self.assertIn("last_signin", user)
        self.assertIn("week_start", user)
        self.assertIn("subscribed", user)
        self.assertIn("deleted", user)

    def _register(self, **fields) -> Response:
        """
        Make an HTTP POST request on the '/v2/users/' route.
        :param fields: Fields of the user which replace the defaults.
        :return: The HTTP response.
        """
        user = {
            "username": f"andy{random_code()}",
            "email": f"{random_code()}@example.com",
            "first": "Andrew",
            "last": "Rivers",
            "password": "B0unDTw0",
            **fields,
        }
        return self.client.post(
            "/v2/users/", data=json.dumps(user), content_type="application/json"
        )

    def _add_code(self, email: str, **fields) -> str:
        """
        Add an activation code to the database.
        :param email: Email address that the activation code is for.
        :param fields: Fields of the activation code which replace the defaults.
        :return: The activation code.
        """
        code = {
            "activation_code": random_code()[:8],
            "email": email,
            "group_id": 1,
            "expiration_date": datetime.now() + timedelta(days=1),
            "deleted": False,
            **fields,
        }
        self.assertTrue(ActivationCodeDao.add_activation_code(Code(code)))
        return code["activation_code"]

    def test_user_post_route_400_unusable_activation_code(self) -> None:
        """
        Prove that expired codes, deleted codes, and codes for another email address can't be used to create a user.
        """
        email = f"{random_code()}@example.com"
        codes = {
            "expired": self._add_code(
                email, expiration_date=datetime.now() - timedelta(minutes=1)
            ),
            "deleted": self._add_code(email, deleted=True),
            "other email": self._add_code("someone.else@example.com"),
            "missing group": self._add_code(email, group_id=None),
        }

        for reason, code in codes.items():
            with self.subTest(reason):
                username = f"andy{random_code()}"
                response = self._register(
                    username=username, email=email, activation_code=code
                )
                self.assertEqual(400, response.status_code)
                self.assertEqual(
                    "The activation code is invalid or expired.",
                    response.get_json().get("error"),
                )
                self.assertIsNone(UserDao.get_user_by_username(username))

    def test_user_post_route_code_used_once(self) -> None:
        """
        Prove that an activation code works for one user only, and that the case of the email address doesn't matter.
        """
        email = f"{random_code()}@example.com"
        code = self._add_code(email)

        response = self._register(email=email.upper(), activation_code=code)
        self.assertEqual(201, response.status_code)

        username = response.get_json().get("user").get("username")
        self.assertEqual(1, len(list(TeamMemberDao.get_user_teams(username))))

        response = self._register(email=email, activation_code=code)
        self.assertEqual(400, response.status_code)

    def test_user_post_route_409(self) -> None:
        """
        Prove that a username or email address which is in use results in a 409 error, and doesn't use up the code.
        """
        email = f"{random_code()}@example.com"
        code = self._add_code(email)
        first_user = self._register(email=email, activation_code=code)
        self.assertEqual(201, first_user.status_code)

        other_email = f"{random_code()}@example.com"
        other_code = self._add_code(other_email)
        response = self._register(
            username="andy", email=other_email, activation_code=other_code
        )
        self.assertEqual(409, response.status_code)
        self.assertIsNotNone(ActivationCodeDao.get_activation_code(other_code))

        response = self._register(email=email, activation_code=self._add_code(email))
        self.assertEqual(409, response.status_code)
        self.assertFalse(response.get_json().get("added"))

    def test_user_post_route_500_saves_nothing(self) -> None:
        """
        Prove that no user is created, and that the code still works, if adding the memberships fails.
        """
        username = f"andy{random_code()}"
        email = f"{username}@example.com"
        code = self._add_code(email)

        with patch.object(
            TeamMemberDao, "add_initial_membership", side_effect=SQLAlchemyError()
        ):
            response = self._register(
                username=username, email=email, activation_code=code
            )

        self.assertEqual(500, response.status_code)
        self.assertIsNone(UserDao.get_user_by_username(username))

        response = self._register(username=username, email=email, activation_code=code)
        self.assertEqual(201, response.status_code)

    @unittest.skip("User Creation Does Not Require JWT Authorization")
    def test_user_post_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP POST request on the '/v2/users/' route.
        """
        test_route_auth(self, self.client, "POST", "/v2/users/", AuthVariant.FORBIDDEN)

    @unittest.skip("User Creation Does Not Require JWT Authorization")
    def test_user_post_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP POST request on the '/v2/users/' route.
        """
        test_route_auth(
            self, self.client, "POST", "/v2/users/", AuthVariant.UNAUTHORIZED
        )

    def test_user_by_username_get_route_400(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/users/<username>' route.  This test proves
        that trying to retrieve a user with a username that doesn't exist results in a HTTP 400 error.
        """
        response: Response = self.client.get(
            "/v2/users/invalid_username",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/users/invalid_username")
        self.assertIsNone(response_json.get("user"))
        self.assertEqual(
            response_json.get("error"), "there is no user with this username"
        )

    def test_user_by_username_get_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/users/<username>' route.  This test proves that
        retrieving a user with a valid username results in the user and a 200 status.
        """
        response: Response = self.client.get(
            "/v2/users/andy", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/users/andy")
        self.assertIsNotNone(response_json.get("user"))

    def test_user_responses_have_no_credentials(self) -> None:
        """
        Prove that none of the endpoints that return users include credentials, for the signed in user or anyone else.
        """
        for route in (
            "/v2/users/",
            "/v2/users/andy",
            "/v2/users/dotty",
            "/v2/users/snapshot/andy",
            "/v2/users/snapshot/dotty",
        ):
            response: Response = self.client.get(
                route, headers={"Authorization": f"Bearer {self.jwt}"}
            )
            self.assertEqual(response.status_code, 200)
            body: dict = response.get_json()

            for user in body.get("users") or [body.get("user")]:
                for field in ("password", "salt", "activation_code", "forgotpassword"):
                    self.assertNotIn(field, user, msg=route)

    def test_user_private_fields_only_in_own_account(self) -> None:
        """
        Prove that a user's email and notifications are only returned to the user themselves.
        """
        headers = {"Authorization": f"Bearer {self.jwt}"}

        for route in ("/v2/users/andy", "/v2/users/snapshot/andy"):
            user = self.client.get(route, headers=headers).get_json().get("user")
            self.assertIn("email", user, msg=route)

        for route in ("/v2/users/dotty", "/v2/users/snapshot/dotty"):
            user = self.client.get(route, headers=headers).get_json().get("user")
            self.assertNotIn("email", user, msg=route)
            self.assertNotIn("notifications", user, msg=route)

    def test_user_by_username_get_route_200_email(self) -> None:
        """
        Prove that a user is found by their email address when no username matches it.
        """
        response: Response = self.client.get(
            "/v2/users/andy@example.com",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json().get("user").get("username"), "andy")

    def test_user_by_username_get_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/users/<username>' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/users/andy", AuthVariant.FORBIDDEN
        )

    def test_user_by_username_get_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/users/<username>' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/users/andy", AuthVariant.UNAUTHORIZED
        )

    def test_user_by_username_put_route_400_no_existing(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/users/<username>' route.  This test proves that
        trying to update a user that doesn't exist results in a 400 error.
        """
        response: Response = self.client.put(
            "/v2/users/invalid_username",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/users/invalid_username")
        self.assertFalse(response_json.get("updated"))
        self.assertIsNone(response_json.get("user"))
        self.assertEqual(
            response_json.get("error"), "there is no existing user with this username"
        )

    def test_user_by_username_put_route_400_updating_other_user(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/users/<username>' route.  This test proves that
        trying to update a user which is different than the one authenticated results in a 400 error.
        """
        create_andy2_test_user(self)

        response: Response = self.client.put(
            "/v2/users/andy2", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/users/andy2")
        self.assertFalse(response_json.get("updated"))
        self.assertIsNone(response_json.get("user"))
        self.assertEqual(
            response_json.get("error"),
            "User andy is not authorized to update user andy2.",
        )

    def test_user_by_username_put_route_400_no_update(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/users/<username>' route.  This test proves that
        if the updated user is the same as the original user, a 400 error is returned.
        """
        response: Response = self.client.get(
            "/v2/users/andy", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertIsNotNone(response_json.get("user"))

        request_body = json.dumps(response_json.get("user"))

        response: Response = self.client.put(
            "/v2/users/andy",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/users/andy")
        self.assertFalse(response_json.get("updated"))
        self.assertIsNone(response_json.get("user"))
        self.assertEqual(
            response_json.get("error"),
            "the user submitted is equal to the existing user with the same username",
        )

    def test_user_by_username_put_route_200(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/users/<username>' route.  This test proves that
        if a valid user JSON is passed to this endpoint, the existing user will be updated and a valid
        200 response code will be returned.
        """
        request_body = json.dumps(
            {
                "username": "andy",
                "first": "Andy",
                "last": "Rivers",
                "email": "andy@example.com",
                "profilepic": None,
                "profilepic_name": None,
                "description": "I sometimes like to run.",
                "class_year": "2017",
                "location": "Riverside, CT",
                "favorite_event": "5000m, 8K",
                "week_start": "monday",
            }
        )

        response: Response = self.client.put(
            "/v2/users/andy",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/users/andy")
        self.assertTrue(response_json.get("updated"))
        self.assertIsNotNone(response_json.get("user"))

        # Confirm the fields were updated as expected.
        self.assertNotIn("profilepic", response_json.get("user"))
        self.assertIn("profilepic_name", response_json.get("user"))
        self.assertIn("favorite_event", response_json.get("user"))
        self.assertEqual(response_json.get("user").get("favorite_event"), "5000m, 8K")
        self.assertIn("email", response_json.get("user"))
        self.assertEqual(response_json.get("user").get("email"), "andy@example.com")

    def test_user_by_username_put_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP PUT request on the '/v2/users/<username>' route.
        """
        test_route_auth(
            self, self.client, "PUT", "/v2/users/andy", AuthVariant.FORBIDDEN
        )

    def test_user_by_username_put_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP PUT request on the '/v2/users/<username>' route.
        """
        test_route_auth(
            self, self.client, "PUT", "/v2/users/andy", AuthVariant.UNAUTHORIZED
        )

    def test_user_by_username_delete_route_403(self) -> None:
        """
        Test performing an HTTP DELETE request on the '/v2/users/<username>' route.  This test proves
        that the endpoint is disabled even with proper validation.
        """
        response: Response = self.client.delete(
            "/v2/users/andy", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        self.assertEqual(response.status_code, 403)

    def test_user_by_username_delete_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP DELETE request on the '/v2/users/<username>' route.
        """
        test_route_auth(
            self, self.client, "DELETE", "/v2/users/andy", AuthVariant.FORBIDDEN
        )

    def test_user_by_username_delete_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP DELETE request on the '/v2/users/<username>' route.
        """
        test_route_auth(
            self, self.client, "DELETE", "/v2/users/andy", AuthVariant.UNAUTHORIZED
        )

    def test_user_by_username_soft_delete_route_400_no_existing(self) -> None:
        """
        Test performing an HTTP DELETE request on the '/v2/users/soft/<username>' route.  This test
        proves that if the user doesn't exist, a 400 error is returned.
        """
        # Ensure that the user was already deleted before testing the DELETE endpoint
        self.client.delete(
            "/v2/users/invalid_user", headers={"Authorization": f"Bearer {self.jwt}"}
        )

        response: Response = self.client.delete(
            "/v2/users/soft/invalid_user",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertFalse(response_json.get("deleted"))

    def test_user_by_username_soft_delete_route_400_other_user(self) -> None:
        """
        Test performing an HTTP DELETE request on the '/v2/users/soft/<username>' route.  This test
        proves that if the user being deleted is different than the authenticated user, a 400 error is returned.
        """
        response: Response = self.client.delete(
            "/v2/users/soft/NewmanZone", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertFalse(response_json.get("deleted"))
        self.assertEqual(
            response_json.get("error"),
            "User andy is not authorized to soft delete user NewmanZone.",
        )

    def test_user_by_username_soft_delete_route_403_already_deleted(self) -> None:
        """
        Test performing an HTTP DELETE request on the '/v2/users/soft/<username>' route.  This test
        proves that the session of a user ends when the user is deleted.
        """
        random_username = create_test_user(self)

        asyncio.run(
            get_jwt_token(
                test_suite=self,
                auth_url=self.auth_url,
                client_id=random_username,
                client_secret="password",
            )
        )

        response: Response = self.client.delete(
            f"/v2/users/soft/{random_username}",
            headers={"Authorization": f"Bearer {self.jwts.get(random_username)}"},
        )
        self.assertEqual(response.status_code, 204)

        response: Response = self.client.delete(
            f"/v2/users/soft/{random_username}",
            headers={"Authorization": f"Bearer {self.jwts.get(random_username)}"},
        )
        self.assertEqual(response.status_code, 403)

    def test_user_by_username_soft_delete_route_204(self) -> None:
        """
        Test performing an HTTP DELETE request on the '/v2/users/soft/<username>' route.  This test proves that
        soft deleting an existing non-soft deleted user will execute successfully and return a valid 204 status.
        """
        random_username = create_test_user(self)

        # As a cleanup step, delete the user.
        asyncio.run(
            get_jwt_token(
                test_suite=self,
                auth_url=self.auth_url,
                client_id=random_username,
                client_secret="password",
            )
        )

        response: Response = self.client.delete(
            f"/v2/users/soft/{random_username}",
            headers={"Authorization": f"Bearer {self.jwts.get(random_username)}"},
        )
        self.assertEqual(response.status_code, 204)

    def test_user_by_username_soft_delete_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP DELETE request on the '/v2/users/soft/<username>' route.
        """
        test_route_auth(
            self, self.client, "DELETE", "/v2/users/soft/andy3", AuthVariant.FORBIDDEN
        )

    def test_user_by_username_soft_delete_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP DELETE request on the '/v2/users/soft/<username>' route.
        """
        test_route_auth(
            self,
            self.client,
            "DELETE",
            "/v2/users/soft/andy3",
            AuthVariant.UNAUTHORIZED,
        )

    def test_user_snapshot_by_username_get_route_400_no_existing(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/users/snapshot/<username>' route.  This test proves that
        trying to get a snapshot about a user that doesn't exist results in a 400 error.
        """
        # A very important song, but not a username used on the website.
        response: Response = self.client.get(
            "/v2/users/snapshot/bound2", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/users/snapshot/bound2")
        self.assertIsNone(response_json.get("user"))
        self.assertEqual(
            response_json.get("error"), "there is no user with this username"
        )

    def test_user_snapshot_by_username_get_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/users/snapshot/<username>' route.  This test proves that
        trying to get a snapshot about a user is successful if the user exists.
        """
        # A very important song, but not a username used on the website.
        response: Response = self.client.get(
            "/v2/users/snapshot/andy", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/users/snapshot/andy")
        self.assertIsNotNone(response_json.get("user"))

        user = response_json.get("user")

        # The snapshot should have all the traditional user fields...
        self.assertIn("username", user)
        self.assertIsInstance(user.get("username"), str)
        self.assertIn("first", user)
        self.assertIsInstance(user.get("first"), str)
        self.assertIn("last", user)
        self.assertIsInstance(user.get("last"), str)
        self.assertNotIn("salt", user)
        self.assertNotIn("password", user)
        self.assertNotIn("profilepic", user)
        self.assertIn("profilepic_name", user)
        self.assertTrue(
            user.get("profilepic_name") is None
            or isinstance(user.get("profilepic_name"), str)
        )
        self.assertIn("description", user)
        self.assertTrue(
            user.get("description") is None or isinstance(user.get("description"), str)
        )
        self.assertIn("member_since", user)
        self.assertIsInstance(user.get("member_since"), str)
        self.assertIn("class_year", user)
        self.assertTrue(
            user.get("class_year") is None or isinstance(user.get("class_year"), int)
        )
        self.assertIn("location", user)
        self.assertTrue(
            user.get("location") is None or isinstance(user.get("location"), str)
        )
        self.assertIn("favorite_event", user)
        self.assertTrue(
            user.get("favorite_event") is None
            or isinstance(user.get("favorite_event"), str)
        )
        self.assertNotIn("activation_code", user)
        self.assertIn("email", user)
        self.assertTrue(user.get("email") is None or isinstance(user.get("email"), str))
        self.assertIn("last_signin", user)
        self.assertIsInstance(user.get("last_signin"), str)
        self.assertIn("week_start", user)
        self.assertTrue(
            user.get("week_start") is None or isinstance(user.get("week_start"), str)
        )
        self.assertIn("subscribed", user)
        self.assertTrue(
            user.get("subscribed") is None or isinstance(user.get("subscribed"), str)
        )
        self.assertIn("deleted", user)
        self.assertIsInstance(user.get("deleted"), bool)

        # ... along with additional fields
        self.assertIn("flair", user)
        self.assertIsInstance(user.get("flair"), list)
        self.assertNotIn("forgotpassword", user)
        self.assertIn("groups", user)
        self.assertIsInstance(user.get("groups"), list)
        self.assertIn("notifications", user)
        self.assertIsInstance(user.get("notifications"), list)
        self.assertIn("statistics", user)
        self.assertIsInstance(user.get("statistics"), dict)

        # I just finished knitting a blanket for my Mom.  I knitted one for Nina's wedding as well.  If I'm lucky
        # one day I'll get to ask you if you want one as well.
        statistics = user.get("statistics")
        self.assertIn("miles_all_time", statistics)
        self.assertTrue(
            statistics.get("miles_all_time") is None
            or isinstance(statistics.get("miles_all_time"), float)
        )
        self.assertIn("miles_past_month", statistics)
        self.assertTrue(
            statistics.get("miles_past_month") is None
            or isinstance(statistics.get("miles_past_month"), float)
        )
        self.assertIn("miles_past_week", statistics)
        self.assertTrue(
            statistics.get("miles_past_week") is None
            or isinstance(statistics.get("miles_past_week"), float)
        )
        self.assertIn("miles_past_year", statistics)
        self.assertTrue(
            statistics.get("miles_past_year") is None
            or isinstance(statistics.get("miles_past_year"), float)
        )
        self.assertIn("run_miles_all_time", statistics)
        self.assertTrue(
            statistics.get("run_miles_all_time") is None
            or isinstance(statistics.get("run_miles_all_time"), float)
        )
        self.assertIn("run_miles_past_year", statistics)
        self.assertTrue(
            statistics.get("run_miles_past_year") is None
            or isinstance(statistics.get("run_miles_past_year"), float)
        )
        self.assertIn("run_miles_past_month", statistics)
        self.assertTrue(
            statistics.get("run_miles_past_month") is None
            or isinstance(statistics.get("run_miles_past_month"), float)
        )
        self.assertIn("run_miles_past_week", statistics)
        self.assertTrue(
            statistics.get("run_miles_past_week") is None
            or isinstance(statistics.get("run_miles_past_week"), float)
        )
        self.assertIn("feel_all_time", statistics)
        self.assertTrue(
            statistics.get("feel_all_time") is None
            or isinstance(statistics.get("feel_all_time"), float)
        )
        self.assertIn("feel_past_year", statistics)
        self.assertTrue(
            statistics.get("feel_past_year") is None
            or isinstance(statistics.get("feel_past_year"), float)
        )
        self.assertIn("feel_past_month", statistics)
        self.assertTrue(
            statistics.get("feel_past_month") is None
            or isinstance(statistics.get("feel_past_month"), float)
        )
        self.assertIn("feel_past_week", statistics)
        self.assertTrue(
            statistics.get("feel_past_week") is None
            or isinstance(statistics.get("feel_past_week"), float)
        )

    def test_user_snapshot_by_username_get_route_values_match_expected(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/users/snapshot/<username>' route.  This test proves that
        values in a snapshot match what are expected.
        """
        response: Response = self.client.get(
            "/v2/users/snapshot/dotty", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)

        user = response_json.get("user")
        self.assertIsNotNone(user)

        statistics = user.get("statistics")
        self.assertIn("miles_all_time", statistics)
        self.assertEqual(23, statistics.get("miles_all_time"))

        self.assertIn("miles_past_week", statistics)
        self.assertEqual(5, statistics.get("miles_past_week"))

        self.assertIn("run_miles_all_time", statistics)
        self.assertEqual(2, statistics.get("run_miles_all_time"))

        self.assertIn("run_miles_past_week", statistics)
        self.assertEqual(1, statistics.get("run_miles_past_week"))

        self.assertIn("feel_all_time", statistics)
        self.assertEqual(9, statistics.get("feel_all_time"))

        self.assertIn("feel_past_week", statistics)
        self.assertEqual(9, statistics.get("feel_past_week"))

    def test_user_snapshot_by_username_get_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/users/snapshot/<username>' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/users/snapshot/andy", AuthVariant.FORBIDDEN
        )

    def test_user_snapshot_by_username_get_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/users/snapshot/<username>' route.
        """
        test_route_auth(
            self,
            self.client,
            "GET",
            "/v2/users/snapshot/andy",
            AuthVariant.UNAUTHORIZED,
        )

    def test_user_groups_by_username_get_route_200(self) -> None:
        """
        Test performing a successful HTTP GET request on the '/v2/users/groups/<username>' route.
        """
        response: Response = self.client.get(
            "/v2/users/groups/andy", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/users/groups/andy")

        groups = response_json.get("groups")
        self.assertGreater(len(groups), 0)

        group = groups[0]
        self.assertIn("group_name", group)
        self.assertTrue(
            group.get("group_name") is None or isinstance(group.get("group_name"), str)
        )
        self.assertIn("group_title", group)
        self.assertTrue(
            group.get("group_title") is None
            or isinstance(group.get("group_title"), str)
        )
        self.assertIn("status", group)
        self.assertTrue(
            group.get("status") is None or isinstance(group.get("status"), str)
        )
        self.assertIn("user", group)
        self.assertTrue(group.get("user") is None or isinstance(group.get("user"), str))

    def test_user_groups_by_username_get_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/users/groups/<username>' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/users/groups/andy", AuthVariant.FORBIDDEN
        )

    def test_user_groups_by_username_get_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/users/groups/<username>' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/users/groups/andy", AuthVariant.UNAUTHORIZED
        )

    def test_user_teams_by_username_get_route_200(self) -> None:
        """
        Test performing a successful HTTP GET request on the '/v2/users/teams/<username>' route.
        """
        response: Response = self.client.get(
            "/v2/users/teams/andy", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/users/teams/andy")

        teams = response_json.get("teams")
        self.assertGreater(len(teams), 0)

        team = teams[0]
        self.assertIn("team_name", team)
        self.assertTrue(
            team.get("team_name") is None or isinstance(team.get("team_name"), str)
        )
        self.assertIn("title", team)
        self.assertTrue(team.get("title") is None or isinstance(team.get("title"), str))
        self.assertIn("status", team)
        self.assertTrue(
            team.get("status") is None or isinstance(team.get("status"), str)
        )
        self.assertIn("user", team)
        self.assertTrue(team.get("user") is None or isinstance(team.get("user"), str))

    def test_user_teams_by_username_get_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/users/teams/<username>' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/users/teams/andy", AuthVariant.FORBIDDEN
        )

    def test_user_teams_by_username_get_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/users/teams/<username>' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/users/teams/andy", AuthVariant.UNAUTHORIZED
        )

    def test_user_memberships_by_username_get_route_200(self) -> None:
        """
        Test performing a successful HTTP GET request on the '/v2/users/memberships/<username>' route.
        """
        response: Response = self.client.get(
            "/v2/users/memberships/andy",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/users/memberships/andy")

        memberships = response_json.get("memberships")
        self.assertGreater(len(memberships), 0)

        team_membership = memberships[0]
        self.assertIn("team_name", team_membership)
        self.assertTrue(
            team_membership.get("team_name") is None
            or isinstance(team_membership.get("team_name"), str)
        )
        self.assertIn("title", team_membership)
        self.assertTrue(
            team_membership.get("title") is None
            or isinstance(team_membership.get("title"), str)
        )
        self.assertIn("status", team_membership)
        self.assertTrue(
            team_membership.get("status") is None
            or isinstance(team_membership.get("status"), str)
        )
        self.assertIn("user", team_membership)
        self.assertTrue(
            team_membership.get("user") is None
            or isinstance(team_membership.get("user"), str)
        )
        self.assertIn("groups", team_membership)
        self.assertTrue(
            team_membership.get("groups") is None
            or isinstance(team_membership.get("groups"), list)
        )

        groups = team_membership.get("groups")
        self.assertGreaterEqual(len(groups), 0)

        if len(groups) > 0:
            group_membership = groups[0]
            self.assertIn("group_name", group_membership)
            self.assertTrue(
                group_membership.get("group_name") is None
                or isinstance(group_membership.get("group_name"), str)
            )
            self.assertIn("group_title", group_membership)
            self.assertTrue(
                group_membership.get("group_title") is None
                or isinstance(group_membership.get("group_title"), str)
            )
            self.assertIn("status", group_membership)
            self.assertTrue(
                group_membership.get("status") is None
                or isinstance(group_membership.get("status"), str)
            )
            self.assertIn("user", group_membership)
            self.assertTrue(
                group_membership.get("user") is None
                or isinstance(group_membership.get("user"), str)
            )

    def test_user_memberships_by_username_get_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/users/memberships/<username>' route.
        """
        test_route_auth(
            self,
            self.client,
            "GET",
            "/v2/users/memberships/andy",
            AuthVariant.FORBIDDEN,
        )

    def test_user_memberships_by_username_get_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/users/memberships/<username>' route.
        """
        test_route_auth(
            self,
            self.client,
            "GET",
            "/v2/users/memberships/andy",
            AuthVariant.UNAUTHORIZED,
        )

    def test_user_memberships_by_username_put_route_leave_join_groups_201(self) -> None:
        """
        Test performing a successful HTTP PUT request on the '/v2/users/memberships/<username>' route by leaving and
        joining groups.
        """
        request_body = json.dumps(
            {
                "teams_joined": [],
                "teams_left": [],
                "groups_joined": [{"team_name": "saintsxctf", "group_name": "mensxc"}],
                "groups_left": [],
            }
        )

        response: Response = self.client.put(
            "/v2/users/memberships/andy",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response_json.get("self"), "/v2/users/memberships/andy")
        self.assertTrue(response_json.get("updated"))

        request_body = json.dumps(
            {
                "teams_joined": [],
                "teams_left": [],
                "groups_joined": [{"team_name": "saintsxctf", "group_name": "menstf"}],
                "groups_left": [{"team_name": "saintsxctf", "group_name": "mensxc"}],
            }
        )

        response: Response = self.client.put(
            "/v2/users/memberships/andy",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response_json.get("self"), "/v2/users/memberships/andy")
        self.assertTrue(response_json.get("updated"))

    def test_user_memberships_by_username_put_route_leave_join_teams_201(self) -> None:
        """
        Test performing a successful HTTP PUT request on the '/v2/users/memberships/<username>' route by leaving and
        joining teams.
        """
        create_andy2_test_user(self)

        asyncio.run(
            get_jwt_token(
                test_suite=self,
                auth_url=self.auth_url,
                client_id="andy2",
                client_secret="B0unDTw0",
            )
        )

        request_body = json.dumps(
            {
                "teams_joined": ["saintsxctf_alumni"],
                "teams_left": ["saintsxctf"],
                "groups_joined": [],
                "groups_left": [],
            }
        )

        response: Response = self.client.put(
            "/v2/users/memberships/andy2",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwts.get('andy2')}"},
        )
        response_json: dict = response.get_json()

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response_json.get("self"), "/v2/users/memberships/andy2")
        self.assertTrue(response_json.get("updated"))

        request_body = json.dumps(
            {
                "teams_joined": ["saintsxctf"],
                "teams_left": ["xc_alumni"],
                "groups_joined": [{"team_name": "saintsxctf", "group_name": "mensxc"}],
                "groups_left": [],
            }
        )

        response: Response = self.client.put(
            "/v2/users/memberships/andy2",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwts.get('andy2')}"},
        )
        response_json: dict = response.get_json()

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response_json.get("self"), "/v2/users/memberships/andy2")
        self.assertTrue(response_json.get("updated"))

    def test_user_memberships_by_username_put_route_500_invalid_team(self) -> None:
        """
        Test performing an unsuccessful HTTP PUT request on the '/v2/users/memberships/<username>' route by joining a
        team that doesnt exist.
        """
        request_body = json.dumps(
            {
                "teams_joined": ["invalid"],
                "teams_left": [],
                "groups_joined": [],
                "groups_left": [],
            }
        )

        response: Response = self.client.put(
            "/v2/users/memberships/andy",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()

        self.assertEqual(response.status_code, 500)
        self.assertEqual(response_json.get("self"), "/v2/users/memberships/andy")
        self.assertFalse(response_json.get("updated"))
        self.assertEqual(
            response_json.get("error"), "failed to update the user's memberships"
        )

    def test_user_memberships_by_username_put_route_500_invalid_group(self) -> None:
        """
        Test performing an unsuccessful HTTP PUT request on the '/v2/users/memberships/<username>' route by joining a
        group that doesnt exist.
        """
        request_body = json.dumps(
            {
                "teams_joined": [],
                "teams_left": [],
                "groups_joined": [{"team_name": "saintsxctf", "group_name": "invalid"}],
                "groups_left": [],
            }
        )

        response: Response = self.client.put(
            "/v2/users/memberships/andy",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()

        self.assertEqual(response.status_code, 500)
        self.assertEqual(response_json.get("self"), "/v2/users/memberships/andy")
        self.assertFalse(response_json.get("updated"))
        self.assertEqual(
            response_json.get("error"), "failed to update the user's memberships"
        )

    def test_user_memberships_by_username_put_route_400_other_user(self) -> None:
        """
        Test performing an unsuccessful HTTP PUT request on the '/v2/users/memberships/<username>' route by trying to
        update the memberships of another user.
        """
        request_body = json.dumps(
            {
                "teams_joined": [],
                "teams_left": [],
                "groups_joined": [{"team_name": "saintsxctf", "group_name": "alumni"}],
                "groups_left": [],
            }
        )

        response: Response = self.client.put(
            "/v2/users/memberships/andy2",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/users/memberships/andy2")
        self.assertFalse(response_json.get("updated"))
        self.assertEqual(
            response_json.get("error"),
            "User andy is not authorized to update the memberships of user andy2.",
        )

    def test_user_memberships_by_username_put_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP PUT request on the '/v2/users/memberships/<username>' route.
        """
        test_route_auth(
            self,
            self.client,
            "PUT",
            "/v2/users/memberships/andy",
            AuthVariant.FORBIDDEN,
        )

    def test_user_memberships_by_username_put_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP PUT request on the '/v2/users/memberships/<username>' route.
        """
        test_route_auth(
            self,
            self.client,
            "PUT",
            "/v2/users/memberships/andy",
            AuthVariant.UNAUTHORIZED,
        )

    def test_user_notifications_by_username_get_route_200(self) -> None:
        """
        Test performing a successful HTTP GET request on the '/v2/users/notifications/<username>' route.
        """
        response: Response = self.client.get(
            "/v2/users/notifications/andy",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/users/notifications/andy")

        notifications = response_json.get("notifications")
        self.assertGreater(len(notifications), 0)

        notification = notifications[0]
        self.assertIn("notification_id", notification)
        self.assertTrue(
            notification.get("notification_id") is None
            or isinstance(notification.get("notification_id"), int)
        )
        self.assertIn("username", notification)
        self.assertTrue(
            notification.get("username") is None
            or isinstance(notification.get("username"), str)
        )
        self.assertIn("time", notification)
        self.assertTrue(
            notification.get("time") is None
            or isinstance(notification.get("time"), str)
        )
        self.assertIn("link", notification)
        self.assertTrue(
            notification.get("link") is None
            or isinstance(notification.get("link"), str)
        )
        self.assertIn("viewed", notification)
        self.assertTrue(
            notification.get("viewed") is None
            or isinstance(notification.get("viewed"), str)
        )
        self.assertIn("description", notification)
        self.assertTrue(
            notification.get("description") is None
            or isinstance(notification.get("description"), str)
        )

    def test_user_notifications_by_username_get_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/users/notifications/<username>' route.
        """
        test_route_auth(
            self,
            self.client,
            "GET",
            "/v2/users/notifications/andy",
            AuthVariant.FORBIDDEN,
        )

    def test_user_notifications_by_username_get_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/users/notifications/<username>' route.
        """
        test_route_auth(
            self,
            self.client,
            "GET",
            "/v2/users/notifications/andy",
            AuthVariant.UNAUTHORIZED,
        )

    def test_user_flair_by_username_get_route_200(self) -> None:
        """
        Test performing a successful HTTP GET request on the '/v2/users/flair/<username>' route.
        """
        response: Response = self.client.get(
            "/v2/users/flair/andy", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/users/flair/andy")

        flair_list = response_json.get("flair")
        self.assertGreater(len(flair_list), 0)

        flair = flair_list[0]
        self.assertIn("flair_id", flair)
        self.assertTrue(
            flair.get("flair_id") is None or isinstance(flair.get("flair_id"), int)
        )
        self.assertIn("username", flair)
        self.assertTrue(
            flair.get("username") is None or isinstance(flair.get("username"), str)
        )
        self.assertIn("flair", flair)
        self.assertTrue(
            flair.get("flair") is None or isinstance(flair.get("flair"), str)
        )

    def test_user_flair_by_username_get_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/users/flair/<username>' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/users/flair/andy", AuthVariant.FORBIDDEN
        )

    def test_user_flair_by_username_get_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/users/flair/<username>' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/users/flair/andy", AuthVariant.UNAUTHORIZED
        )

    def test_user_statistics_by_username_get_route_400_no_existing(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/users/statistics/<username>' route.  This test proves that
        trying to get statistics for a user that doesn't exist results in a 400 error.
        """
        # So. Much. Salad.
        response: Response = self.client.get(
            "/v2/users/statistics/bound2",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/users/statistics/bound2")
        self.assertIsNone(response_json.get("user"))
        self.assertEqual(
            response_json.get("error"), "there is no user with this username"
        )

    def test_user_statistics_by_username_get_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/users/statistics/<username>' route.  This test proves that
        trying to get a user's statistics is successful if the user exists.
        """
        response: Response = self.client.get(
            "/v2/users/statistics/andy", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/users/statistics/andy")
        self.assertIsNotNone(response_json.get("stats"))

        statistics = response_json.get("stats")

        self.assertIn("miles_all_time", statistics)
        self.assertTrue(
            statistics.get("miles_all_time") is None
            or isinstance(statistics.get("miles_all_time"), float)
        )
        self.assertIn("miles_past_month", statistics)
        self.assertTrue(
            statistics.get("miles_past_month") is None
            or isinstance(statistics.get("miles_past_month"), float)
        )
        self.assertIn("miles_past_week", statistics)
        self.assertTrue(
            statistics.get("miles_past_week") is None
            or isinstance(statistics.get("miles_past_week"), float)
        )
        self.assertIn("miles_past_year", statistics)
        self.assertTrue(
            statistics.get("miles_past_year") is None
            or isinstance(statistics.get("miles_past_year"), float)
        )
        self.assertIn("run_miles_all_time", statistics)
        self.assertTrue(
            statistics.get("run_miles_all_time") is None
            or isinstance(statistics.get("run_miles_all_time"), float)
        )
        self.assertIn("run_miles_past_year", statistics)
        self.assertTrue(
            statistics.get("run_miles_past_year") is None
            or isinstance(statistics.get("run_miles_past_year"), float)
        )
        self.assertIn("run_miles_past_month", statistics)
        self.assertTrue(
            statistics.get("run_miles_past_month") is None
            or isinstance(statistics.get("run_miles_past_month"), float)
        )
        self.assertIn("run_miles_past_week", statistics)
        self.assertTrue(
            statistics.get("run_miles_past_week") is None
            or isinstance(statistics.get("run_miles_past_week"), float)
        )
        self.assertIn("feel_all_time", statistics)
        self.assertTrue(
            statistics.get("feel_all_time") is None
            or isinstance(statistics.get("feel_all_time"), float)
        )
        self.assertIn("feel_past_year", statistics)
        self.assertTrue(
            statistics.get("feel_past_year") is None
            or isinstance(statistics.get("feel_past_year"), float)
        )
        self.assertIn("feel_past_month", statistics)
        self.assertTrue(
            statistics.get("feel_past_month") is None
            or isinstance(statistics.get("feel_past_month"), float)
        )
        self.assertIn("feel_past_week", statistics)
        self.assertTrue(
            statistics.get("feel_past_week") is None
            or isinstance(statistics.get("feel_past_week"), float)
        )

    def test_user_statistics_by_username_get_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/users/statistics/<username>' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/users/statistics/andy", AuthVariant.FORBIDDEN
        )

    def test_user_statistics_by_username_get_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/users/statistics/<username>' route.
        """
        test_route_auth(
            self,
            self.client,
            "GET",
            "/v2/users/statistics/andy",
            AuthVariant.UNAUTHORIZED,
        )

    def test_user_change_password_by_username_put_route_400_missing_required_field(
        self,
    ) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/users/<username>/change_password' route.  This test proves that
        calling this endpoint with missing required fields results in a 400 error.
        """
        # Missing the required 'new_password' field
        request_body = json.dumps({"forgot_password_code": "123456"})

        response: Response = self.client.put(
            "/v2/users/andy2/change_password",
            data=request_body,
            content_type="application/json",
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/users/andy2/change_password")
        self.assertEqual(response_json.get("password_updated"), False)
        self.assertEqual(response_json.get("forgot_password_code_deleted"), False)
        self.assertEqual(
            response_json.get("error"),
            "'forgot_password_code' and 'new_password' are required fields.",
        )

    def test_user_change_password_by_username_put_route_400_invalid_code(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/users/<username>/change_password' route.  This test proves that
        calling this endpoint with an invalid forgot password results in a 400 status code.
        """
        request_body = json.dumps(
            {"forgot_password_code": "123456", "new_password": "abcd1234"}
        )

        response: Response = self.client.put(
            "/v2/users/andy2/change_password",
            data=request_body,
            content_type="application/json",
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/users/andy2/change_password")
        self.assertEqual(response_json.get("password_updated"), False)
        self.assertEqual(response_json.get("forgot_password_code_deleted"), False)
        self.assertEqual(
            response_json.get("error"), "This forgot password code is invalid."
        )

    def test_user_change_password_by_username_put_route_400_other_users_code(
        self,
    ) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/users/<username>/change_password' route.  This test proves that
        calling this endpoint with a forgot password that belongs to a different user results in a 400 status code.
        """
        response: Response = self.client.post("/v2/forgot_password/andy")
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 201)
        self.assertTrue(response_json.get("created"))

        code = ForgotPassword.query.filter_by(username="andy").first().forgot_code

        request_body = json.dumps(
            {
                "forgot_password_code": code,
                "new_password": "abcd1234",
            }
        )

        response: Response = self.client.put(
            "/v2/users/andy2/change_password",
            data=request_body,
            content_type="application/json",
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/users/andy2/change_password")
        self.assertEqual(response_json.get("password_updated"), False)
        self.assertEqual(response_json.get("forgot_password_code_deleted"), False)
        self.assertEqual(
            response_json.get("error"),
            "This forgot password code is invalid.",
        )

    def test_user_change_password_by_username_put_route_200(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/users/<username>/change_password' route.  This test proves that
        a reset follows the password rule, and that a successful one cancels all of the user's codes.
        """
        create_andy2_test_user(self)

        for _ in range(2):
            response: Response = self.client.post("/v2/forgot_password/andy2")
            self.assertEqual(response.status_code, 201)

        codes = [
            code.forgot_code
            for code in ForgotPassword.query.filter_by(username="andy2")
        ]
        self.assertGreaterEqual(len(codes), 2)

        def change_password(code: str, password: str) -> Response:
            return self.client.put(
                "/v2/users/andy2/change_password",
                json={"forgot_password_code": code, "new_password": password},
            )

        response: Response = change_password(codes[0], "B0unDTw")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.get_json().get("error"),
            "Password must contain at least 8 characters.",
        )

        response: Response = change_password(codes[0], "B0unDTw0")
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/users/andy2/change_password")
        self.assertEqual(response_json.get("password_updated"), True)
        self.assertEqual(response_json.get("forgot_password_code_deleted"), True)

        for code in codes:
            self.assertEqual(change_password(code, "B0unDTw0").status_code, 400)

    @unittest.skip("Password Change Does Not Require Authorization")
    def test_user_change_password_by_username_put_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP PUT request on the '/v2/users/<username>/change_password' route.
        """
        test_route_auth(
            self,
            self.client,
            "PUT",
            "/v2/users/andy/change_password",
            AuthVariant.FORBIDDEN,
        )

    @unittest.skip("Password Change Does Not Require Authorization")
    def test_user_change_password_by_username_put_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP PUT request on the '/v2/users/<username>/change_password' route.
        """
        test_route_auth(
            self,
            self.client,
            "PUT",
            "/v2/users/andy/change_password",
            AuthVariant.UNAUTHORIZED,
        )

    def test_user_update_last_login_by_username_put_route_400_other_user(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/users/<username>/update_last_login' route.  This test proves
        that calling this endpoint with the proper fields but on a different user than the one authenticated results in
        a 400 status code.
        """
        response: Response = self.client.put(
            "/v2/users/andy2/update_last_login",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/users/andy2/update_last_login")
        self.assertEqual(response_json.get("last_login_updated"), False)
        self.assertEqual(
            response_json.get("error"),
            "User andy is not authorized to update the last login date of user andy2.",
        )

    def test_user_update_last_login_by_username_put_route_200(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/users/<username>/update_last_login' route.  This test proves
        that calling this endpoint with the proper fields results in a 200 status code.
        """
        response: Response = self.client.put(
            "/v2/users/andy/update_last_login",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/users/andy/update_last_login")
        self.assertEqual(response_json.get("last_login_updated"), True)

    def test_user_update_last_login_by_username_put_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP PUT request on the '/v2/users/<username>/update_last_login' route.
        """
        test_route_auth(
            self,
            self.client,
            "PUT",
            "/v2/users/andy/update_last_login",
            AuthVariant.FORBIDDEN,
        )

    def test_user_update_last_login_by_username_put_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP PUT request on the '/v2/users/<username>/update_last_login' route.
        """
        test_route_auth(
            self,
            self.client,
            "PUT",
            "/v2/users/andy/update_last_login",
            AuthVariant.UNAUTHORIZED,
        )

    def test_user_lookup_by_username_get_route_400(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/users/lookup/<username>' route.  This test proves
        that looking for a user with a username that doesn't exist results in a HTTP 400 error.
        """
        response: Response = self.client.get("/v2/users/lookup/invalid_username")
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/users/lookup/invalid_username")
        self.assertFalse(response_json.get("exists"))
        self.assertEqual(
            response_json.get("error"), "There is no user with this username or email."
        )

    def test_user_lookup_by_username_get_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/users/lookup/<username>' route.  This test proves that
        looking for a user with a valid username results in a 200 status.
        """
        response: Response = self.client.get("/v2/users/lookup/andy")
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/users/lookup/andy")
        self.assertTrue(response_json.get("exists"))

    def test_user_get_links_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/users/links' route.  This test proves that calling
        this endpoint returns a list of other user endpoints.
        """
        response: Response = self.client.get("/v2/users/links")
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/users/links")
        self.assertEqual(len(response_json.get("endpoints")), 17)


class TestNewUser(TestSuite):
    """
    Test deleting a user and joining groups with a user who is new for each test.  The new user is an accepted member of
    the team 'saintsxctf' and its group 'alumni', of which the user 'andy' is an admin.
    """

    def setUp(self) -> None:
        """
        Create the new user and sign in as them.
        """
        super().setUp()
        self.username = create_test_user(self)
        asyncio.run(
            get_jwt_token(
                test_suite=self,
                auth_url=self.auth_url,
                client_id=self.username,
                client_secret="password",
            )
        )
        self.jwts["andy"] = self.jwt

    def tearDown(self) -> None:
        """
        Remove the new user, even if the test failed.
        """
        remove_test_user(self.username)
        super().tearDown()

    def send(
        self, signed_in: str, verb: str, url: str, body: dict | None = None
    ) -> Response:
        """
        Make a request as a certain user.
        :param signed_in: The username of the user who makes the request.
        :param verb: The HTTP verb of the request.
        :param url: The path of the request.
        :param body: The JSON body of the request, if it has one.
        :return: The response of the API.
        """
        return self.client.open(
            url,
            method=verb,
            json=body,
            headers={"Authorization": f"Bearer {self.jwts[signed_in]}"},
        )

    def get_usernames(self) -> set:
        """
        Get the users in the API's list.
        :return: Their usernames.
        """
        response = self.send("andy", "GET", "/v2/users/")
        self.assertEqual(200, response.status_code)
        return {user["username"] for user in response.get_json()["users"]}

    def test_statistics_of_user_without_logs(self) -> None:
        """
        Prove that a new user, who has no logs, has statistics instead of an error.
        """
        for route in ("statistics", "snapshot"):
            with self.subTest(route):
                response = self.send(
                    "andy", "GET", f"/v2/users/{route}/{self.username}"
                )
                self.assertEqual(200, response.status_code)

    def test_another_user_cannot_delete_a_user(self) -> None:
        """
        Prove that users can't delete each other, even if one is an admin of the other's group, and that both users stay.
        """
        self.assertTrue(GroupMemberDao.is_admin(1, "andy"))
        self.assertIsNotNone(GroupMemberDao.get_group_member(1, self.username))

        for signed_in, other in (("andy", self.username), (self.username, "andy")):
            with self.subTest(f"{signed_in} deletes {other}"):
                response = self.send(signed_in, "DELETE", f"/v2/users/soft/{other}")
                self.assertEqual(400, response.status_code)
                self.assertFalse(response.get_json()["deleted"])
                self.assertEqual(
                    f"User {signed_in} is not authorized to soft delete user {other}.",
                    response.get_json()["error"],
                )
                self.assertEqual(
                    200,
                    self.send(other, "GET", f"/v2/users/{other}").status_code,
                )

    def test_nobody_can_hard_delete_a_user(self) -> None:
        """
        Prove that the route which removes a user from the database is off for everyone, and that the user stays.
        """
        for signed_in in ("andy", self.username):
            with self.subTest(signed_in):
                response = self.send(signed_in, "DELETE", f"/v2/users/{self.username}")
                self.assertEqual(403, response.status_code)
                self.assertIn(self.username, self.get_usernames())

    def test_user_can_delete_themselves(self) -> None:
        """
        Prove that users can delete their own account, which hides it from others, ends their session, and changes no
        other user.
        """
        usernames = self.get_usernames()
        self.assertIn(self.username, usernames)

        url = f"/v2/users/soft/{self.username}"
        self.assertEqual(204, self.send(self.username, "DELETE", url).status_code)

        self.assertEqual(usernames - {self.username}, self.get_usernames())
        self.assertEqual(
            400, self.send("andy", "GET", f"/v2/users/{self.username}").status_code
        )
        self.assertEqual(
            403, self.send(self.username, "GET", "/v2/users/andy").status_code
        )

    def test_hard_delete_removes_user_and_team_memberships(self) -> None:
        """
        Prove that the hard delete, which no route can reach while it's off, removes a user and their team memberships
        from the database, and nobody else's.
        """

        def get_rows() -> tuple:
            # pylint: disable=no-member
            db.session.rollback()
            return tuple(
                db.session.execute(text(query)).scalars().all()
                for query in (
                    "SELECT username FROM users ORDER BY username",
                    "SELECT username FROM teammembers ORDER BY username",
                )
            )

        usernames, members = get_rows()
        self.assertIn(self.username, usernames)
        self.assertIn(self.username, members)

        self.assertTrue(UserDao.delete_user(self.username))

        self.assertEqual(
            (
                [name for name in usernames if name != self.username],
                [name for name in members if name != self.username],
            ),
            get_rows(),
        )

    def test_joining_group_requires_its_team(self) -> None:
        """
        Prove that a request to join a group makes no membership if the user isn't in the group's team, and makes a
        pending one if they join the team too.
        """
        for teams_joined, status in (([], None), (["saintsxctf_alumni"], "pending")):
            with self.subTest(teams_joined=teams_joined):
                response = self.send(
                    self.username,
                    "PUT",
                    f"/v2/users/memberships/{self.username}",
                    {
                        "teams_joined": teams_joined,
                        "teams_left": [],
                        "groups_joined": [
                            {
                                "team_name": "saintsxctf_alumni",
                                "group_name": "xc_alumni",
                            }
                        ],
                        "groups_left": [],
                    },
                )
                self.assertEqual(201, response.status_code)

                member = GroupMemberDao.get_group_member(8, self.username)
                self.assertEqual(status, member.status if member else None)
