"""
Helper functions which notify users about activity that involves them.
Author: Andrew Jarombek
Date: 12/22/2026
"""

import re
from datetime import datetime
from typing import Optional, Set

from dao.logDao import LogDao
from dao.notificationDao import NotificationDao
from dao.userDao import UserDao
from model.Comment import Comment
from model.Log import Log
from model.Notification import Notification

MENTION_PATTERN = re.compile(r"@([a-zA-Z0-9]+)")

# Limit on how many users a single log or comment can notify.
MAX_MENTIONS = 20


def notify_comment(comment: Comment) -> None:
    """
    Notify the owner of an exercise log about a new comment, along with the users who are mentioned in it.
    :param comment: A comment that was added to the database.
    """
    log_id, author, content = comment.log_id, comment.username, comment.content
    log: Optional[Log] = LogDao.get_log_by_id(log_id)

    if log is None:
        return

    owner = log.username

    if owner != author:
        _notify({owner}, author, "commented on your exercise log.", log_id)

    mentions = _mentions(content) - {owner.lower()}
    _notify(mentions, author, "mentioned you in a comment.", log_id)


def notify_log(
    log_id: int,
    author: str,
    description: Optional[str],
    old_description: Optional[str] = None,
) -> None:
    """
    Notify the users who are mentioned in an exercise log.  If the log was edited, only new mentions count.
    :param log_id: Unique identifier of the exercise log.
    :param author: Username of the log's owner.
    :param description: Description of the log.
    :param old_description: Description of the log before it was edited.
    """
    mentions = _mentions(description) - _mentions(old_description)
    _notify(mentions, author, "mentioned you in an exercise log.", log_id)


def _mentions(text: Optional[str]) -> Set[str]:
    """
    Find the users mentioned in a text, such as "@andy".
    :param text: Text written by a user.
    :return: The lower case usernames.
    """
    return {username.lower() for username in MENTION_PATTERN.findall(text or "")}


def _notify(usernames: Set[str], author: str, message: str, log_id: int) -> None:
    """
    Add a notification for each user that exists, except for the author.
    :param usernames: Users to notify.
    :param author: Username of the person that the notification is about.
    :param message: What the author did.
    :param log_id: Unique identifier of the exercise log that the notification links to.
    """
    recipients = sorted(usernames - {author.lower(), author})[:MAX_MENTIONS]

    if not recipients:
        return

    sender = UserDao.get_user_by_username(author)
    description = f"{sender.first} {sender.last} {message}"

    for username in recipients:
        user = UserDao.get_user_by_username(username)

        if user is None:
            continue

        now = datetime.now()
        NotificationDao.add_notification(
            Notification(
                {
                    "username": user.username,
                    "time": now,
                    "link": f"/log/view/{log_id}",
                    "viewed": "N",
                    "description": description,
                    "deleted": False,
                    "created_date": now,
                    "created_user": author,
                    "created_app": "saints-xctf-api",
                }
            )
        )
