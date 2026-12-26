"""
ForgotPassword ORM model for the 'forgotpassword' table in the SaintsXCTF MySQL database.
Author: Andrew Jarombek
Date: 6/22/2019
"""

from sqlalchemy import Column

from app import db
from model.AuditColumns import AuditColumns


class ForgotPassword(AuditColumns, db.Model):
    def __init__(self, forgot_password: dict):
        """
        Initialize a ForgotPassword object by passing in a dictionary.
        :param forgot_password: A dictionary with fields matching the ForgotPassword fields
        """
        self.forgot_code = forgot_password.get("forgot_code")
        self.username = forgot_password.get("username")
        self.expires = forgot_password.get("expires")
        self.deleted = forgot_password.get("deleted")
        self.set_audit_columns(forgot_password)

    __tablename__ = "forgotpassword"

    # Data Columns
    forgot_code = Column(db.VARCHAR(8), primary_key=True)
    username = Column(
        db.VARCHAR(20), db.ForeignKey("users.username"), nullable=False, index=True
    )
    expires = Column(db.DATETIME, nullable=False)
    deleted = Column(db.BOOLEAN)

    def __str__(self):
        """
        String representation of a forgot password code.  This representation is meant to be human-readable.
        :return: The forgot password code in string form.
        """
        return (
            f"ForgotPassword: [forgot_code: {self.forgot_code}, username: {self.username}, "
            f"expires: {self.expires}, deleted: {self.deleted}]"
        )

    def __repr__(self):
        """
        String representation of a forgot password code.  This representation is meant to be machine-readable.
        :return: The forgot password code in string form.
        """
        return f"<ForgotPassword '{self.forgot_code}','{self.username}'>"

    def __eq__(self, other):
        """
        Determine value equality between this object and another object.
        :param other: Another object to compare to this forgot password code.
        :return: True if the objects are equal, False otherwise.
        """
        return ForgotPassword.compare(self, other)

    @classmethod
    def compare(cls, code_1, code_2) -> bool:
        """
        Helper function used to determine value equality between two objects that are assumed to be
        forgot password codes.
        :param code_1: The first forgot password object.
        :param code_2: The second forgot password object.
        :return: True if the objects are equal, False otherwise.
        """
        return all(
            [
                code_1.forgot_code == code_2.forgot_code,
                code_1.username == code_2.username,
                str(code_1.expires) == str(code_2.expires),
                code_1.deleted == code_2.deleted,
            ]
        )
