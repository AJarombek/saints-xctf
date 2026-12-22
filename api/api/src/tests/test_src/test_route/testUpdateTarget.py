"""
Test suite which proves that PUT requests only update the record in their URL, whatever the request body contains.
Author: Andrew Jarombek
Date: 12/22/2026
"""

import json
from datetime import datetime

from tests.TestSuite import TestSuite
from dao.commentDao import CommentDao
from dao.notificationDao import NotificationDao
from model.Comment import Comment
from model.Notification import Notification


class TestUpdateTarget(TestSuite):
    def _get(self, route: str, key: str) -> dict:
        """
        Get a record from the API.
        :param route: Route of the record.
        :param key: Field of the response which contains the record.
        :return: The record.
        """
        headers = {"Authorization": f"Bearer {self.jwt}"}
        return self.client.get(route, headers=headers).get_json().get(key)

    def _assert_other_unchanged(
        self, key: str, route: str, other_route: str, changes: dict
    ) -> None:
        """
        Update a record with a request body that identifies another record, then check both of them.
        :param key: Field of the responses which contains the record.
        :param route: Route of the record to update.
        :param other_route: Route of the record that the request body identifies.
        :param changes: Fields to change.
        """
        other = self._get(other_route, key)
        self.assertIsNotNone(other)

        response = self.client.put(
            route,
            data=json.dumps({**other, **changes}),
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        self.assertEqual(200, response.status_code)
        self.assertEqual(other, self._get(other_route, key))

        updated = self._get(route, key)
        for field, value in changes.items():
            self.assertEqual(value, updated.get(field))

    def test_log(self) -> None:
        """
        Prove that updating a log doesn't change the log in the request body.
        """
        changes = {"description": f"Edited {datetime.now()}"}
        self._assert_other_unchanged("log", "/v2/logs/1", "/v2/logs/2", changes)

    def test_group(self) -> None:
        """
        Prove that updating a group, by its id or its name, doesn't change the group in the request body.
        """
        for route in ("/v2/groups/1", "/v2/groups/saintsxctf/alumni"):
            with self.subTest(route):
                changes = {"description": f"Edited {datetime.now()}"}
                self._assert_other_unchanged("group", route, "/v2/groups/7", changes)

    def test_comment(self) -> None:
        """
        Prove that updating a comment doesn't change the comment in the request body.
        """
        ids = []
        for username in ("andy", "dotty"):
            comment = Comment(
                {
                    "username": username,
                    "first": "First",
                    "last": "Last",
                    "log_id": 1,
                    "time": datetime.now().replace(microsecond=0),
                    "content": "Original",
                    "deleted": False,
                }
            )
            self.assertTrue(CommentDao.add_comment(comment))
            ids.append(comment.comment_id)

        body = {"comment_id": ids[1], "content": "Edited", "time": str(datetime.now())}
        response = self.client.put(
            f"/v2/comments/{ids[0]}",
            data=json.dumps(body),
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        self.assertEqual(200, response.status_code)
        self.assertEqual("Edited", CommentDao.get_comment_by_id(ids[0]).content)
        self.assertEqual("Original", CommentDao.get_comment_by_id(ids[1]).content)

    def test_notification(self) -> None:
        """
        Prove that viewing a notification doesn't change the notification in the request body.
        """
        ids = []
        for username in ("andy", "dotty"):
            notification = Notification(
                {
                    "username": username,
                    "time": datetime.now(),
                    "viewed": "N",
                    "description": "Test",
                    "deleted": False,
                }
            )
            self.assertTrue(NotificationDao.add_notification(notification))
            ids.append(notification.notification_id)

        response = self.client.put(
            f"/v2/notifications/{ids[0]}",
            data=json.dumps({"notification_id": ids[1], "viewed": "Y"}),
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        self.assertEqual(200, response.status_code)
        viewed = [NotificationDao.get_notification_by_id(i).viewed for i in ids]
        self.assertEqual(["Y", "N"], viewed)
