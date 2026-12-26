"""
Test suite for the API routes that handle exercise logs (api/src/route/logRoute.py).
Author: Andrew Jarombek
Date: 11/17/2019
"""

import json
import unittest
from datetime import datetime

from flask import Response
from sqlalchemy import text

from tests.TestSuite import TestSuite
from tests.test_src.test_route.utils import test_route_auth, AuthVariant
from database import db
from model.Comment import Comment
from model.Log import Log


class TestLogRoute(TestSuite):
    def test_log_get_route_redirect(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/logs' route. This route is redirected to
        '/v2/logs/' by default.
        """
        response: Response = self.client.get(
            "/v2/logs", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        headers = response.headers
        self.assertEqual(response.status_code, 302)
        self.assertIn("/v2/logs/", headers.get("Location"))

    def test_log_get_route_redirect_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/logs' route.
        """
        test_route_auth(self, self.client, "GET", "/v2/logs", AuthVariant.FORBIDDEN)

    def test_log_get_route_redirect_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/logs' route.
        """
        test_route_auth(self, self.client, "GET", "/v2/logs", AuthVariant.UNAUTHORIZED)

    def test_log_post_route_redirect(self) -> None:
        """
        Test performing an HTTP POST request on the '/v2/logs' route. This route is redirected to
        '/v2/logs/' by default.
        """
        response: Response = self.client.post(
            "/v2/logs", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        headers = response.headers
        self.assertEqual(response.status_code, 307)
        self.assertIn("/v2/logs/", headers.get("Location"))

    def test_log_post_route_redirect_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP POST request on the '/v2/logs' route.
        """
        test_route_auth(self, self.client, "POST", "/v2/logs", AuthVariant.FORBIDDEN)

    def test_log_post_route_redirect_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP POST request on the '/v2/logs' route.
        """
        test_route_auth(self, self.client, "POST", "/v2/logs", AuthVariant.UNAUTHORIZED)

    @unittest.skip("Expensive Test")
    def test_log_get_all_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/logs/' route.  This test proves that the endpoint returns
        a list of logs.
        """
        response: Response = self.client.get(
            "/v2/logs/", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/logs")
        self.assertGreater(len(response_json.get("logs")), 1)

    def test_log_get_all_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/logs/' route.
        """
        test_route_auth(self, self.client, "GET", "/v2/logs/", AuthVariant.FORBIDDEN)

    def test_log_get_all_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/logs/' route.
        """
        test_route_auth(self, self.client, "GET", "/v2/logs/", AuthVariant.UNAUTHORIZED)

    def test_log_post_route_400_empty_body(self) -> None:
        """
        Test performing an HTTP POST request on the '/v2/logs/' route.  This test proves that calling this endpoint
        with an empty request body results in a 400 error code.
        """
        response: Response = self.client.post(
            "/v2/logs/", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/logs")
        self.assertEqual(response_json.get("added"), False)
        self.assertIsNone(response_json.get("log"))
        self.assertEqual(response_json.get("error"), "the request body isn't populated")

    def test_log_post_route_400_missing_required_field(self) -> None:
        """
        Test performing an HTTP POST request on the '/v2/logs/' route.  This test proves that calling this endpoint
        with missing required fields results in a 400 error.
        """
        # Missing the required 'date' field
        request_body = json.dumps(
            {
                "log_id": 2,
                "username": "andy",
                "first": "Andrew",
                "last": "Rivers",
                "type": "run",
                "feel": 6,
                "miles": 4.75,
                "time_created": str(datetime.now()),
            }
        )

        response: Response = self.client.post(
            "/v2/logs/",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/logs")
        self.assertEqual(response_json.get("added"), False)
        self.assertIsNone(response_json.get("log"))
        self.assertEqual(
            response_json.get("error"),
            "'username', 'first', 'last', 'date', 'type', and 'feel' are required fields",
        )

    def test_log_post_route_400_other_user(self) -> None:
        """
        Test performing an HTTP POST request on the '/v2/logs/' route.  This test proves that calling
        this endpoint with a valid request JSON results in a 400 error if a user is trying to create an exercise log
        for another user.
        """
        request_body = json.dumps(
            {
                "username": "andy2",
                "first": "Andrew",
                "last": "Rivers",
                "date": "2021-03-27",
                "type": "run",
                "feel": 6,
                "miles": 6.02,
                "description": "5.5 Miles slow around Central Park trails, 8x15 sec strides.  Flowers are blooming, "
                "very pretty.",
                "time_created": str(datetime.now()),
            }
        )

        response: Response = self.client.post(
            "/v2/logs/",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/logs")
        self.assertFalse(response_json.get("added"))
        self.assertIsNone(response_json.get("log"))
        self.assertEqual(
            response_json.get("error"),
            "User andy is not authorized to upload an exercise log for user andy2.",
        )

    def test_log_post_route_200(self) -> None:
        """
        Test performing an HTTP POST request on the '/v2/logs/' route.  This test proves that calling
        this endpoint with a valid request JSON results in a 200 success code and a new log object.
        """
        request_body = json.dumps(
            {
                "username": "andy",
                "first": "Andrew",
                "last": "Rivers",
                "date": "2019-11-21",
                "type": "run",
                "feel": 6,
                "miles": 4.75,
                "time_created": str(datetime.now()),
            }
        )

        response: Response = self.client.post(
            "/v2/logs/",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/logs")
        self.assertTrue(response_json.get("added"))
        self.assertIsNotNone(response_json.get("log"))

    def test_log_post_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP POST request on the '/v2/logs/' route.
        """
        test_route_auth(self, self.client, "POST", "/v2/logs/", AuthVariant.FORBIDDEN)

    def test_log_post_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP POST request on the '/v2/logs/' route.
        """
        test_route_auth(
            self, self.client, "POST", "/v2/logs/", AuthVariant.UNAUTHORIZED
        )

    def test_log_by_id_get_route_400(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/logs/<log_id>' route.  This test proves that trying to
        retrieve a log with an ID that doesn't exist results in a HTTP 400 error.
        """
        response: Response = self.client.get(
            "/v2/logs/0", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/logs/0")
        self.assertIsNone(response_json.get("log"))
        self.assertIsNone(response_json.get("comments"))
        self.assertEqual(
            response_json.get("error"), "there is no log with this identifier"
        )

    def test_log_by_id_get_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/logs/<log_id>' route.  This test proves that retrieving
        a log with a valid ID results in the log and a 200 status.
        """
        response: Response = self.client.get(
            "/v2/logs/1", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/logs/1")
        self.assertIsNotNone(response_json.get("log"))
        self.assertGreaterEqual(len(response_json.get("comments")), 1)

    def test_log_by_id_get_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/logs/<log_id>' route.
        """
        test_route_auth(self, self.client, "GET", "/v2/logs/1", AuthVariant.FORBIDDEN)

    def test_log_by_id_get_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/logs/<log_id>' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/logs/1", AuthVariant.UNAUTHORIZED
        )

    def test_log_by_id_put_route_400_no_existing(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/logs/<log_id>' route.  This test proves that trying to
        update a log that doesn't exist results in a 400 error.
        """
        response: Response = self.client.put(
            "/v2/logs/0", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/logs/0")
        self.assertFalse(response_json.get("updated"))
        self.assertIsNone(response_json.get("log"))
        self.assertEqual(
            response_json.get("error"), "there is no existing log with this id"
        )

    def test_log_by_id_put_route_400_other_users_log(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/logs/<log_id>' route.  This test proves that trying to
        update a log that belongs to another user results in a 400 error.
        """
        response: Response = self.client.get(
            "/v2/logs/36", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertIsNotNone(response_json.get("log"))

        request_body = json.dumps(response_json.get("log"))

        response: Response = self.client.put(
            "/v2/logs/36",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/logs/36")
        self.assertFalse(response_json.get("updated"))
        self.assertIsNone(response_json.get("log"))
        self.assertEqual(
            response_json.get("error"),
            "User andy is not authorized to update an exercise log owned by user dotty.",
        )

    def test_log_by_id_put_route_400_no_update(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/logs/<log_id>' route.  This test proves that if the
        updated log is the same as the original log, a 400 error is returned.
        """
        response: Response = self.client.get(
            "/v2/logs/1", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertIsNotNone(response_json.get("log"))

        request_body = json.dumps(response_json.get("log"))

        response: Response = self.client.put(
            "/v2/logs/1",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/logs/1")
        self.assertFalse(response_json.get("updated"))
        self.assertIsNone(response_json.get("log"))
        self.assertEqual(
            response_json.get("error"),
            "the log submitted is equal to the existing log with the same id",
        )

    def test_log_by_id_put_route_200(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/logs/<log_id>' route.  This test proves that if a valid
        log JSON is passed to this endpoint, the existing log will be updated and a valid 200 response code
        will be returned.
        """
        request_body = json.dumps(
            {
                "log_id": 1,
                "username": "andy",
                "first": "Andrew",
                "last": "Rivers",
                "name": "Rockies",
                "location": "Sleepy Hollow, NY",
                "date": "2016-12-23",
                "type": "run",
                "distance": 8.5,
                "metric": "miles",
                "miles": 8.5,
                "time": "00:59:00",
                "pace": "00:07:04",
                "feel": 8,
                "description": f"Really nice run through the trails at night.  (Edited {datetime.now()})",
                "time_created": "0000-00-00 00:00:00",
                "deleted": False,
            }
        )

        response: Response = self.client.put(
            "/v2/logs/1",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/logs/1")
        self.assertTrue(response_json.get("updated"))
        self.assertIsNotNone(response_json.get("log"))

    def test_log_by_id_put_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP PUT request on the '/v2/logs/<log_id>' route.
        """
        test_route_auth(self, self.client, "PUT", "/v2/logs/1", AuthVariant.FORBIDDEN)

    def test_log_by_id_put_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP PUT request on the '/v2/logs/<log_id>' route.
        """
        test_route_auth(
            self, self.client, "PUT", "/v2/logs/1", AuthVariant.UNAUTHORIZED
        )

    def test_log_by_id_delete_route_400_no_existing(self) -> None:
        """
        Test performing an HTTP DELETE request on the '/v2/logs/<log_id>' route.  This test proves that the
        endpoint should return a 400 failure status if the log does not exist.
        """
        response: Response = self.client.delete(
            "/v2/logs/0", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertFalse(response_json.get("deleted"))
        self.assertEqual(
            "There is no existing exercise log with this id.",
            response_json.get("error"),
        )

    def test_log_by_id_delete_route_400_other_users_log(self) -> None:
        """
        Test performing an HTTP DELETE request on the '/v2/logs/<log_id>' route.  This test proves that the
        endpoint should return a 400 failure status if the log belongs to another user.
        """
        response: Response = self.client.delete(
            "/v2/logs/36", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertFalse(response_json.get("deleted"))
        self.assertEqual(
            "User andy is not authorized to delete an exercise log owned by user dotty.",
            response_json.get("error"),
        )

    def test_log_by_id_delete_route_204(self) -> None:
        """
        Test performing an HTTP DELETE request on the '/v2/logs/<log_id>' route.  This test proves that the
        endpoint should return a 204 success status if the log id is valid.
        """
        request_body = json.dumps(
            {
                "username": "andy",
                "first": "Andrew",
                "last": "Rivers",
                "name": "Central Park Trails + Strides",
                "location": "New York, NY",
                "date": "2021-03-26",
                "type": "run",
                "time": "00:43:47",
                "feel": 6,
                "description": "Going to try and run a 5K time trial around central park on Sunday, stride progressions "
                "today and 15 second strides tomorrow.",
                "time_created": "2021-03-26 16:00:00",
                "deleted": False,
            }
        )
        response: Response = self.client.post(
            "/v2/logs/",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        log_id = response_json.get("log").get("log_id")

        response: Response = self.client.delete(
            f"/v2/logs/{log_id}", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        self.assertEqual(response.status_code, 204)

    def test_log_by_id_delete_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP DELETE request on the '/v2/logs/<log_id>' route.
        """
        test_route_auth(
            self, self.client, "DELETE", "/v2/logs/1", AuthVariant.FORBIDDEN
        )

    def test_log_by_id_delete_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP DELETE request on the '/v2/logs/<log_id>' route.
        """
        test_route_auth(
            self, self.client, "DELETE", "/v2/logs/1", AuthVariant.UNAUTHORIZED
        )

    def test_log_by_id_soft_delete_route_400_no_existing(self) -> None:
        """
        Test performing an HTTP DELETE request on the '/v2/logs/soft/<log_id>' route.  This test proves that if
        the log doesn't exist, a 400 error is returned.
        """
        # Ensure that the log was already deleted before testing the DELETE endpoint
        self.client.delete(
            "/v2/logs/0", headers={"Authorization": f"Bearer {self.jwt}"}
        )

        response: Response = self.client.delete(
            "/v2/logs/soft/0", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertFalse(response_json.get("deleted"))

    def test_log_by_id_soft_delete_route_400_already_deleted(self) -> None:
        """
        Test performing an HTTP DELETE request on the '/v2/logs/soft/<comment_id>' route.  This test proves that if
        the comment was already soft deleted, a 400 error is returned.
        """
        # Ensure that the log was already soft deleted before testing the DELETE endpoint
        request_body = json.dumps(
            {
                "username": "andy",
                "first": "Andrew",
                "last": "Rivers",
                "name": "Bike Warmup",
                "location": "Riverside, CT",
                "date": "2019-11-23",
                "type": "bike",
                "time": "00:35:00",
                "feel": 5,
                "description": "Loosen up my legs before running this morning, my knee hurt a little bit yesterday and I"
                "want it to be healthy for the Manchester Road Race on Thursday.",
                "time_created": "2019-11-23 16:00:00",
                "deleted": False,
            }
        )
        response: Response = self.client.post(
            "/v2/logs/",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        log_id = response_json.get("log").get("log_id")

        response: Response = self.client.delete(
            f"/v2/logs/soft/{log_id}", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        self.assertEqual(response.status_code, 204)

        response: Response = self.client.delete(
            f"/v2/logs/soft/{log_id}", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        self.assertEqual(response.status_code, 400)

    def test_log_by_id_soft_delete_route_400_other_users_log(self) -> None:
        """
        Test performing an HTTP DELETE request on the '/v2/logs/<log_id>' route.  This test proves that the
        endpoint should return a 400 failure status if the log belongs to another user.
        """
        response: Response = self.client.delete(
            "/v2/logs/soft/36", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertFalse(response_json.get("deleted"))
        self.assertEqual(
            "User andy is not authorized to soft delete an exercise log owned by user dotty.",
            response_json.get("error"),
        )

    def test_log_by_id_soft_delete_route_204(self) -> None:
        """
        Test performing an HTTP DELETE request on the '/v2/logs/soft/<log_id>' route.  This test proves that
        soft deleting an existing non-soft deleted log will execute successfully and return a valid 204 status.
        """
        # Ensure that the log exists before testing the soft DELETE endpoint
        request_body = json.dumps(
            {
                "username": "andy",
                "first": "Andrew",
                "last": "Rivers",
                "name": "Short Morning Run",
                "location": "Riverside, CT",
                "date": "2019-11-23",
                "type": "run",
                "distance": 2.3,
                "metric": "miles",
                "miles": 2.3,
                "time": "00:16:24",
                "pace": "00:07:08",
                "feel": 5,
                "description": "Short run around the neighborhood after unloading Christmas trees this morning.",
                "time_created": "2019-11-23 15:00:00",
                "deleted": False,
            }
        )
        response: Response = self.client.post(
            "/v2/logs/",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        log_id = response_json.get("log").get("log_id")

        response = self.client.delete(
            f"/v2/logs/soft/{log_id}", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        self.assertEqual(response.status_code, 204)

        response: Response = self.client.get(
            f"/v2/logs/{log_id}", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertIsNone(response_json.get("log"))
        self.assertEqual(
            "there is no log with this identifier", response_json.get("error")
        )

    def test_log_by_id_soft_delete_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP DELETE request on the '/v2/logs/soft/<log_id>' route.
        """
        test_route_auth(
            self, self.client, "DELETE", "/v2/logs/soft/1", AuthVariant.FORBIDDEN
        )

    def test_log_by_id_soft_delete_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP DELETE request on the '/v2/logs/soft/<log_id>' route.
        """
        test_route_auth(
            self, self.client, "DELETE", "/v2/logs/soft/1", AuthVariant.UNAUTHORIZED
        )

    def test_log_get_links_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/logs/links' route.  This test proves that calling
        this endpoint returns a list of other log endpoints.
        """
        response: Response = self.client.get("/v2/logs/links")
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/logs/links")
        self.assertEqual(len(response_json.get("endpoints")), 6)


class TestLogValues(TestSuite):
    """
    Prove which logs, comments and calculated values the API returns.  The logs that these tests add belong to the user
    'andy', and are removed after each test.
    """

    BODY = {
        "username": "andy",
        "first": "Andy",
        "last": "Rivers",
        "date": "2020-02-29",
        "type": "run",
        "feel": 6,
    }

    def setUp(self) -> None:
        """
        Keep track of the logs that a test adds.
        """
        super().setUp()
        self.log_ids = []

    def tearDown(self) -> None:
        """
        Remove the logs that the test added and their comments, even if the test failed.
        """
        # pylint: disable=no-member
        db.session.rollback()
        Comment.query.filter(Comment.log_id.in_(self.log_ids)).delete()
        Log.query.filter(Log.log_id.in_(self.log_ids)).delete()
        db.session.commit()
        super().tearDown()

    def send(self, verb: str, url: str, body: dict | None = None) -> dict:
        """
        Make a successful request as the user 'andy'.
        :param verb: The HTTP verb of the request.
        :param url: The path of the request.
        :param body: The JSON body of the request, if it has one.
        :return: The JSON body of the response.
        """
        response: Response = self.client.open(
            url,
            method=verb,
            json=body,
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        self.assertEqual(200, response.status_code)
        return response.get_json()

    def add_log(self, **fields) -> int:
        """
        Add a log with the API.
        :param fields: The fields of the log besides the required ones.
        :return: The id of the log.
        """
        log_id = self.send("POST", "/v2/logs/", {**self.BODY, **fields})["log"][
            "log_id"
        ]
        self.log_ids.append(log_id)
        return log_id

    def add_comment(self, log_id: int, content: str, deleted: bool = False) -> None:
        """
        Add a comment to the database.
        :param log_id: The id of the log that the comment is on.
        :param content: The text of the comment.
        :param deleted: Whether the comment is soft deleted.
        """
        # pylint: disable=no-member
        db.session.add(
            Comment(
                {
                    "username": "dotty",
                    "first": "Dotty",
                    "last": "J",
                    "log_id": log_id,
                    "time": datetime.now(),
                    "content": content,
                    "deleted": deleted,
                }
            )
        )
        db.session.commit()

    def assert_saved(self, log_id: int, expected: dict) -> None:
        """
        Prove that a log was saved with certain values.
        :param log_id: The id of the log.
        :param expected: The names and values of the fields to check.
        """
        log = self.send("GET", f"/v2/logs/{log_id}")["log"]
        self.assertEqual(expected, {field: log[field] for field in expected})

    def test_log_with_distance_but_no_time(self) -> None:
        """
        Prove that a log with a distance but no time is saved without a pace.
        """
        log_id = self.add_log(distance=5, metric="miles")
        self.assert_saved(
            log_id, {"distance": 5, "miles": 5, "time": None, "pace": None}
        )

        self.send(
            "PUT", f"/v2/logs/{log_id}", {**self.BODY, "distance": 6, "metric": "miles"}
        )
        self.assert_saved(
            log_id, {"distance": 6, "miles": 6, "time": None, "pace": None}
        )

    def test_all_logs_with_their_comments(self) -> None:
        """
        Prove that '/v2/logs/' returns every log that isn't deleted, by date, each with its own comments that aren't
        deleted.  Unlike the skipped test_log_get_all_route_200(), it's meant for the few logs of the test database: the
        route makes a query for the comments of each log.
        """
        two_comments = self.add_log(
            name="Two comments", distance=5, metric="miles", time="00:40:00"
        )
        one_comment = self.add_log(name="One comment")
        no_comments = self.add_log(name="No comments")
        deleted_log = self.add_log(name="Deleted")

        self.add_comment(two_comments, "First")
        self.add_comment(two_comments, "Second")
        self.add_comment(two_comments, "Deleted", deleted=True)
        self.add_comment(one_comment, "Third")
        self.add_comment(no_comments, "Deleted", deleted=True)

        response: Response = self.client.delete(
            f"/v2/logs/soft/{deleted_log}",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        self.assertEqual(204, response.status_code)

        response_json = self.send("GET", "/v2/logs/")
        self.assertEqual("/v2/logs", response_json["self"])

        # Read the rows without the API's query, and choose the ones that aren't deleted here.
        # pylint: disable=no-member
        db.session.rollback()
        rows = db.session.execute(text("SELECT log_id, deleted FROM logs")).all()
        log_ids = [log["log_id"] for log in response_json["logs"]]
        self.assertCountEqual([row.log_id for row in rows if not row.deleted], log_ids)
        self.assertNotIn(deleted_log, log_ids)

        dates = [log["date"] for log in response_json["logs"]]
        self.assertEqual(sorted(dates), dates)

        logs = {log["log_id"]: log for log in response_json["logs"]}
        for log_id, expected in {
            two_comments: ["First", "Second"],
            one_comment: ["Third"],
            no_comments: [],
        }.items():
            comments = logs[log_id]["comments"]
            self.assertCountEqual(expected, [item["content"] for item in comments])
            self.assertEqual(
                {log_id} if expected else set(), {item["log_id"] for item in comments}
            )

        log = logs[two_comments]
        self.assertEqual("Two comments", log["name"])
        self.assertEqual("2020-02-29", log["date"])
        self.assertEqual("00:40:00", log["time"])
        self.assertEqual("00:08:00", log["pace"])

    def test_miles_and_pace_are_calculated(self) -> None:
        """
        Prove that a log with a distance and time is saved with its miles and pace, whatever the request says they are.
        """
        for fields, miles, pace in (
            ({"distance": 5, "metric": "miles", "time": "00:40:00"}, 5, "00:08:00"),
            # 5,000 meters are 3.10686 miles, and 1,500 seconds divided by that are 482 seconds.
            (
                {"distance": 5000, "metric": "meters", "time": "00:25:00"},
                3.10686,
                "00:08:02",
            ),
        ):
            with self.subTest(fields["metric"]):
                log_id = self.add_log(**fields, miles=1, pace="00:01:00")
                self.assert_saved(log_id, {"time": fields["time"], "pace": pace})
                log = self.send("GET", f"/v2/logs/{log_id}")["log"]
                self.assertAlmostEqual(miles, log["miles"], places=4)

    def test_log_without_distance_has_no_pace(self) -> None:
        """
        Prove that a log is saved without miles or a pace if it has no distance.  The website sends 0 when the distance
        is empty.
        """
        for name, fields in {
            "missing": {},
            "null": {"distance": None, "metric": "miles"},
            "zero": {"distance": 0, "metric": "miles"},
        }.items():
            with self.subTest(name):
                log_id = self.add_log(time="00:30:00", **fields)
                self.assert_saved(
                    log_id, {"time": "00:30:00", "miles": None, "pace": None}
                )

    def test_log_without_time_has_zero_pace(self) -> None:
        """
        Prove that a log is saved with its miles but with a zero pace if it has no time.  The website and app send
        '00:00:00' when the time is empty.
        """
        log_id = self.add_log(distance=5, metric="miles", time="00:00:00")
        self.assert_saved(log_id, {"distance": 5, "miles": 5, "pace": "00:00:00"})

    def test_log_without_distance_or_time(self) -> None:
        """
        Prove that a log with only the required fields is saved without a distance, time or pace.
        """
        log_id = self.add_log()
        self.assert_saved(
            log_id,
            {
                "distance": None,
                "metric": None,
                "miles": None,
                "time": None,
                "pace": None,
            },
        )

    def test_removing_distance_removes_pace(self) -> None:
        """
        Prove that a log loses its miles and pace when it's updated without a distance.
        """
        log_id = self.add_log(distance=5, metric="miles", time="00:40:00")
        self.assert_saved(log_id, {"miles": 5, "pace": "00:08:00"})

        body = {**self.BODY, "distance": 0, "metric": "miles", "time": "00:40:00"}
        self.assertTrue(self.send("PUT", f"/v2/logs/{log_id}", body)["updated"])
        self.assert_saved(log_id, {"time": "00:40:00", "miles": None, "pace": None})
