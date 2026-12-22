"""
Data access for registering new users in the SaintsXCTF MySQL database.
Author: Andrew Jarombek
Date: 12/22/2026
"""

from datetime import datetime

from sqlalchemy import func
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from database import db
from dao.groupDao import GroupDao
from dao.teamDao import TeamDao
from dao.teamMemberDao import TeamMemberDao
from model.Code import Code
from model.User import User


class InvalidActivationCodeError(Exception):
    """The activation code doesn't exist, is expired, or was created for another email address."""


class AccountExistsError(Exception):
    """Another user has the same username or email address."""


class RegistrationDao:
    @staticmethod
    def register_user(user: User) -> None:
        """
        Add a user, give them their first team and group memberships, and use up their activation code.  All of these
        changes are made in a single transaction, so either all of them are saved or none are.
        :param user: Object representing the new user, including the activation code they registered with.
        :raises InvalidActivationCodeError: If the user can't register with this activation code.
        :raises AccountExistsError: If the username or email address is already in use.
        :raises SQLAlchemyError: If the database fails to save the changes.
        """
        # pylint: disable=no-member
        try:
            RegistrationDao._add_user_with_code(user)
            db.session.commit()
        except IntegrityError as error:
            db.session.rollback()
            raise AccountExistsError() from error
        except (InvalidActivationCodeError, AccountExistsError, SQLAlchemyError):
            db.session.rollback()
            raise

    @staticmethod
    def _add_user_with_code(user: User) -> None:
        """
        Make the changes for a new user in the current transaction, without committing them.
        :param user: Object representing the new user.
        """
        # pylint: disable=no-member
        # The row stays locked until the transaction ends, so a code can't be used by two requests at the same time.
        code: Code = (
            Code.query.filter_by(activation_code=user.activation_code)
            .filter(Code.deleted.is_(False))
            .filter(Code.expiration_date > datetime.now())
            .with_for_update()
            .first()
        )

        if code is None or (code.email or "").strip().lower() != user.email.lower():
            raise InvalidActivationCodeError()

        group = GroupDao.get_group_by_id(code.group_id)
        team = TeamDao.get_team_by_group_id(code.group_id)

        if group is None or team is None:
            raise InvalidActivationCodeError()

        email_in_use = (
            User.query.filter(func.lower(User.email) == user.email.lower())
            .filter(User.deleted.is_(False))
            .count()
        )

        if email_in_use:
            raise AccountExistsError()

        # Usernames are the primary key of the table, so adding one that exists raises an IntegrityError.
        db.session.add(user)
        db.session.flush()

        TeamMemberDao.add_initial_membership(
            username=user.username,
            team_name=team.name,
            group_id=code.group_id,
            group_name=group.group_name,
        )
        db.session.delete(code)
