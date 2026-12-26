"""
Test suite for the audit columns that models share (api/src/model/AuditColumns.py)
Author: Andrew Jarombek
Date: 12/26/2026
"""

from tests.TestSuite import TestSuite
from model.Code import Code
from model.Comment import Comment
from model.Flair import Flair
from model.ForgotPassword import ForgotPassword
from model.Group import Group
from model.GroupMember import GroupMember
from model.Log import Log
from model.Notification import Notification
from model.Team import Team
from model.TeamGroup import TeamGroup
from model.TeamMember import TeamMember
from model.User import User


class TestAuditColumns(TestSuite):
    def test_models_set_audit_columns(self) -> None:
        """
        Prove that every model with audit columns sets them from the dictionary it's created with.
        """
        audit_values = {
            f"{action}_{detail}": f"{action} {detail}"
            for action in ("created", "modified", "deleted")
            for detail in ("date", "user", "app")
        }

        for model in (
            Code,
            Comment,
            Flair,
            ForgotPassword,
            Group,
            GroupMember,
            Log,
            Notification,
            Team,
            TeamGroup,
            TeamMember,
            User,
        ):
            with self.subTest(model=model.__name__):
                row = model(audit_values)
                self.assertEqual(
                    {column: getattr(row, column) for column in audit_values},
                    audit_values,
                )
