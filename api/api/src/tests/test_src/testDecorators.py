"""
Test suite for the authentication of API requests (api/src/decorators.py)
Author: Andrew Jarombek
Date: 12/22/2026
"""

from unittest.mock import patch

from tests.TestSuite import TestSuite


class TestDecorators(TestSuite):
    def get_status(self) -> int:
        """
        Get the status of an API request from a user who signed in.
        """
        response = self.client.get(
            "/v2/users/andy", headers={"Authorization": f"Bearer {self.jwt}"}
        )
        return response.status_code

    def test_current_session(self) -> None:
        """
        Test that a session works while the password stays the same.
        """
        self.assertEqual(self.get_status(), 200)

    def test_new_password_ends_sessions(self) -> None:
        """
        Test that a session from before a password change ends.
        """
        with patch(
            "decorators.UserDao.get_password_hash",
            return_value="hash of a new password",
        ):
            self.assertEqual(self.get_status(), 403)

    def test_deleted_user(self) -> None:
        """
        Test that the session of a deleted user ends.
        """
        with patch("decorators.UserDao.get_password_hash", return_value=None):
            self.assertEqual(self.get_status(), 403)

    def test_token_without_password_version(self) -> None:
        """
        Test that tokens from before the password_version claim still work.
        """
        with patch("decorators.get_token_claims", return_value={"sub": "andy"}):
            self.assertEqual(self.get_status(), 200)
