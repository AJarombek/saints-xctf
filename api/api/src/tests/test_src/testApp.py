"""
Test suite for the entrypoint to the Flask application (api/test_src/app.py)
Author: Andrew Jarombek
Date: 6/22/2019
"""

from flask import abort, current_app, Response
from tests.TestSuite import TestSuite


class TestApp(TestSuite):
    def test_app_exists(self):
        """
        Test asserting that the current app import is truthy as expected.
        """
        self.assertTrue(current_app is not None)

    def test_non_existent_route(self) -> None:
        """
        Test performing an HTTP GET request against an endpoint that doesn't exist. This query should invoke the
        custom 404 error handler.
        """
        response: Response = self.client.get("/path/doesnt/exist")
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response_json.get("error_description"), "Page Not Found")
        self.assertGreater(len(response_json.get("exception")), 0)
        self.assertEqual(response_json.get("contact"), "andrew@jarombek.com")
        self.assertEqual(response_json.get("api_index"), "/versions")

    def test_error_responses(self) -> None:
        """
        Test the whole JSON response of each HTTP error that has a custom error handler.
        """
        contact = {"contact": "andrew@jarombek.com"}
        errors = {
            400: {"error_description": "Bad Request", **contact},
            401: {"error_description": "Unauthorized", **contact},
            403: {"error_description": "Forbidden", **contact},
            404: {"error_description": "Page Not Found", **contact},
            409: {
                "error_description": "Conflict",
                "message": "You do not have permission to make this request.",
            },
            424: {
                "error_description": "Failed Dependency",
                "message": "An internal API call failed.",
                **contact,
            },
            500: {"error_description": "Internal Server Error", **contact},
        }
        self.app.add_url_rule("/abort/<int:code>", view_func=abort)

        for code, body in errors.items():
            with self.subTest(code=code):
                response: Response = self.client.get(f"/abort/{code}")
                response_json: dict = response.get_json()
                self.assertEqual(response.status_code, code)
                self.assertTrue(response_json.pop("exception").startswith(f"{code} "))
                self.assertEqual(response_json, {**body, "api_index": "/versions"})

    def test_unhandled_exception(self) -> None:
        """
        Test that an exception which no route handles gets the 500 error response.
        """
        self.app.add_url_rule("/unhandled", "unhandled", lambda: 1 / 0)
        response: Response = self.client.get("/unhandled")
        self.assertEqual(response.status_code, 500)
        self.assertEqual(
            response.get_json().get("error_description"), "Internal Server Error"
        )
