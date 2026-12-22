"""
Test suite for the JWT helper functions (api/src/utils/jwt.py)
Author: Andrew Jarombek
Date: 12/22/2026
"""

import base64
import json
import unittest
from types import SimpleNamespace

from utils.jwt import get_claims


class TestJwt(unittest.TestCase):
    def test_get_claims_url_safe_characters(self) -> None:
        """
        Prove that claims decode when their encoding has the characters that only URL-safe base64 uses.
        """
        claims = {"sub": "zoe", "name": "Zo\u00eb \u00fe\u00ff\u00bf \u6f22?>~"}
        payload = json.dumps(claims, ensure_ascii=False).encode("utf-8")

        # Shift the encoding by up to two bytes so that both "-" and "_" are covered.
        encoded = [
            base64.urlsafe_b64encode(b" " * pad + payload).decode().rstrip("=")
            for pad in range(3)
        ]
        self.assertIn("_", "".join(encoded))
        self.assertIn("-", "".join(encoded))

        for value in encoded:
            request = SimpleNamespace(
                headers={"Authorization": f"Bearer header.{value}.signature"}
            )
            self.assertEqual(claims, get_claims(request))
