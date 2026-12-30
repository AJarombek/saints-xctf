"""
Mixin with the audit columns of the ORM models: who created, modified and deleted a row, when, and with which app.
Author: Andrew Jarombek
Date: 12/26/2026
"""

from datetime import datetime

from sqlalchemy import Column

from database import db

# The app that the API's changes are made with.
APP = "saints-xctf-api"


class AuditColumns:
    created_date = Column(db.DATETIME)
    created_user = Column(db.VARCHAR(31))
    created_app = Column(db.VARCHAR(31))
    modified_date = Column(db.DATETIME)
    modified_user = Column(db.VARCHAR(31))
    modified_app = Column(db.VARCHAR(31))
    deleted_date = Column(db.DATETIME)
    deleted_user = Column(db.VARCHAR(31))
    deleted_app = Column(db.VARCHAR(31))
    # Each model declares its own deleted column.
    deleted: bool

    def set_audit_columns(self, values: dict) -> None:
        """
        Set the audit columns from a dictionary.
        :param values: A dictionary with fields matching the audit columns
        """
        self.created_date = values.get("created_date")
        self.created_user = values.get("created_user")
        self.created_app = values.get("created_app")
        self.modified_date = values.get("modified_date")
        self.modified_user = values.get("modified_user")
        self.modified_app = values.get("modified_app")
        self.deleted_date = values.get("deleted_date")
        self.deleted_user = values.get("deleted_user")
        self.deleted_app = values.get("deleted_app")

    def mark_created(
        self, user: str | None = None, now: datetime | None = None
    ) -> None:
        """
        Set the audit columns of a new row, so a request can't set its own.
        :param user: The user who created the row, if it's known.
        :param now: When the row was created. Defaults to the current local time.
        """
        self.set_audit_columns(
            {
                "created_date": now or datetime.now(),
                "created_user": user,
                "created_app": APP,
            }
        )
        self.deleted = False

    def mark_deleted(self) -> None:
        """
        Set the audit columns of a soft deleted row.
        """
        now = datetime.now()
        self.deleted = True
        self.deleted_date = now
        self.deleted_app = APP
        self.modified_date = now
        self.modified_app = APP
