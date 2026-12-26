"""
TeamGroup ORM model for the 'teamgroups' table in the SaintsXCTF MySQL database.
Author: Andrew Jarombek
Date: 11/29/2020
"""

from sqlalchemy import Column

from app import db
from model.AuditColumns import AuditColumns


class TeamGroup(AuditColumns, db.Model):
    def __init__(self, team: dict):
        """
        Initialize a TeamGroup object by passing in a dictionary.
        :param team: A dictionary with fields matching the TeamGroup fields
        """
        self.id = team.get("id")
        self.team_name = team.get("team_name")
        self.group_id = team.get("group_id")
        self.group_name = team.get("group_name")
        self.deleted = team.get("deleted")
        self.set_audit_columns(team)

    __tablename__ = "teamgroups"

    # Data Columns
    id = Column(db.INTEGER, primary_key=True)
    team_name = Column(db.VARCHAR(31), db.ForeignKey("teams.name"))
    group_id = Column(db.INTEGER, db.ForeignKey("groups.id"))
    group_name = Column(db.INTEGER, db.ForeignKey("groups.name"))
    deleted = Column(db.BOOLEAN)

    def __str__(self):
        """
        String representation of a team and group binding.  This representation is meant to be human-readable.
        :return: The team/group binding in string form.
        """
        return (
            f"TeamGroup: [team_name: {self.team_name}, group_id: {self.group_id}, group_name: {self.group_name}, "
            f"deleted: {self.deleted}]"
        )

    def __repr__(self):
        """
        String representation of a team and group binding.  This representation is meant to be machine-readable.
        :return: The team/group binding in string form.
        """
        return f"<TeamGroup '{self.team_name}', '{self.group_name}'>"

    def __eq__(self, other):
        """
        Determine value equality between this object and another object.
        :param other: Another object to compare to this team/group binding.
        :return: True if the objects are equal, False otherwise.
        """
        return TeamGroup.compare(self, other)

    @classmethod
    def compare(cls, team_group_1, team_group_2) -> bool:
        """
        Helper function used to determine value equality between two objects that are assumed to be team/group bindings.
        :param team_group_1: The first team/group binding object.
        :param team_group_2: The second team/group binding object.
        :return: True if the objects are equal, False otherwise.
        """
        return all(
            [
                team_group_1.team_name == team_group_2.team_name,
                team_group_1.group_id == team_group_2.group_id,
                team_group_1.group_name == team_group_2.group_name,
                team_group_1.deleted == team_group_2.deleted,
            ]
        )
