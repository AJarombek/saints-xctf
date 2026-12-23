"""
Rules for passwords.  Registration and password resets both use them.
Author: Andrew Jarombek
Date: 12/22/2026
"""

import hashlib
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


def get_password_version(password_hash: str) -> str:
    """
    Get a short value that changes with the password of a user, so that a new password ends the sessions from before it.
    The auth service puts it in tokens, with the same function in auth/token/function.py.
    :param password_hash: Hash of the user's password, with its random salt.
    :return: The first characters of a hash of the password hash.
    """
    return hashlib.sha256(password_hash.encode("utf-8")).hexdigest()[:16]
