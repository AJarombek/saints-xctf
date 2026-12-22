"""
Tests for the AWS Lambda functions that check JWT tokens.
Author: Andrew Jarombek
Date: 12/22/2026
"""

import importlib.util
import io
import json
import os
import time
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

import jwt
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa

METHOD_ARN = 'arn:aws:execute-api:us-east-1:123456789012:api1/production/POST/email/report'


def load_function(name: str):
    """
    Import the function.py file of an AWS Lambda function.
    """
    path = Path(__file__).parent.parent / name / 'function.py'
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def create_key():
    return rsa.generate_private_key(public_exponent=65537, key_size=2048)


class TestTokens(unittest.TestCase):
    key = create_key()
    previous_key = create_key()

    def setUp(self) -> None:
        public_keys = [
            key.public_key().public_bytes(
                serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo
            ).decode()
            for key in (self.key, self.previous_key)
        ]
        secret = {'SecretString': json.dumps({'PublicKeys': public_keys})}

        for patcher in (patch('boto3.client'), patch.dict(os.environ, {'ENV': 'test'})):
            mock = patcher.start()
            self.addCleanup(patcher.stop)

            if hasattr(mock, 'return_value'):
                mock.return_value.get_secret_value.return_value = secret

        self.authorizer = load_function('authorizer')
        self.authenticate = load_function('authenticate')

    def token(self, key=None, **claims) -> str:
        """
        Create a token like the token function does.
        """
        now = int(time.time())
        payload = {'iat': now, 'exp': now + 60, 'iss': 'auth.saintsxctf.com', 'sub': 'user1', **claims}
        payload = {name: value for name, value in payload.items() if value is not None}
        return jwt.encode(payload, key or self.key, algorithm='RS256')

    def check(self, token: str) -> tuple:
        """
        Check a token with both functions, and prove that neither of them logs it.
        """
        output = io.StringIO()

        with redirect_stdout(output):
            policy = self.authorizer.lambda_handler({'authorizationToken': token, 'methodArn': METHOD_ARN}, None)
            valid = self.authenticate.lambda_handler({'token': token}, None)

        self.assertNotIn(token, output.getvalue())
        return policy, valid

    def test_valid_token(self) -> None:
        policy, valid = self.check(self.token())
        statement = policy['policyDocument']['Statement'][0]

        self.assertTrue(valid)
        self.assertEqual('Allow', statement['Effect'])
        self.assertEqual('arn:aws:execute-api:us-east-1:123456789012:api1/production/*', statement['Resource'])
        self.assertEqual('user1', policy['principalId'])
        self.assertEqual({'username': 'user1'}, policy['context'])

    def test_token_from_before_rotation(self) -> None:
        policy, valid = self.check(self.token(key=self.previous_key))

        self.assertTrue(valid)
        self.assertEqual('user1', policy['principalId'])

    def test_invalid_tokens(self) -> None:
        tokens = {
            'expired': self.token(exp=int(time.time()) - 60),
            'expired, from before rotation': self.token(key=self.previous_key, exp=int(time.time()) - 60),
            'other issuer': self.token(iss='example.com'),
            'no issuer': self.token(iss=None),
            'no user': self.token(sub=None),
            'other key': self.token(key=create_key()),
            'other algorithm': jwt.encode({'sub': 'user1'}, 'x' * 32, algorithm='HS256'),
            'not a token': 'abc123',
        }

        for name, token in tokens.items():
            with self.subTest(name):
                policy, valid = self.check(token)
                self.assertFalse(valid)
                self.assertEqual('Deny', policy['policyDocument']['Statement'][0]['Effect'])
                self.assertNotIn('context', policy)


if __name__ == '__main__':
    unittest.main()
