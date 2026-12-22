"""
Test suite for the database connection URL (api/src/utils/db.py)
Author: Andrew Jarombek
Date: 12/22/2026
"""

import os
import unittest
from unittest.mock import patch

from sqlalchemy import create_engine

from utils.db import RDS_CA_PATH, get_connection_url


class TestDb(unittest.TestCase):
    @patch("utils.db.aws.retrieve_db_host", return_value="db.example.com")
    @patch(
        "utils.db.aws.retrieve_db_cred",
        return_value={"username": "user", "password": "password"},
    )
    def test_production_certificate_is_checked(self, *_) -> None:
        """
        Test that production connections use TLS, and check the certificate of the database.
        """
        with patch.dict(os.environ, {"ENV": "prod"}):
            engine = create_engine(get_connection_url())

        _, options = engine.dialect.create_connect_args(engine.url)
        self.assertEqual(options["host"], "db.example.com")
        self.assertEqual(options["ssl"], {"ca": RDS_CA_PATH})
        self.assertTrue(os.path.isfile(RDS_CA_PATH))
