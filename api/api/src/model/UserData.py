"""
User model that only includes data columns.
Author: Andrew Jarombek
Date: 12/9/2019
"""

from model.User import User


class UserData:
    def __init__(
        self,
        user: User,
        defer_profile_picture: bool = True,
        include_private: bool = False,
    ):
        """
        Create a user object that is safe to return from the API.  It never has auditing fields or credentials
        (the password, its salt, and the activation code).
        :param user: The original User object with auditing fields.
        :param defer_profile_picture: Whether to leave out the profile picture.
        :param include_private: Whether to include fields that only the user themselves should see.
        """
        if user is not None:
            self.username = user.username
            self.first = user.first
            self.last = user.last
            self.profilepic_name = user.profilepic_name
            self.description = user.description
            self.member_since = user.member_since
            self.class_year = user.class_year
            self.location = user.location
            self.favorite_event = user.favorite_event
            self.subscribed = user.subscribed
            self.last_signin = user.last_signin
            self.week_start = user.week_start
            self.deleted = user.deleted

            if include_private:
                self.email = user.email

        if not defer_profile_picture:
            self.profilepic = user.profilepic
            self.profilepic_name = user.profilepic_name

    def __str__(self):
        """
        String representation of a user.  This representation is meant to be human-readable.
        :return: The user in string form.
        """
        return (
            f"UserData: [username: {self.username}, first: {self.first}, last: {self.last}, "
            f"profilepic_name: {self.profilepic_name}, description: {self.description}, "
            f"member_since: {self.member_since}, class_year: {self.class_year}, location: {self.location}, "
            f"favorite_event: {self.favorite_event}, "
            f"subscribed: {self.subscribed}, last_signin: {self.last_signin}, week_start: {self.week_start}, "
            f"deleted: {self.deleted}]"
        )

    def __repr__(self):
        """
        String representation of a user.  This representation is meant to be machine-readable.
        :return: The user in string form.
        """
        return f"<UserData '{self.username}'>"

    def __eq__(self, other):
        """
        Determine value equality between this object and another object.
        :param other: Another object to compare to this user.
        :return: True if the objects are equal, False otherwise.
        """
        return isinstance(other, UserData) and self.__dict__ == other.__dict__
