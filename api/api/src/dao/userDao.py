"""
User data access from the SaintsXCTF MySQL database.  Contains SQL queries related to application users.
Author: Andrew Jarombek
Date: 6/16/2019
"""

from typing import List, Optional

from sqlalchemy import text
from sqlalchemy.orm import defer

from database import db
from dao.basicDao import BasicDao
from model.User import User


class UserDao:
    # The columns that update_user() changes.
    UPDATABLE_FIELDS = (
        "first",
        "last",
        "email",
        "profilepic_name",
        "description",
        "class_year",
        "location",
        "favorite_event",
        "week_start",
    )

    @staticmethod
    def get_users() -> List[User]:
        """
        Get a list of all the users in the database.
        :return: A list containing User model objects.
        """
        return User.query.filter(User.deleted.is_(False)).all()

    @staticmethod
    def get_user_by_username(username: str) -> User:
        """
        Get a single user from the database based on their username.
        :param username: Username which uniquely identifies the user.
        :return: The result of the database query.
        """
        return (
            User.query.filter_by(username=username)
            .filter(User.deleted.is_(False))
            .options(defer(User.profilepic), defer(User.profilepic_name))
            .first()
        )

    @staticmethod
    def get_password_hash(username: str) -> Optional[str]:
        """
        Get the hash of a user's password.
        :param username: Username which uniquely identifies the user.
        :return: The hash, or None if there's no such user.
        """
        # pylint: disable=no-member
        return (
            db.session.query(User.password)
            .filter(User.username == username, User.deleted.is_(False))
            .scalar()
        )

    @staticmethod
    def get_user_by_email(email: str) -> User:
        """
        Get a single user from the database based on their email.
        :param email: Email which uniquely identifies the user.
        :return: The result of the database query.
        """
        return (
            User.query.filter_by(email=email)
            .filter(User.deleted.is_(False))
            .options(defer(User.profilepic), defer(User.profilepic_name))
            .first()
        )

    @staticmethod
    def find_user(username: str) -> Optional[User]:
        """
        Find a user by their username, or by their email if no username matches.
        :param username: Username or email which uniquely identifies the user.
        :return: The user, or None if there's no such user.
        """
        return UserDao.get_user_by_username(username) or UserDao.get_user_by_email(
            username
        )

    @staticmethod
    def update_user(username: str, user: User) -> bool:
        """
        Update a user in the database.  This function does NOT update passwords.
        :param username: Username which uniquely identifies the user.
        :param user: Object representing an updated user for the application.
        :return: True if the user is updated in the database, False otherwise.
        """
        # pylint: disable=no-member
        db.session.execute(
            text("""
            UPDATE users SET 
                first=:first, 
                last=:last, 
                email=:email,
                profilepic_name=:profilepic_name, 
                description=:description,
                class_year=:class_year, 
                location=:location, 
                favorite_event=:favorite_event, 
                week_start=:week_start 
            WHERE username=:username
            AND deleted IS FALSE
            """),
            {
                "first": user.first,
                "last": user.last,
                "email": user.email,
                "profilepic_name": user.profilepic_name,
                "description": user.description,
                "class_year": user.class_year,
                "location": user.location,
                "favorite_event": user.favorite_event,
                "week_start": user.week_start,
                "username": username,
            },
        )
        return BasicDao.safe_commit()

    @staticmethod
    def update_user_last_login(username: str) -> bool:
        """
        Update the date of the previous login for a user.
        :param username: Username which uniquely identifies the user.
        :return: True if the update was successful, False otherwise
        """
        # pylint: disable=no-member
        db.session.execute(
            text("""
            UPDATE users 
            SET last_signin=SYSDATE() 
            WHERE username=:username
            AND deleted IS FALSE
            """),
            {"username": username},
        )
        return BasicDao.safe_commit()

    @staticmethod
    def delete_user(username: str) -> bool:
        """
        Delete a user from the database based on its username.
        :param username: Username which uniquely identifies the user.
        :return: True if the deletion was successful without error, False otherwise.
        """
        # pylint: disable=no-member
        db.session.execute(
            text("DELETE FROM teammembers WHERE username=:username"),
            {"username": username},
        )
        # pylint: disable=no-member
        db.session.execute(
            text("DELETE FROM users WHERE username=:username"), {"username": username}
        )
        return BasicDao.safe_commit()

    @staticmethod
    def soft_delete_user(user: User) -> bool:
        """
        Soft Delete a user from the database.
        :param user: Object representing a user to soft delete.
        :return: True if the soft deletion was successful without error, False otherwise.
        """
        # pylint: disable=no-member
        db.session.execute(
            text("""
            UPDATE users SET 
                deleted=:deleted,
                modified_date=:modified_date,
                modified_app=:modified_app,
                deleted_date=:deleted_date,
                deleted_app=:deleted_app
            WHERE username=:username
            AND deleted IS FALSE
            """),
            {
                "username": user.username,
                "deleted": user.deleted,
                "modified_date": user.modified_date,
                "modified_app": user.modified_app,
                "deleted_date": user.deleted_date,
                "deleted_app": user.deleted_app,
            },
        )
        return BasicDao.safe_commit()
