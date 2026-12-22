"""
Test suite for the email helper functions (api/src/utils/emails.py)
Author: Andrew Jarombek
Date: 12/22/2026
"""

import io
import json
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from flask import Flask

from utils.emails import (
    send_activation_code_email,
    send_forgot_password_email,
    send_welcome_email,
)

USER = SimpleNamespace(
    email="user@example.com",
    username="user1",
    first="First",
    last="Last",
    password="hash",
)


class TestEmails(unittest.TestCase):
    def setUp(self) -> None:
        """
        Use the production settings with a fake AWS Lambda client.
        """
        app = Flask(__name__)
        app.config["EMAIL_LAMBDA_ENV"] = "PROD"
        app.logger.disabled = True
        context = app.app_context()
        context.push()
        self.addCleanup(context.pop)

        patcher = patch("utils.emails.boto3.client")
        self.invoke = patcher.start().return_value.invoke
        self.addCleanup(patcher.stop)
        self.set_result(True)

    def set_result(self, result: object, **response: str) -> None:
        """
        Set what the AWS Lambda function responds with.
        """
        payload = io.BytesIO(json.dumps(result).encode("utf-8"))
        self.invoke.return_value = {"Payload": payload, **response}

    def assert_invoked(self, function_name: str, payload: dict) -> None:
        """
        Prove that a single function was called with an exact payload.
        """
        self.invoke.assert_called_once()
        arguments = self.invoke.call_args[1]
        self.assertEqual(function_name, arguments["FunctionName"])
        self.assertEqual(payload, json.loads(arguments["Payload"]))

    def test_send_activation_code_email(self) -> None:
        """
        Prove that an activation code email has the recipient and the code.
        """
        self.assertTrue(send_activation_code_email("new@example.com", "ABC123"))
        self.assert_invoked(
            "SaintsXCTFActivationCodeEmailPROD",
            {"email": "new@example.com", "code": "ABC123"},
        )

    def test_send_forgot_password_email(self) -> None:
        """
        Prove that a forgot password email has information about the user and the code.
        """
        self.assertTrue(send_forgot_password_email(USER, "ABCD1234"))
        self.assert_invoked(
            "SaintsXCTFForgotPasswordEmailPROD",
            {
                "to": "user@example.com",
                "username": "user1",
                "firstName": "First",
                "lastName": "Last",
                "code": "ABCD1234",
            },
        )

    def test_send_welcome_email(self) -> None:
        """
        Prove that a welcome email has information about the user.
        """
        self.assertTrue(send_welcome_email(USER))
        self.assert_invoked(
            "SaintsXCTFWelcomeEmailPROD",
            {
                "to": "user@example.com",
                "username": "user1",
                "firstName": "First",
                "lastName": "Last",
            },
        )

    def test_function_error(self) -> None:
        """
        Prove that an error inside the function counts as an email that isn't sent.
        """
        self.set_result({"errorMessage": "refused"}, FunctionError="Unhandled")
        self.assertFalse(send_welcome_email(USER))

    def test_failed_call(self) -> None:
        """
        Prove that a failed call to AWS doesn't raise an error.
        """
        self.invoke.side_effect = RuntimeError("AWS is unavailable")
        self.assertFalse(send_welcome_email(USER))
