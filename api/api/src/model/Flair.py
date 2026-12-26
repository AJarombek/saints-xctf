"""
Flair ORM model for the 'flair' table in the SaintsXCTF MySQL database.
Author: Andrew Jarombek
Date: 6/21/2019
"""

from sqlalchemy import Column

from app import db
from model.AuditColumns import AuditColumns


class Flair(AuditColumns, db.Model):
    def __init__(self, flair: dict) -> None:
        """
        Initialize a Flair object by passing in a dictionary.
        :param flair: A dictionary with fields matching the Flair fields.
        """
        self.flair_id = flair.get("flair_id")
        self.username = flair.get("username")
        self.flair = flair.get("flair")
        self.deleted = flair.get("deleted")
        self.set_audit_columns(flair)

    __tablename__ = "flair"

    # Data Columns
    flair_id = Column(db.INT, autoincrement=True, primary_key=True)
    username = Column(db.VARCHAR(20), db.ForeignKey("users.username"))
    flair = Column(db.VARCHAR(50))
    deleted = Column(db.BOOLEAN)

    def __str__(self):
        """
        String representation of the user's flair.  This representation is meant to be human-readable.
        :return: The flair in string form.
        """
        return (
            f"Flair: [flair_id: {self.flair_id}, username: {self.username}, flair: {self.flair}, "
            f"deleted: {self.deleted}]"
        )

    def __repr__(self):
        """
        String representation of the user's flair.  This representation is meant to be machine-readable.
        :return: The flair in string form.
        """
        return f"<Flair {self.flair_id},'{self.username}'>"

    def __eq__(self, other):
        """
        Determine value equality between this object and another object.
        :param other: Another object to compare to this Flair.
        :return: True if the objects are equal, False otherwise.
        """
        return Flair.compare(self, other)

    @classmethod
    def compare(cls, flair1, flair2) -> bool:
        """
        Helper function used to determine value equality between two objects that are assumed to be user's flair.
        :param flair1: The first flair object.
        :param flair2: The second flair object.
        :return: True if the objects are equal, False otherwise.
        """
        return all(
            [
                flair1.flair_id == flair2.flair_id,
                flair1.username == flair2.username,
                flair1.flair == flair2.flair,
                flair1.deleted == flair2.deleted,
            ]
        )
