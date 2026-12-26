"""
Soak test of the API: members of the website who browse, and sometimes add an exercise log or a comment.  run.sh starts
it, along with an API and database to use.
Author: Andrew Jarombek
Date: 12/26/2026
"""

import logging
import os
import random
from datetime import date, datetime, timedelta
from itertools import cycle

from locust import HttpUser, between, events, task

MAX_ERROR_RATE = float(os.getenv("MAX_ERROR_RATE", "0.001"))
MAX_P95_MILLISECONDS = float(os.getenv("MAX_P95_MILLISECONDS", "100"))

SESSION_COOKIE = "__Host-session"

# The users and groups in api/api/src/test-db-update.sql.
PASSWORD = "apitest"
MEMBERS = [
    {"username": "andy", "first": "Andy", "last": "Rivers"},
    {"username": "dotty", "first": "Dotty", "last": "J"},
    {"username": "grandma", "first": "Mary", "last": "Rivers"},
]
GROUP_IDS = [1, 3, 7]

members = cycle(MEMBERS)


class Member(HttpUser):
    """
    Someone who is signed in to the website.  Each task makes the API requests of one page.
    """

    wait_time = between(2, 8)

    def on_start(self) -> None:
        """
        Sign in, and use the session for every other request.  The session ends after an hour.
        """
        self.member = next(members)
        self.log_ids = []

        response = self.client.post(
            "/v2/session",
            json={"username": self.member["username"], "password": PASSWORD},
        )

        # Like a browser on the website.  The session's cookie is only sent over HTTPS, unless it's a header.
        token = response.cookies.get(SESSION_COOKIE)
        self.client.headers["Cookie"] = f"{SESSION_COOKIE}={token}"
        self.client.headers["Sec-Fetch-Site"] = "same-origin"

    @task(10)
    def view_dashboard(self) -> None:
        """
        Read the newest exercise logs of everyone.
        """
        self.get_log_feed("all", "all", page=random.randint(1, 3))
        self.client.get(
            f"/v2/users/notifications/{self.member['username']}",
            name="/v2/users/notifications/[username]",
        )

    @task(5)
    def view_profile(self) -> None:
        """
        Read the profile and exercise statistics of a member.
        """
        username = random.choice(MEMBERS)["username"]

        self.client.get(f"/v2/users/{username}", name="/v2/users/[username]")
        self.client.get(
            f"/v2/users/flair/{username}", name="/v2/users/flair/[username]"
        )
        self.client.get(
            f"/v2/users/statistics/{username}", name="/v2/users/statistics/[username]"
        )
        self.get_log_feed("user", username)

    @task(3)
    def view_chart(self) -> None:
        """
        Read the last eight weeks of a member's exercises.
        """
        username = random.choice(MEMBERS)["username"]
        types = random.choice(["r", "rbs", "rbso"])
        end = date.today()
        start = end - timedelta(weeks=8)

        self.client.get(
            f"/v2/range_view/users/{username}/{types}/{start}/{end}",
            name="/v2/range_view/users/[username]/[types]/[start]/[end]",
        )

    @task(4)
    def view_group(self) -> None:
        """
        Read about a group, its members and their exercise logs.
        """
        group_id = random.choice(GROUP_IDS)

        self.client.get(f"/v2/groups/{group_id}", name="/v2/groups/[id]")
        self.client.get(
            f"/v2/groups/members/{group_id}", name="/v2/groups/members/[id]"
        )
        self.client.get(
            f"/v2/groups/statistics/{group_id}", name="/v2/groups/statistics/[id]"
        )
        self.client.get(
            f"/v2/groups/leaderboard/{group_id}/week",
            name="/v2/groups/leaderboard/[id]/week",
        )
        self.get_log_feed("group", group_id)

    @task(1)
    def add_log(self) -> None:
        """
        Add an exercise log for today.
        """
        self.client.post(
            "/v2/logs/",
            json={
                **self.member,
                "name": "Soak Test",
                "location": "New York, NY",
                "date": str(date.today()),
                "type": "run",
                "distance": 5,
                "metric": "miles",
                "time": "00:40:00",
                "feel": 6,
                "description": "Kept a steady pace",
            },
        )

    @task(1)
    def add_comment(self) -> None:
        """
        Comment on an exercise log from the last page that was viewed.
        """
        if self.log_ids:
            self.client.post(
                "/v2/comments/",
                json={
                    **self.member,
                    "log_id": random.choice(self.log_ids),
                    "content": "Nice run!",
                    "time": f"{datetime.now():%Y-%m-%d %H:%M:%S}",
                },
            )

    def get_log_feed(self, filter_by: str, bucket: str | int, page: int = 1) -> None:
        """
        Read a page of exercise logs.
        :param filter_by: Whose logs to read: "all", "user" or "group".
        :param bucket: The username or the ID of the group.
        :param page: Number of the page.
        """
        response = self.client.get(
            f"/v2/log_feed/{filter_by}/{bucket}/10/{10 * (page - 1)}",
            name=f"/v2/log_feed/{filter_by}/[bucket]/10/[offset]",
        )

        if response.ok:
            self.log_ids = [log["log_id"] for log in response.json()["logs"]]


@events.quitting.add_listener
def check_responses(environment, **_) -> None:
    """
    Fail the test if too many requests failed, or if they were slow.
    """
    total = environment.stats.total
    p95 = total.get_response_time_percentile(0.95) or 0
    passed = (
        total.num_requests > 0
        and total.fail_ratio <= MAX_ERROR_RATE
        and p95 <= MAX_P95_MILLISECONDS
    )

    logging.info("Requests: %d", total.num_requests)
    logging.info(
        "Error rate: %.3f%% (limit %.3f%%)",
        total.fail_ratio * 100,
        MAX_ERROR_RATE * 100,
    )
    logging.info(
        "95th percentile latency: %.0f ms (limit %.0f ms)", p95, MAX_P95_MILLISECONDS
    )

    environment.process_exit_code = 0 if passed else 1
