"""
TeamMember ORM model for the 'teammembers' table in the SaintsXCTF MySQL database.
Author: Andrew Jarombek
Date: 11/29/2020
"""

from sqlalchemy import Column

from app import db
from model.AuditColumns import AuditColumns


class TeamMember(AuditColumns, db.Model):
    def __init__(self, team: dict):
        """
        Initialize a TeamMember object by passing in a dictionary.
        :param team: A dictionary with fields matching the TeamMember fields
        """
        self.id = team.get("id")
        self.team_name = team.get("team_name")
        self.username = team.get("username")
        self.status = team.get("status")
        self.user = team.get("user")
        self.deleted = team.get("deleted")
        self.set_audit_columns(team)

    __tablename__ = "teammembers"

    # Data Columns
    id = Column(db.INTEGER, primary_key=True)
    team_name = Column(db.VARCHAR(31), db.ForeignKey("teams.name"))
    username = Column(db.VARCHAR(20), db.ForeignKey("users.username"))
    status = Column(db.VARCHAR(10))
    user = Column(db.VARCHAR(10))
    deleted = Column(db.BOOLEAN)

    def __str__(self):
        """
        String representation of a team membership.  This representation is meant to be human-readable.
        :return: The team membership in string form.
        """
        return (
            f"TeamMember: [team_name: {self.team_name}, username: {self.username}, status: {self.status}, "
            f"user: {self.user}, deleted: {self.deleted}]"
        )

    def __repr__(self):
        """
        String representation of a team membership.  This representation is meant to be machine-readable.
        :return: The team membership in string form.
        """
        return f"<TeamMember '{self.team_name}', '{self.username}'>"

    def __eq__(self, other):
        """
        Determine value equality between this object and another object.
        :param other: Another object to compare to this team membership.
        :return: True if the objects are equal, False otherwise.
        """
        return TeamMember.compare(self, other)

    @classmethod
    def compare(cls, team_membership_1, team_membership_2) -> bool:
        """
        Helper function used to determine value equality between two objects that are assumed to be team memberships.
        :param team_membership_1: The first team membership object.
        :param team_membership_2: The second team membership object.
        :return: True if the objects are equal, False otherwise.
        """
        return all(
            [
                team_membership_1.team_name == team_membership_2.team_name,
                team_membership_1.username == team_membership_2.username,
                team_membership_1.status == team_membership_2.status,
                team_membership_1.user == team_membership_2.user,
                team_membership_1.deleted == team_membership_2.deleted,
            ]
        )
