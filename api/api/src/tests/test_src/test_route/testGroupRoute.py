"""
Test suite for the API routes for groups of users (api/src/route/groupRoute.py)
Author: Andrew Jarombek
Date: 11/10/2019
"""

import json
from datetime import date, datetime

import asyncio
from unittest.mock import patch
from flask import Response
from sqlalchemy import MetaData, Table, text

from tests.TestSuite import TestSuite
from tests.test_src.test_route.utils import (
    test_route_auth,
    AuthVariant,
    create_test_user,
    destroy_test_user,
    get_jwt_token,
    random_code,
)
from dao.groupMemberDao import GroupMemberDao
from dao.logDao import LogDao
from database import db
from model.Group import Group
from model.GroupMember import GroupMember
from model.Log import Log
from model.User import User


def group_7_week() -> dict:
    """
    Group 7's weekly statistics in the test database.  Its week starts on Sunday, and two of its logs are from
    yesterday, so on a Sunday they belong to last week.
    """
    if date.today().weekday() == 6:
        return {"miles_past_week": 5, "run_miles_past_week": 1, "feel_past_week": 9.0}
    return {"miles_past_week": 7, "run_miles_past_week": 2, "feel_past_week": 8.1429}


class TestGroupRoute(TestSuite):
    def test_group_get_route_redirect(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups' route. This route is redirected to
        '/v2/groups/' by default.
        """
        response: Response = self.client.get(
            "/v2/groups", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        headers = response.headers
        self.assertEqual(response.status_code, 302)
        self.assertIn("/v2/groups/", headers.get("Location"))

    def test_group_get_route_redirect_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/groups' route.
        """
        test_route_auth(self, self.client, "GET", "/v2/groups", AuthVariant.FORBIDDEN)

    def test_group_get_route_redirect_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/groups' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/groups", AuthVariant.UNAUTHORIZED
        )

    def test_group_get_all_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/' route.  This test proves that the endpoint returns
        a list of groups.
        """
        response: Response = self.client.get(
            "/v2/groups/", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/groups")
        self.assertGreater(len(response_json.get("groups")), 1)

    def test_group_get_all_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/groups/' route.
        """
        test_route_auth(self, self.client, "GET", "/v2/groups/", AuthVariant.FORBIDDEN)

    def test_group_get_all_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/groups/' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/groups/", AuthVariant.UNAUTHORIZED
        )

    def test_group_by_group_name_get_route_400(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/<team_name>/<group_name>' route.  This test proves that
        trying to retrieve a group with a name that doesn't exist results in a HTTP 400 error.
        """
        response: Response = self.client.get(
            "/v2/groups/saintsxctf/invalid_group_name",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response_json.get("self"), "/v2/groups/saintsxctf/invalid_group_name"
        )
        self.assertIsNone(response_json.get("group"))
        self.assertEqual(response_json.get("error"), "there is no group with this name")

    def test_group_by_group_name_get_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/<team_name>/<group_name>' route.  This test proves that
        retrieving a group with a valid name results in the group and a 200 status.
        """
        response: Response = self.client.get(
            "/v2/groups/saintsxctf/wmenstf",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/groups/saintsxctf/wmenstf")
        self.assertIsNotNone(response_json.get("group"))

    def test_group_by_group_name_get_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/groups/<team_name>/<group_name>' route.
        """
        test_route_auth(
            self,
            self.client,
            "GET",
            "/v2/groups/saintsxctf/wmenstf",
            AuthVariant.FORBIDDEN,
        )

    def test_group_by_group_name_get_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/groups/<team_name>/<group_name>' route.
        """
        test_route_auth(
            self,
            self.client,
            "GET",
            "/v2/groups/saintsxctf/wmenstf",
            AuthVariant.UNAUTHORIZED,
        )

    def test_group_by_group_name_put_route_400_no_existing(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/groups/<team_name>/<group_name>' route.  This test proves that
        trying to update a group that doesn't exist results in a 400 error.
        """
        response: Response = self.client.put(
            "/v2/groups/saintsxctf/invalid_group_name",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response_json.get("self"), "/v2/groups/saintsxctf/invalid_group_name"
        )
        self.assertFalse(response_json.get("updated"))
        self.assertIsNone(response_json.get("group"))
        self.assertEqual(
            response_json.get("error"), "there is no existing group with this name"
        )

    def test_group_by_group_name_put_route_400_not_an_admin(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/groups/<team_name>/<group_name>' route.  This test proves that
        if the user trying to update a group is not an admin of that group group, a 400 error is returned.
        """
        response: Response = self.client.get(
            "/v2/groups/saintsxctf/wmenstf",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertIsNotNone(response_json.get("group"))

        request_body = json.dumps(response_json.get("group"))

        response: Response = self.client.put(
            "/v2/groups/saintsxctf/wmenstf",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/groups/saintsxctf/wmenstf")
        self.assertFalse(response_json.get("updated"))
        self.assertIsNone(response_json.get("group"))
        self.assertEqual(
            response_json.get("error"),
            "User andy is not authorized to update a group with name wmenstf in team saintsxctf.",
        )

    def test_group_by_group_name_put_route_400_no_update(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/groups/<team_name>/<group_name>' route.  This test proves that
        if the updated group is the same as the original group, a 400 error is returned.
        """
        response: Response = self.client.get(
            "/v2/groups/saintsxctf/alumni",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertIsNotNone(response_json.get("group"))

        request_body = json.dumps(response_json.get("group"))

        response: Response = self.client.put(
            "/v2/groups/saintsxctf/alumni",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/groups/saintsxctf/alumni")
        self.assertFalse(response_json.get("updated"))
        self.assertIsNone(response_json.get("group"))
        self.assertEqual(
            response_json.get("error"),
            "the group submitted is equal to the existing group with the same name",
        )

    def test_group_by_group_name_put_route_200(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/groups/<team_name>/<group_name>' route.  This test proves that
        if a valid group JSON is passed to this endpoint, the existing group will be updated and a valid 200 response
        code will be returned.
        """
        request_body = json.dumps(
            {
                "group_name": "alumni",
                "group_title": "Alumni",
                "grouppic": "picture_bytes",
                "grouppic_name": "picture.png",
                "week_start": "sunday",
                "description": f"Updated: {datetime.now()}",
                "deleted": False,
            }
        )

        response: Response = self.client.put(
            "/v2/groups/saintsxctf/alumni",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/groups/saintsxctf/alumni")
        self.assertTrue(response_json.get("updated"))
        self.assertIsNotNone(response_json.get("group"))

    def test_group_by_group_name_put_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP PUT request on the '/v2/groups/<team_name>/<group_name>' route.
        """
        test_route_auth(
            self,
            self.client,
            "PUT",
            "/v2/groups/saintsxctf/alumni",
            AuthVariant.FORBIDDEN,
        )

    def test_group_by_group_name_put_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP PUT request on the '/v2/groups/<team_name>/<group_name>' route.
        """
        test_route_auth(
            self,
            self.client,
            "PUT",
            "/v2/groups/saintsxctf/alumni",
            AuthVariant.UNAUTHORIZED,
        )

    def test_group_by_id_get_route_400(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/<group_id>' route.  This test proves that
        trying to retrieve a group with an id that doesn't exist results in a HTTP 400 error.
        """
        response: Response = self.client.get(
            "/v2/groups/0", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/groups/0")
        self.assertIsNone(response_json.get("group"))
        self.assertEqual(response_json.get("error"), "there is no group with this id")

    def test_group_by_id_get_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/<group_id>' route.  This test proves that
        retrieving a group with a valid id results in the group and a 200 status.
        """
        response: Response = self.client.get(
            "/v2/groups/1", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/groups/1")
        self.assertIsNotNone(response_json.get("group"))

    def test_group_by_id_get_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/groups/<group_id>' route.
        """
        test_route_auth(self, self.client, "GET", "/v2/groups/1", AuthVariant.FORBIDDEN)

    def test_group_by_id_get_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/groups/<group_id>' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/groups/1", AuthVariant.UNAUTHORIZED
        )

    def test_group_by_id_put_route_400_no_existing(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/groups/<group_id>' route.  This test proves that
        trying to update a group that doesn't exist results in a 400 error.
        """
        response: Response = self.client.put(
            "/v2/groups/0", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/groups/0")
        self.assertFalse(response_json.get("updated"))
        self.assertIsNone(response_json.get("group"))
        self.assertEqual(
            response_json.get("error"),
            "User andy is not authorized to update a group with id 0.",
        )

    def test_group_by_id_put_route_400_not_an_admin(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/groups/<group_id>' route.  This test proves that
        a user trying to update a group they are not an administrator of results in a 400 error.
        """
        response: Response = self.client.get(
            "/v2/groups/saintsxctf/wmenstf",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertIsNotNone(response_json.get("group"))
        group_id = response_json.get("group").get("id")

        response: Response = self.client.put(
            f"/v2/groups/{group_id}", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), f"/v2/groups/{group_id}")
        self.assertFalse(response_json.get("updated"))
        self.assertIsNone(response_json.get("group"))
        self.assertEqual(
            response_json.get("error"),
            f"User andy is not authorized to update a group with id {group_id}.",
        )

    def test_group_by_id_put_route_400_no_update(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/groups/<group_id>' route.  This test proves that if the updated
        group is the same as the original group, a 400 error is returned.
        """
        response: Response = self.client.get(
            "/v2/groups/saintsxctf/alumni",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertIsNotNone(response_json.get("group"))
        group_id = response_json.get("group").get("id")

        request_body = json.dumps(response_json.get("group"))

        response: Response = self.client.put(
            f"/v2/groups/{group_id}",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), f"/v2/groups/{group_id}")
        self.assertFalse(response_json.get("updated"))
        self.assertIsNone(response_json.get("group"))
        self.assertEqual(
            response_json.get("error"),
            "The group submitted is equal to the existing group with the same id.",
        )

    def test_group_by_id_put_route_200(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/groups/<group_id>' route.  This test proves that if the updated
        group object is valid and the user is an admin of the group, the group is updated and a 200 status code is
        returned.
        """
        response: Response = self.client.get(
            "/v2/groups/saintsxctf/alumni",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertIsNotNone(response_json.get("group"))
        group_id = response_json.get("group").get("id")

        group_dict: dict = response_json.get("group")
        group_dict["description"] = f"Updated: {datetime.now()}"
        request_body = json.dumps(group_dict)

        response: Response = self.client.put(
            f"/v2/groups/{group_id}",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), f"/v2/groups/{group_id}")
        self.assertTrue(response_json.get("updated"))
        self.assertIsNotNone(response_json.get("group"))

    def test_group_by_id_put_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP PUT request on the '/v2/groups/<group_id>' route.
        """
        test_route_auth(self, self.client, "PUT", "/v2/groups/1", AuthVariant.FORBIDDEN)

    def test_group_by_id_put_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP PUT request on the '/v2/groups/<group_id>' route.
        """
        test_route_auth(
            self, self.client, "PUT", "/v2/groups/1", AuthVariant.UNAUTHORIZED
        )

    def test_team_by_group_id_get_route_400(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/team/<group_id>' route.  This test proves that
        trying to retrieve a team via a group id that doesn't exist results in a HTTP 400 error.
        """
        response: Response = self.client.get(
            "/v2/groups/team/0", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/groups/team/0")
        self.assertIsNone(response_json.get("team"))
        self.assertEqual(
            response_json.get("error"), "No team exists that has a group with this id."
        )

    def test_team_by_group_id_get_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/team/<group_id>' route.  This test proves that
        retrieving a team via a valid group id results in the team and a 200 status.
        """
        response: Response = self.client.get(
            "/v2/groups/team/1", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/groups/team/1")
        self.assertIsNotNone(response_json.get("team"))

    def test_team_by_group_id_get_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/groups/team/<group_id>' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/groups/team/1", AuthVariant.FORBIDDEN
        )

    def test_team_by_group_id_get_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/groups/team/<group_id>' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/groups/team/1", AuthVariant.UNAUTHORIZED
        )

    def test_group_members_by_group_name_get_route_400(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/members/<team_name>/<group_name>' route.  This test
        proves that trying to retrieve group members from a group with a group name that doesn't exist results in a HTTP
        400 error.
        """
        response: Response = self.client.get(
            "/v2/groups/members/saintsxctf/invalid_group_name",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response_json.get("self"),
            "/v2/groups/members/saintsxctf/invalid_group_name",
        )
        self.assertEqual(
            response_json.get("group"), "/v2/groups/saintsxctf/invalid_group_name"
        )
        self.assertIsNone(response_json.get("group_members"))
        self.assertEqual(
            response_json.get("error"),
            "the group does not exist or there are no members in the group",
        )

    def test_group_members_by_group_name_get_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/members/<team_name>/<group_name>' route.  This test
        proves that retrieving group members from a group with a valid group name results in the members and a 200
        status.
        """
        response: Response = self.client.get(
            "/v2/groups/members/saintsxctf/wmenstf",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response_json.get("self"), "/v2/groups/members/saintsxctf/wmenstf"
        )
        self.assertEqual(response_json.get("group"), "/v2/groups/saintsxctf/wmenstf")
        self.assertIsNotNone(response_json.get("group_members"))
        self.assertGreaterEqual(len(response_json.get("group_members")), 1)
        self.assertIn("username", response_json.get("group_members")[0])
        self.assertIn("first", response_json.get("group_members")[0])
        self.assertIn("last", response_json.get("group_members")[0])
        self.assertIn("member_since", response_json.get("group_members")[0])
        self.assertIn("user", response_json.get("group_members")[0])
        self.assertNotIn("deleted", response_json.get("group_members")[0])
        self.assertIsNotNone(response_json.get("group_members")[0]["username"])

    def test_group_members_by_group_name_get_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/groups/members/<team_name>/<group_name>' route.
        """
        test_route_auth(
            self,
            self.client,
            "GET",
            "/v2/groups/members/saintsxctf/wmenstf",
            AuthVariant.FORBIDDEN,
        )

    def test_group_members_by_group_name_get_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/groups/members/<team_name>/<group_name>' route.
        """
        test_route_auth(
            self,
            self.client,
            "GET",
            "/v2/groups/members/saintsxctf/wmenstf",
            AuthVariant.UNAUTHORIZED,
        )

    def test_group_members_by_group_id_and_username_put_route_400_not_an_admin(
        self,
    ) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/groups/members/<group_id>/<username>' route.  This test proves that
        the request results in an HTTP 400 error response if the user making the request is not an admin of the
        specified group.
        """
        response: Response = self.client.get(
            "/v2/groups/saintsxctf/menstf",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertIsNotNone(response_json.get("group"))
        group_id = response_json.get("group").get("id")

        request_body = json.dumps({"status": "accepted", "user": "user"})
        response: Response = self.client.put(
            f"/v2/groups/members/{group_id}/andy",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response_json.get("self"), f"/v2/groups/members/{group_id}/andy"
        )
        self.assertFalse(response_json.get("updated"))
        self.assertIsNone(response_json.get("group_member"))
        self.assertEqual(
            response_json.get("error"),
            f"User andy is not authorized to update the group membership for user andy in group with id {group_id}.",
        )

    def test_group_members_by_group_id_and_username_put_route_200(self) -> None:
        """
        Test performing an HTTP PUT request on the '/v2/groups/members/<group_id>/<username>' route.  This test proves
        that the request results in an HTTP 200 response.
        """
        response: Response = self.client.get(
            "/v2/groups/saintsxctf/alumni",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertIsNotNone(response_json.get("group"))
        group_id = response_json.get("group").get("id")

        # You know I'm always here for you no matter what.  Will always give you my best if you ask for it.
        request_body = json.dumps({"status": "accepted", "user": "admin"})
        response: Response = self.client.put(
            f"/v2/groups/members/{group_id}/andy",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response_json.get("self"), f"/v2/groups/members/{group_id}/andy"
        )
        self.assertTrue(response_json.get("updated"))
        self.assertIsNotNone(response_json.get("group_member"))

        group_member: dict = response_json.get("group_member")

        self.assertEqual(1, group_member.get("group_id"))
        self.assertEqual("alumni", group_member.get("group_name"))
        self.assertEqual("accepted", group_member.get("status"))
        self.assertEqual("admin", group_member.get("user"))
        self.assertEqual("andy", group_member.get("username"))

    def test_group_members_by_group_id_and_username_put_route_400_invalid(self) -> None:
        """
        Prove that an admin can only set known values, and only for users who are members of the group.
        """
        cases = {
            "status": ("dotty", {"status": "invited", "user": "user"}),
            "user": ("dotty", {"status": "accepted", "user": "owner"}),
            "missing": ("dotty", {"status": "accepted"}),
            "not a member": ("grandma", {"status": "accepted", "user": "user"}),
        }

        for name, (username, body) in cases.items():
            with self.subTest(name):
                response: Response = self.client.put(
                    f"/v2/groups/members/3/{username}",
                    data=json.dumps(body),
                    content_type="application/json",
                    headers={"Authorization": f"Bearer {self.jwt}"},
                )
                self.assertEqual(400, response.status_code)
                self.assertFalse(response.get_json().get("updated"))

    def test_group_members_by_group_id_and_username_put_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP PUT request on the '/v2/groups/members/<group_id>/<username>' route.
        """
        test_route_auth(
            self, self.client, "PUT", "/v2/groups/members/1/andy", AuthVariant.FORBIDDEN
        )

    def test_group_members_by_group_id_and_username_put_route_unauthorized(
        self,
    ) -> None:
        """
        Test performing an unauthorized HTTP PUT request on the '/v2/groups/members/<group_id>/<username>' route.
        """
        test_route_auth(
            self,
            self.client,
            "PUT",
            "/v2/groups/members/1/andy",
            AuthVariant.UNAUTHORIZED,
        )

    def test_group_members_by_group_id_and_username_delete_route_400_not_an_admin(
        self,
    ) -> None:
        """
        Test performing an HTTP DELETE request on the '/v2/groups/<group_id>/<username>' route.  This test proves
        that the request results in an HTTP 400 response if the user making the request is not an admin of the group.
        """
        response: Response = self.client.get(
            "/v2/groups/saintsxctf/wmenstf",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertIsNotNone(response_json.get("group"))
        group_id = response_json.get("group").get("id")

        response: Response = self.client.delete(
            f"/v2/groups/members/{group_id}/andy",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response_json.get("self"), f"/v2/groups/members/{group_id}/andy"
        )
        self.assertFalse(response_json.get("deleted"))
        self.assertEqual(
            response_json.get("error"),
            f"User andy is not authorized to delete the group membership for user andy in group with id {group_id}.",
        )

    def test_group_members_by_group_id_and_username_delete_route_204(self) -> None:
        """
        Test performing an HTTP DELETE request on the '/v2/groups/members/<group_id>/<username>' route.  This test
        proves that the request results in an HTTP 204 response.
        """
        temporary_username: str = create_test_user(self)

        asyncio.run(
            get_jwt_token(
                test_suite=self,
                auth_url=self.auth_url,
                client_id=temporary_username,
                client_secret="password",
            )
        )

        request_body = json.dumps(
            {
                "teams_joined": ["saintsxctf"],
                "teams_left": [],
                "groups_joined": [{"team_name": "saintsxctf", "group_name": "alumni"}],
                "groups_left": [],
            }
        )

        response: Response = self.client.put(
            f"/v2/users/memberships/{temporary_username}",
            data=request_body,
            content_type="application/json",
            headers={"Authorization": f"Bearer {self.jwts.get(temporary_username)}"},
        )
        response_json: dict = response.get_json()

        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            response_json.get("self"), f"/v2/users/memberships/{temporary_username}"
        )
        self.assertTrue(response_json.get("updated"))

        response: Response = self.client.get(
            "/v2/groups/saintsxctf/alumni",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertIsNotNone(response_json.get("group"))
        group_id = response_json.get("group").get("id")

        response: Response = self.client.delete(
            f"/v2/groups/members/{group_id}/{temporary_username}",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        self.assertEqual(response.status_code, 204)

        destroy_test_user(self, temporary_username)

    def test_group_members_by_group_id_and_username_delete_route_forbidden(
        self,
    ) -> None:
        """
        Test performing a forbidden HTTP DELETE request on the '/v2/groups/members/<group_id>/<username>' route.
        """
        test_route_auth(
            self,
            self.client,
            "DELETE",
            "/v2/groups/members/1/andy",
            AuthVariant.FORBIDDEN,
        )

    def test_group_members_by_group_id_and_username_delete_route_unauthorized(
        self,
    ) -> None:
        """
        Test performing an unauthorized HTTP DELETE request on the '/v2/groups/members/<group_id>/<username>' route.
        """
        test_route_auth(
            self,
            self.client,
            "DELETE",
            "/v2/groups/members/1/andy",
            AuthVariant.UNAUTHORIZED,
        )

    def test_group_members_by_id_get_route_400(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/members/<group_id>' route.  This test
        proves that trying to retrieve group members from a group with an id that doesn't exist results in a HTTP
        400 error.
        """
        response: Response = self.client.get(
            "/v2/groups/members/0", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/groups/members/0")
        self.assertEqual(response_json.get("group"), "/v2/groups/0")
        self.assertIsNone(response_json.get("group_members"))
        self.assertEqual(
            response_json.get("error"),
            "a group does not exist with this id or the group has no members",
        )

    def test_group_members_by_id_get_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/members/<group_id>' route.  This test
        proves that retrieving group members from a group with a valid id results in the members and a 200 status.
        """
        response: Response = self.client.get(
            "/v2/groups/members/1", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/groups/members/1")
        self.assertEqual(response_json.get("group"), "/v2/groups/1")
        self.assertIsNotNone(response_json.get("group_members"))
        self.assertGreaterEqual(len(response_json.get("group_members")), 1)
        self.assertIn("username", response_json.get("group_members")[0])
        self.assertIn("first", response_json.get("group_members")[0])
        self.assertIn("last", response_json.get("group_members")[0])
        self.assertIn("member_since", response_json.get("group_members")[0])
        self.assertIn("user", response_json.get("group_members")[0])
        self.assertNotIn("deleted", response_json.get("group_members")[0])
        self.assertIsNotNone(response_json.get("group_members")[0]["username"])

    def test_group_members_by_id_get_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/groups/members/<group_id>' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/groups/members/1", AuthVariant.FORBIDDEN
        )

    def test_group_members_by_id_get_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/groups/members/<group_id>' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/groups/members/1", AuthVariant.UNAUTHORIZED
        )

    def test_group_statistics_by_id_get_route_400(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/statistics/<group_id>' route.  This test
        proves that trying to retrieve group statistics from a group with an id that doesn't exist results in an HTTP
        400 error.
        """
        response: Response = self.client.get(
            "/v2/groups/statistics/0", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/groups/statistics/0")
        self.assertIsNone(response_json.get("stats"))
        self.assertEqual(response_json.get("error"), "there is no group with this id")

    def test_group_statistics_by_id_get_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/statistics/<group_id>' route.  This test
        proves that retrieving group statistics from a group with a valid id results in the stats and a 200 status.
        """
        response: Response = self.client.get(
            "/v2/groups/statistics/1", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/groups/statistics/1")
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

    def test_group_statistics_by_id_get_route_200_expected_values(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/statistics/<group_id>' route.  This test
        proves that retrieving group statistics from a group with a valid id returns the expected data.
        """
        response: Response = self.client.get(
            "/v2/groups/statistics/7", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/groups/statistics/7")
        self.assertIsNotNone(response_json.get("stats"))

        statistics = response_json.get("stats")
        week = group_7_week()
        self.assertEqual(25, statistics.get("miles_all_time"))
        self.assertEqual(week["miles_past_week"], statistics.get("miles_past_week"))

        self.assertEqual(3, statistics.get("run_miles_all_time"))
        self.assertEqual(
            week["run_miles_past_week"], statistics.get("run_miles_past_week")
        )

        self.assertEqual(8.7931, statistics.get("feel_all_time"))
        self.assertEqual(week["feel_past_week"], statistics.get("feel_past_week"))

    def test_group_statistics_by_id_get_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/groups/statistics/<group_id>' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/groups/statistics/1", AuthVariant.FORBIDDEN
        )

    def test_group_statistics_by_id_get_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/groups/statistics/<group_id>' route.
        """
        test_route_auth(
            self,
            self.client,
            "GET",
            "/v2/groups/statistics/1",
            AuthVariant.UNAUTHORIZED,
        )

    def test_group_leaderboard_get_route_400(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/leaderboard/<group_id>' route.  This test
        proves that trying to retrieve leaderboard information from a group with an id that doesn't exist results in an
        HTTP 400 error.
        """
        response: Response = self.client.get(
            "/v2/groups/leaderboard/0", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/groups/leaderboard/0")
        self.assertIsNone(response_json.get("leaderboard"))
        self.assertEqual(response_json.get("error"), "there is no group with this id")

    def test_group_leaderboard_get_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/leaderboard/<group_id>' route.  This test
        proves that trying to retrieve leaderboard information from a valid group results in leaderboard items and an
        HTTP 200 response code.
        """
        response: Response = self.client.get(
            "/v2/groups/leaderboard/1", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/groups/leaderboard/1")
        self.assertIsNotNone(response_json.get("leaderboard"))

        leaderboard_items = response_json.get("leaderboard")
        self.assertGreater(len(leaderboard_items), 0)

        leaderboard_item = leaderboard_items[0]
        self.assertIn("username", leaderboard_item)
        self.assertTrue(isinstance(leaderboard_item.get("username"), str))
        self.assertIn("first", leaderboard_item)
        self.assertTrue(isinstance(leaderboard_item.get("first"), str))
        self.assertIn("last", leaderboard_item)
        self.assertTrue(isinstance(leaderboard_item.get("last"), str))
        self.assertIn("miles", leaderboard_item)
        self.assertTrue(isinstance(leaderboard_item.get("miles"), float))
        self.assertIn("miles_run", leaderboard_item)
        self.assertTrue(isinstance(leaderboard_item.get("miles_run"), float))
        self.assertIn("miles_biked", leaderboard_item)
        self.assertTrue(isinstance(leaderboard_item.get("miles_biked"), float))
        self.assertIn("miles_swam", leaderboard_item)
        self.assertTrue(isinstance(leaderboard_item.get("miles_swam"), float))
        self.assertIn("miles_other", leaderboard_item)
        self.assertTrue(isinstance(leaderboard_item.get("miles_other"), float))

    def test_group_leaderboard_get_route_expected_values(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/leaderboard' route.  This test
        proves that leaderboard information from a valid group has proper values.
        """
        response: Response = self.client.get(
            "/v2/groups/leaderboard/7",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)

        leaderboard_items = response_json.get("leaderboard")
        self.assertGreater(len(leaderboard_items), 0)

        leaderboard_item = leaderboard_items[0]
        self.assertEqual("dotty", leaderboard_item.get("username"))
        self.assertEqual("Dotty", leaderboard_item.get("first"))
        self.assertEqual("J", leaderboard_item.get("last"))
        self.assertEqual(23, leaderboard_item.get("miles"))
        self.assertEqual(2, leaderboard_item.get("miles_run"))
        self.assertEqual(2, leaderboard_item.get("miles_biked"))
        self.assertEqual(2, leaderboard_item.get("miles_swam"))
        self.assertEqual(17, leaderboard_item.get("miles_other"))

    def test_group_leaderboard_get_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/groups/leaderboard/<group_id>' route.
        """
        test_route_auth(
            self, self.client, "GET", "/v2/groups/leaderboard/1", AuthVariant.FORBIDDEN
        )

    def test_group_leaderboard_get_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/groups/leaderboard/<group_id>' route.
        """
        test_route_auth(
            self,
            self.client,
            "GET",
            "/v2/groups/leaderboard/1",
            AuthVariant.UNAUTHORIZED,
        )

    def test_group_leaderboard_with_interval_get_route_400(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/leaderboard/<group_id>/<interval>' route.  This test
        proves that trying to retrieve leaderboard information from a group with an id that doesn't exist results in an
        HTTP 400 error.
        """
        response: Response = self.client.get(
            "/v2/groups/leaderboard/0/week",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response_json.get("self"), "/v2/groups/leaderboard/0/week")
        self.assertIsNone(response_json.get("leaderboard"))
        self.assertEqual(response_json.get("error"), "there is no group with this id")

    def test_group_leaderboard_with_interval_get_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/leaderboard/<group_id>' route.  This test
        proves that trying to retrieve leaderboard information during an interval from a valid group results in
        leaderboard items and an HTTP 200 response code.
        """
        response: Response = self.client.get(
            "/v2/groups/leaderboard/1/year",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/groups/leaderboard/1/year")
        self.assertIsNotNone(response_json.get("leaderboard"))

        leaderboard_items = response_json.get("leaderboard")

        if len(leaderboard_items) > 0:
            leaderboard_item = leaderboard_items[0]
            self.assertIn("username", leaderboard_item)
            self.assertTrue(isinstance(leaderboard_item.get("username"), str))
            self.assertIn("first", leaderboard_item)
            self.assertTrue(isinstance(leaderboard_item.get("first"), str))
            self.assertIn("last", leaderboard_item)
            self.assertTrue(isinstance(leaderboard_item.get("last"), str))
            self.assertIn("miles", leaderboard_item)
            self.assertTrue(isinstance(leaderboard_item.get("miles"), float))
            self.assertIn("miles_run", leaderboard_item)
            self.assertTrue(isinstance(leaderboard_item.get("miles_run"), float))
            self.assertIn("miles_biked", leaderboard_item)
            self.assertTrue(isinstance(leaderboard_item.get("miles_biked"), float))
            self.assertIn("miles_swam", leaderboard_item)
            self.assertTrue(isinstance(leaderboard_item.get("miles_swam"), float))
            self.assertIn("miles_other", leaderboard_item)
            self.assertTrue(isinstance(leaderboard_item.get("miles_other"), float))
        else:
            self.assertEqual(
                "No leaderboard data was found within this group and time interval.",
                response_json.get("warning"),
            )

    def test_group_leaderboard_with_interval_get_route_expected_values(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/leaderboard/<group_id>/<interval>' route.  This test
        proves that leaderboard information in an interval from a valid group has proper values.
        """
        response: Response = self.client.get(
            "/v2/groups/leaderboard/7/week",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)

        leaderboard_items = response_json.get("leaderboard")
        self.assertGreater(len(leaderboard_items), 0)

        leaderboard_item = leaderboard_items[0]
        self.assertEqual("dotty", leaderboard_item.get("username"))
        self.assertEqual("Dotty", leaderboard_item.get("first"))
        self.assertEqual("J", leaderboard_item.get("last"))
        self.assertEqual(5, leaderboard_item.get("miles"))
        self.assertEqual(1, leaderboard_item.get("miles_run"))
        self.assertEqual(1, leaderboard_item.get("miles_biked"))
        self.assertEqual(1, leaderboard_item.get("miles_swam"))
        self.assertEqual(2, leaderboard_item.get("miles_other"))

    def test_group_leaderboard_with_interval_get_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/groups/leaderboard/<group_id>/<interval>' route.
        """
        test_route_auth(
            self,
            self.client,
            "GET",
            "/v2/groups/leaderboard/1/month",
            AuthVariant.FORBIDDEN,
        )

    def test_group_leaderboard_with_interval_get_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/groups/leaderboard/<group_id>/<interval>' route.
        """
        test_route_auth(
            self,
            self.client,
            "GET",
            "/v2/groups/leaderboard/1/month",
            AuthVariant.UNAUTHORIZED,
        )

    def test_group_snapshot_by_group_name_get_route_400(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/snapshot/<team_name>/<group_name>' route.  This test
        proves that trying to retrieve a snapshot about a group with a group name that doesn't exist results in a HTTP
        400 error.
        """
        response: Response = self.client.get(
            "/v2/groups/snapshot/saintsxctf/invalid_group_name",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response_json.get("self"),
            "/v2/groups/snapshot/saintsxctf/invalid_group_name",
        )
        self.assertEqual(
            response_json.get("group"), "/v2/groups/saintsxctf/invalid_group_name"
        )
        self.assertIsNone(response_json.get("group_snapshot"))
        self.assertEqual(response_json.get("error"), "the group does not exist")

    def test_group_snapshot_by_group_name_get_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/snapshot/<team_name>/<group_name>' route.  This test
        proves that retrieving a snapshot about a group with a valid group name results in the group and a 200 status.
        """
        response: Response = self.client.get(
            "/v2/groups/snapshot/saintsxctf/wmenstf",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response_json.get("self"), "/v2/groups/snapshot/saintsxctf/wmenstf"
        )
        self.assertEqual(response_json.get("group"), "/v2/groups/saintsxctf/wmenstf")
        self.assertIsNotNone(response_json.get("group_snapshot"))
        self.assertIn("members", response_json.get("group_snapshot"))
        self.assertIn("statistics", response_json.get("group_snapshot"))
        self.assertGreater(
            response_json.get("group_snapshot")["statistics"]["miles_all_time"], 0
        )
        self.assertGreater(
            response_json.get("group_snapshot")["statistics"]["run_miles_all_time"], 0
        )
        self.assertGreater(
            response_json.get("group_snapshot")["statistics"]["feel_all_time"], 0
        )

    def test_group_snapshot_by_group_name_get_route_200_expected_values(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/snapshot/<team_name>/<group_name>' route.  This test
        proves that retrieving a snapshot about a group with a valid group name results in the group with expected
        statistics values.
        """
        response: Response = self.client.get(
            "/v2/groups/snapshot/saintsxctf/wmensxc",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)

        statistics: dict = response_json.get("group_snapshot")["statistics"]
        self.assertEqual(25, statistics["miles_all_time"])
        self.assertEqual(3, statistics["run_miles_all_time"])
        self.assertEqual(8.7931, statistics["feel_all_time"])

        week = group_7_week()
        self.assertEqual(week["miles_past_week"], statistics["miles_past_week"])
        self.assertEqual(week["run_miles_past_week"], statistics["run_miles_past_week"])
        self.assertEqual(week["feel_past_week"], statistics["feel_past_week"])

    def test_group_snapshot_by_group_name_get_route_forbidden(self) -> None:
        """
        Test performing a forbidden HTTP GET request on the '/v2/groups/snapshot/<team_name>/<group_name>' route.
        """
        test_route_auth(
            self,
            self.client,
            "GET",
            "/v2/groups/snapshot/saintsxctf/wmenstf",
            AuthVariant.FORBIDDEN,
        )

    def test_group_snapshot_by_group_name_get_route_unauthorized(self) -> None:
        """
        Test performing an unauthorized HTTP GET request on the '/v2/groups/snapshot/<team_name>/<group_name>' route.
        """
        test_route_auth(
            self,
            self.client,
            "GET",
            "/v2/groups/snapshot/saintsxctf/wmenstf",
            AuthVariant.UNAUTHORIZED,
        )

    def test_group_get_links_route_200(self) -> None:
        """
        Test performing an HTTP GET request on the '/v2/groups/links' route.  This test proves that calling
        this endpoint returns a list of other group endpoints.
        """
        response: Response = self.client.get("/v2/groups/links")
        response_json: dict = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response_json.get("self"), "/v2/groups/links")
        self.assertEqual(len(response_json.get("endpoints")), 14)


class TestGroupAdminRoutes(TestSuite):
    """
    Prove that only an accepted admin of a group can manage it.  The user 'andy' is an admin of other groups, such as
    group 1.  These tests change their membership in group 7, where the user 'dotty' is an accepted member.
    """

    GROUP = {"description": "Changed by a test", "week_start": "monday"}
    ADMIN = {"status": "accepted", "user": "admin"}

    # Every request that only an accepted admin of group 7 can make, and the status code when it succeeds.
    ADMIN_REQUESTS = (
        ("PUT", "/v2/groups/saintsxctf/wmensxc", GROUP, 200),
        ("PUT", "/v2/groups/7", {**GROUP, "week_start": "sunday"}, 200),
        ("PUT", "/v2/groups/members/7/andy", ADMIN, 200),
        ("PUT", "/v2/groups/members/7/dotty", ADMIN, 200),
        ("DELETE", "/v2/groups/members/7/dotty", None, 204),
    )

    def setUp(self) -> None:
        """
        Save the rows that these requests can change, so that they are restored after each test.
        """
        super().setUp()
        # The tables are read from the database, since the TeamMember model has a column that isn't in its table.
        metadata = MetaData()
        self.tables = {
            name: Table(name, metadata, autoload_with=db.engine, resolve_fks=False)
            for name in ("groups", "groupmembers", "teammembers")
        }
        self.original_rows = self.get_rows()

    def tearDown(self) -> None:
        """
        Restore the groups and memberships, even if the test failed.
        """
        # pylint: disable=no-member
        db.session.rollback()

        groups = self.tables["groups"]
        for row in self.original_rows["groups"]:
            db.session.execute(
                groups.update().where(groups.c.id == row["id"]).values(row)
            )

        for name in ("groupmembers", "teammembers"):
            db.session.execute(self.tables[name].delete())
            db.session.execute(self.tables[name].insert(), self.original_rows[name])

        db.session.commit()
        super().tearDown()

    def get_rows(self) -> dict:
        """
        Get every group and membership that is committed to the database.
        :return: A dictionary of table names and their rows.
        """
        # End the current transaction, which wouldn't see the changes that others committed.
        # pylint: disable=no-member
        db.session.rollback()
        return {
            name: [dict(row) for row in db.session.execute(table.select()).mappings()]
            for name, table in self.tables.items()
        }

    def add_membership(self, status: str, user: str) -> None:
        """
        Make 'andy' a member of group 7.
        :param status: Whether the membership is accepted or pending.
        :param user: Whether the member is an admin or a regular user.
        """
        # pylint: disable=no-member
        db.session.add(
            GroupMember(
                {
                    "group_id": 7,
                    "group_name": "wmensxc",
                    "username": "andy",
                    "status": status,
                    "user": user,
                    "deleted": False,
                }
            )
        )
        db.session.commit()

    def send(self, verb: str, url: str, body: dict | None) -> Response:
        """
        Make a request as the user 'andy'.
        :param verb: The HTTP verb of the request.
        :param url: The path of the request.
        :param body: The JSON body of the request, if it has one.
        :return: The response of the API.
        """
        return self.client.open(
            url,
            method=verb,
            json=body,
            headers={"Authorization": f"Bearer {self.jwt}"},
        )

    def assert_refused(self, verb: str, url: str, body: dict | None) -> None:
        """
        Prove that a request from 'andy' is refused, and that it doesn't change any group or membership.
        :param verb: The HTTP verb of the request.
        :param url: The path of the request.
        :param body: The JSON body of the request, if it has one.
        """
        rows = self.get_rows()
        response = self.send(verb, url, body)
        self.assertEqual(400, response.status_code)
        self.assertIn("User andy is not authorized", response.get_json().get("error"))
        self.assertEqual(rows, self.get_rows())

    def test_accepted_admin_can_manage_group(self) -> None:
        """
        Prove that an accepted admin can make every request that the other tests expect to be refused.
        """
        self.add_membership("accepted", "admin")

        for verb, url, body, status_code in self.ADMIN_REQUESTS:
            with self.subTest(f"{verb} {url}"):
                rows = self.get_rows()
                response = self.send(verb, url, body)
                self.assertEqual(status_code, response.status_code)
                self.assertNotEqual(rows, self.get_rows())

    def test_pending_admin_cannot_manage_group(self) -> None:
        """
        Prove that an admin who isn't accepted yet can't change the group or its members, or accept themselves.
        """
        self.add_membership("pending", "admin")

        for verb, url, body, _ in self.ADMIN_REQUESTS:
            with self.subTest(f"{verb} {url}"):
                self.assert_refused(verb, url, body)

    def test_admin_of_another_group_cannot_manage_group(self) -> None:
        """
        Prove that an accepted admin of one group can't change another group or its members.
        """
        self.assertTrue(GroupMemberDao.is_admin(1, "andy"))
        self.assertIsNone(GroupMemberDao.get_group_member(7, "andy"))

        for verb, url, body, _ in self.ADMIN_REQUESTS:
            with self.subTest(f"{verb} {url}"):
                self.assert_refused(verb, url, body)

    def test_accepted_user_cannot_become_an_admin(self) -> None:
        """
        Prove that an accepted member of a group can't make themselves an admin.
        """
        self.add_membership("accepted", "user")
        self.assert_refused("PUT", "/v2/groups/members/7/andy", self.ADMIN)

    def test_joining_group_makes_pending_user(self) -> None:
        """
        Prove that joining a group makes a pending membership with the 'user' role, even if the request asks for more.
        """
        for name, extra in {"join": {}, "join as an admin": self.ADMIN}.items():
            with self.subTest(name):
                group = {"team_name": "saintsxctf", "group_name": "wmensxc"}
                body = {
                    "teams_joined": [],
                    "teams_left": [],
                    "groups_joined": [{**group, **extra}],
                    "groups_left": [],
                }
                response = self.send("PUT", "/v2/users/memberships/andy", body)
                self.assertEqual(201, response.status_code)

                member = GroupMemberDao.get_group_member(7, "andy")
                self.assertIsNotNone(member)
                self.assertEqual("pending", member.status)
                self.assertEqual("user", member.user)

                # Leave the group, so that the next request joins it again.
                # pylint: disable=no-member
                db.session.delete(member)
                db.session.commit()


class TestGroupStatistics(TestSuite):
    """
    Prove that the statistics of a group are the sum and average of its accepted members' logs.  Each test has its own
    group, users and logs, so that the expected values don't depend on the other rows in the database.
    """

    TODAY = date.today()
    TWO_YEARS_AGO = date(TODAY.year - 2, 1, 1)

    # The memberships in the group.  The outsider is only a member of another group.
    MEMBERS = {
        "first": {"status": "accepted", "deleted": False},
        "second": {"status": "accepted", "deleted": False},
        "pending": {"status": "pending", "deleted": False},
        "removed": {"status": "accepted", "deleted": True},
    }

    # The logs which count.  Their miles are exact as floating point numbers, so the totals can be compared exactly.
    COUNTED_LOGS = (
        {"who": "first", "date": TODAY, "type": "run", "miles": 5.5, "feel": 7},
        {
            "who": "first",
            "date": TWO_YEARS_AGO,
            "type": "bike",
            "miles": 20.25,
            "feel": 4,
        },
        {
            "who": "second",
            "date": TWO_YEARS_AGO,
            "type": "run",
            "miles": 3.25,
            "feel": 9,
        },
        {"who": "second", "date": TODAY, "type": "core", "miles": None, "feel": 2},
    )

    # Each of these logs has other miles, so a wrong total shows which log was counted.
    OTHER_LOGS = (
        {
            "who": "first",
            "date": TODAY,
            "type": "run",
            "miles": 100,
            "feel": 10,
            "deleted": True,
        },
        {"who": "pending", "date": TODAY, "type": "run", "miles": 200, "feel": 10},
        {"who": "removed", "date": TODAY, "type": "run", "miles": 400, "feel": 10},
        {"who": "outsider", "date": TODAY, "type": "run", "miles": 800, "feel": 10},
    )

    def setUp(self) -> None:
        """
        Add two groups, their members, and the members' logs.
        """
        super().setUp()
        suffix = random_code()
        self.group_name = f"stats{suffix}"
        self.other_group_name = f"other{suffix}"
        self.usernames = {who: f"{who}{suffix}" for who in (*self.MEMBERS, "outsider")}

        # pylint: disable=no-member
        for group_name in (self.group_name, self.other_group_name):
            db.session.execute(
                text("""
                INSERT INTO `groups` (group_name, week_start, deleted)
                VALUES (:group_name, 'monday', FALSE)
                """),
                {"group_name": group_name},
            )

        db.session.add_all(
            User(
                {
                    "username": username,
                    "first": "Test",
                    "last": "Member",
                    "password": "",
                    "member_since": self.TODAY,
                    "activation_code": "",
                    "last_signin": datetime.now(),
                    "deleted": False,
                }
            )
            for username in self.usernames.values()
        )
        db.session.commit()
        group = Group.query.filter_by(group_name=self.group_name).one()
        other_group = Group.query.filter_by(group_name=self.other_group_name).one()
        self.group_id = group.id

        def add_member(member_of: Group, who: str, status: str, deleted: bool) -> None:
            db.session.add(
                GroupMember(
                    {
                        "group_id": member_of.id,
                        "group_name": member_of.group_name,
                        "username": self.usernames[who],
                        "status": status,
                        "user": "user",
                        "deleted": deleted,
                    }
                )
            )

        for member, membership in self.MEMBERS.items():
            add_member(group, member, **membership)

        add_member(other_group, "outsider", "accepted", False)

        db.session.add_all(
            Log(
                {
                    "deleted": False,
                    **log,
                    "username": self.usernames[log["who"]],
                    "first": "Test",
                    "last": "Member",
                    "time_created": datetime.now(),
                }
            )
            for log in (*self.COUNTED_LOGS, *self.OTHER_LOGS)
        )
        db.session.commit()

    def tearDown(self) -> None:
        """
        Remove the rows that setUp() added.
        """
        usernames = list(self.usernames.values())
        group_names = [self.group_name, self.other_group_name]

        # pylint: disable=no-member
        db.session.rollback()
        Log.query.filter(Log.username.in_(usernames)).delete()
        GroupMember.query.filter(GroupMember.username.in_(usernames)).delete()
        User.query.filter(User.username.in_(usernames)).delete()
        Group.query.filter(Group.group_name.in_(group_names)).delete()
        db.session.commit()
        super().tearDown()

    @staticmethod
    def total(logs: list) -> float:
        """
        Add up the miles of logs.
        :param logs: Items of COUNTED_LOGS.
        :return: The number of miles.
        """
        return sum(log["miles"] or 0 for log in logs)

    @staticmethod
    def average_feel(logs: list) -> float:
        """
        Calculate how the members felt on average.  Logs without miles count too.
        :param logs: Items of COUNTED_LOGS.
        :return: The average feel.
        """
        return sum(log["feel"] for log in logs) / len(logs)

    def get_statistics(self) -> dict:
        """
        Get the statistics of the test's group from the API.
        :return: A dictionary of statistics.
        """
        response: Response = self.client.get(
            f"/v2/groups/statistics/{self.group_id}",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        self.assertEqual(200, response.status_code)
        return response.get_json().get("stats")

    def test_statistics_of_group_without_logs(self) -> None:
        """
        Prove that a group whose members have no logs has 0 miles, instead of an error.
        """
        # pylint: disable=no-member
        Log.query.filter(Log.username.in_(list(self.usernames.values()))).delete()
        db.session.commit()
        self.assertEqual(0, self.get_statistics()["miles_all_time"])

    def test_week_starting_on_sunday(self) -> None:
        """
        Prove that every weekly statistic of a group whose week starts on Sunday covers the same seven days.
        """

        class Now(datetime):
            pass

        # pylint: disable=no-member
        Log.query.filter_by(username=self.usernames["first"], deleted=False).update(
            {"date": date(2026, 12, 20), "type": "run"}
        )
        db.session.execute(
            text("UPDATE `groups` SET week_start='sunday' WHERE id=:id"),
            {"id": self.group_id},
        )
        db.session.commit()

        with patch("utils.dates.datetime", Now):
            # A Wednesday. The 25.75 miles on Sunday, December 20th are runs in this week.
            Now.now = Now.today = lambda: datetime(2026, 12, 23)
            statistics = self.get_statistics()
            with self.subTest("runs"):
                self.assertEqual(25.75, statistics["miles_past_week"])
                self.assertEqual(25.75, statistics["run_miles_past_week"])

            # The next Sunday, when a new week starts
            Now.now = Now.today = lambda: datetime(2026, 12, 27)
            with self.subTest("Sunday"):
                self.assertEqual(0, self.get_statistics()["miles_past_week"])

    def test_calendar_leaves_out_pending_members(self) -> None:
        """
        Prove that the calendar of a group counts only its accepted members' logs.
        """
        response: Response = self.client.get(
            f"/v2/range_view/group/{self.group_id}/r/{self.TODAY}/{self.TODAY}",
            headers={"Authorization": f"Bearer {self.jwt}"},
        )
        # Only the run of the accepted member, not the 200 miles of the pending member
        self.assertEqual(
            [5.5], [day["miles"] for day in response.get_json()["range_view"]]
        )

    def test_all_time_statistics(self) -> None:
        """
        Prove that the all-time statistics count every log of the accepted members, but no deleted logs, and no logs of
        pending members, removed members, or members of other groups.
        """
        statistics = self.get_statistics()
        runs = [log for log in self.COUNTED_LOGS if log["type"] == "run"]

        self.assertEqual(29, self.total(self.COUNTED_LOGS))
        self.assertEqual(29, statistics["miles_all_time"])
        self.assertEqual(self.total(runs), statistics["run_miles_all_time"])
        self.assertEqual(
            self.average_feel(self.COUNTED_LOGS), statistics["feel_all_time"]
        )

    def test_interval_statistics(self) -> None:
        """
        Prove that the statistics of the past year, month and week leave out older logs, besides the logs which the
        all-time statistics leave out.
        """
        statistics = self.get_statistics()
        logs = [log for log in self.COUNTED_LOGS if log["date"] == self.TODAY]
        runs = [log for log in logs if log["type"] == "run"]

        for interval in ("year", "month", "week"):
            with self.subTest(interval):
                self.assertEqual(self.total(logs), statistics[f"miles_past_{interval}"])
                self.assertEqual(
                    self.total(runs), statistics[f"run_miles_past_{interval}"]
                )
                self.assertEqual(
                    self.average_feel(logs), statistics[f"feel_past_{interval}"]
                )

    def test_statistics_without_interval(self) -> None:
        """
        Prove that the queries for an interval count the logs of all time if they get no interval.
        """
        miles = LogDao.get_group_miles_interval(self.group_name)
        feel = LogDao.get_group_avg_feel_interval(self.group_name)

        self.assertEqual(self.total(self.COUNTED_LOGS), miles["total"])
        self.assertEqual(self.average_feel(self.COUNTED_LOGS), feel["average"])
