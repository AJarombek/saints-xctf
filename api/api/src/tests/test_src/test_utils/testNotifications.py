"""
Test suite for the helper functions that notify users (api/src/utils/notifications.py), through the routes that use them.
Author: Andrew Jarombek
Date: 12/22/2026
"""

import json
from datetime import datetime
from typing import List

from tests.TestSuite import TestSuite
from dao.logDao import LogDao
from dao.notificationDao import NotificationDao
from model.Log import Log


class TestNotifications(TestSuite):
    def _send(self, verb: str, route: str, body: dict) -> dict:
        """
        Make an HTTP request as the user 'andy'.
        :param verb: HTTP verb of the request.
        :param route: Route to call.
        :param body: JSON body of the request.
        :return: The JSON body of the response.
        """
        response = self.client.open(
            route,
            method=verb,
            data=json.dumps(body),
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        self.assertEqual(200, response.status_code, msg=response.get_json())
        return response.get_json()

    @staticmethod
    def _log(**fields) -> dict:
        """
        Create the fields of an exercise log.
        :param fields: Fields which replace the defaults.
        :return: A dictionary with the log's fields.
        """
        return {
            "username": "andy",
            "first": "Andy",
            "last": "Jarombek",
            "name": "Test",
            "date": "2026-12-22",
            "type": "run",
            "time": "00:30:00",
            "feel": 6,
            **fields,
        }

    @staticmethod
    def _messages(username: str, log_id: int) -> List[str]:
        """
        Get the notifications of a user that link to an exercise log.
        :param username: Unique identifier of the user.
        :param log_id: Unique identifier of the log.
        :return: The descriptions of the notifications.
        """
        return [
            n.description
            for n in NotificationDao.get_notifications(username)
            if n.link == f"/log/view/{log_id}"
        ]

    def test_log_mentions(self) -> None:
        """
        Prove that each user mentioned in a log is notified once, and that editing it only notifies new mentions.
        """
        description = "With @dotty and @DOTTY, @andy and @nobody."
        log = self._send("POST", "/v2/logs/", self._log(description=description))["log"]
        log_id = log["log_id"]
        message = "Andy Jarombek mentioned you in an exercise log."
        self.assertEqual([message], self._messages("dotty", log_id))
        self.assertEqual([], self._messages("andy", log_id))

        edited = self._log(log_id=log_id, description=f"{description} Also @grandma.")
        self._send("PUT", f"/v2/logs/{log_id}", edited)
        self.assertEqual([message], self._messages("dotty", log_id))
        self.assertEqual([message], self._messages("grandma", log_id))

    def test_comment(self) -> None:
        """
        Prove that a comment notifies the owner of the log and the users who are mentioned, but not its author.
        """
        log = Log(
            self._log(
                username="dotty",
                time_created=datetime.now(),
                deleted=False,
            )
        )
        self.assertTrue(LogDao.add_log(log))
        log_id = log.log_id

        self._send(
            "POST",
            "/v2/comments/",
            {
                "username": "andy",
                "first": "Someone",
                "last": "Else",
                "log_id": log_id,
                "content": "Nice @dotty! @grandma @andy",
            },
        )
        self.assertEqual(
            ["Andy Jarombek commented on your exercise log."],
            self._messages("dotty", log_id),
        )
        self.assertEqual(
            ["Andy Jarombek mentioned you in a comment."],
            self._messages("grandma", log_id),
        )
        self.assertEqual([], self._messages("andy", log_id))
