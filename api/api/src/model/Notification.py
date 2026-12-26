"""
Notification ORM model for the 'notification' table in the SaintsXCTF MySQL database.
Author: Andrew Jarombek
Date: 6/22/2019
"""

from sqlalchemy import Column

from app import db
from model.AuditColumns import AuditColumns


class Notification(AuditColumns, db.Model):
    def __init__(self, notification: dict):
        """
        Initialize a Notification by passing in a dictionary.
        :param notification: A dictionary with fields matching the Notification fields
        """
        self.notification_id = notification.get("notification_id")
        self.username = notification.get("username")
        self.time = notification.get("time")
        self.link = notification.get("link")
        self.viewed = notification.get("viewed")
        self.description = notification.get("description")
        self.deleted = notification.get("deleted")
        self.set_audit_columns(notification)

    __tablename__ = "notifications"

    # Data Columns
    notification_id = Column(db.INT, autoincrement=True, primary_key=True)
    username = Column(
        db.VARCHAR(20), db.ForeignKey("users.username"), nullable=False, index=True
    )
    time = Column(db.DATETIME, nullable=False, index=True)
    link = Column(db.VARCHAR(127))
    viewed = Column(db.CHAR(1), nullable=False)
    description = Column(db.VARCHAR(127))
    deleted = Column(db.BOOLEAN)

    def __str__(self):
        """
        String representation of a notification for a user.  This representation is meant to be human-readable.
        :return: The notification in string form.
        """
        return (
            f"Notification: [notification_id: {self.notification_id}, username: {self.username}, "
            f"time: {self.time}, link: {self.link}, viewed: {self.viewed}, description: {self.description}, "
            f"deleted: {self.deleted}]"
        )

    def __repr__(self):
        """
        String representation of a notification for a user.  This representation is meant to be machine-readable.
        :return: The notification in string form.
        """
        return f"<Notification {self.notification_id}>"

    def __eq__(self, other):
        """
        Determine value equality between this object and another object.
        :param other: Another object to compare to this notification for a user.
        :return: True if the objects are equal, False otherwise.
        """
        return Notification.compare(self, other)

    @classmethod
    def compare(cls, notification_1, notification_2) -> bool:
        """
        Helper function used to determine value equality between two objects that are assumed to be notifications.
        :param notification_1: The first notification object.
        :param notification_2: The second notification object.
        :return: True if the objects are equal, False otherwise.
        """
        return all(
            [
                notification_1.notification_id == notification_2.notification_id,
                notification_1.username == notification_2.username,
                str(notification_1.time) == str(notification_2.time),
                notification_1.link == notification_2.link,
                notification_1.viewed == notification_2.viewed,
                notification_1.description == notification_2.description,
                notification_1.deleted == notification_2.deleted,
            ]
        )
