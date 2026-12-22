"""
Rules for passwords.  Registration and password resets both use them.
Author: Andrew Jarombek
Date: 12/22/2026
"""

from typing import Any, Optional

MIN_PASSWORD_LENGTH = 8


def get_password_error(password: Any) -> Optional[str]:
    """
    Check if a new password follows the rules.
    :param password: The password that a user chose.
    :return: A message for the user if the password isn't allowed, None otherwise.
    """
    if not isinstance(password, str) or len(password) < MIN_PASSWORD_LENGTH:
        return f"Password must contain at least {MIN_PASSWORD_LENGTH} characters."

    return None
