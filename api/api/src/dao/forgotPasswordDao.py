"""
ForgotPassword data access from the SaintsXCTF MySQL database.  Contains SQL queries related to codes users
are given when they forget their password.
Author: Andrew Jarombek
Date: 7/3/2019
"""

from datetime import datetime

from sqlalchemy import text
from database import db
from dao.basicDao import BasicDao
from model.ForgotPassword import ForgotPassword


class ForgotPasswordDao:
    @staticmethod
    def get_forgot_password_code(code: str) -> ForgotPassword:
        """
        Retrieve the forgot password code based on the code value
        :param code: Value of the secret forgot password code
        :return: A dictionary representing the forgotten password code and metadata.
        """
        return (
            ForgotPassword.query.filter_by(forgot_code=code)
            .filter(ForgotPassword.deleted.is_(False))
            .filter(ForgotPassword.expires > datetime.utcnow())
            .first()
        )

    @staticmethod
    def count_active_codes(username: str) -> int:
        """
        Count the forgot password codes of a user that haven't expired yet.
        :param username: The unique identifier for a user
        :return: The number of codes.
        """
        return (
            ForgotPassword.query.filter_by(username=username)
            .filter(ForgotPassword.deleted.is_(False))
            .filter(ForgotPassword.expires > datetime.utcnow())
            .count()
        )

    @staticmethod
    def add_forgot_password_code(code: ForgotPassword) -> bool:
        """
        Insert a forgot password code and corresponding user into the database.
        :param code: A ForgotPassword object representing a code that expires after a certain date.
        :return: True if the code was inserted successfully, False otherwise.
        """
        # pylint: disable=no-member
        db.session.add(code)
        return BasicDao.safe_commit()

    @staticmethod
    def reset_password(username: str, password: str) -> bool:
        """
        Change the password of a user, and delete all of their forgot password codes in the same transaction.
        :param username: Username which uniquely identifies the user.
        :param password: Hash of the new password.
        :return: True if the password was changed, False otherwise.
        """
        # pylint: disable=no-member
        db.session.execute(
            text("""
            UPDATE users
            SET password=:password
            WHERE username=:username
            AND deleted IS FALSE
            """),
            {"username": username, "password": password},
        )
        db.session.execute(
            text("DELETE FROM forgotpassword WHERE username=:username"),
            {"username": username},
        )
        return BasicDao.safe_commit()
