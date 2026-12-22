"""
Tests for the AWS Lambda function that signs users in.
Author: Andrew Jarombek
Date: 12/22/2026
"""

import io
import os
import sys
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import MagicMock, patch

import bcrypt
import jwt
from cryptography.hazmat.primitives import serialization
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from test_tokens import create_key, load_function

sys.path.append(str(Path(__file__).parent.parent / 'token'))

PASSWORD = 'correct password'


class TestTokenFunction(unittest.TestCase):
    key = create_key()

    @classmethod
    def setUpClass(cls) -> None:
        cls.function = load_function('token')
        User = cls.function.User
        engine = create_engine('sqlite://', poolclass=StaticPool)
        User.metadata.create_all(engine)
        cls.Session = sessionmaker(bind=engine)
        password = bcrypt.hashpw(PASSWORD.encode(), bcrypt.gensalt(4)).decode()

        with cls.Session() as session:
            long_password = bcrypt.hashpw(b'a' * 72, bcrypt.gensalt(4)).decode()
            users = (('user1', password, False), ('user2', password, True), ('user3', long_password, False))

            for username, password_hash, deleted in users:
                session.add(User(
                    username=username, first='Test', last='User', password=password_hash,
                    email=f'{username}@example.com', deleted=deleted
                ))
            session.commit()

    def sign_in(self, client_id, client_secret=PASSWORD):
        """
        Sign in, and prove that the function doesn't log the credentials or the token.
        """
        private_key = self.key.private_bytes(
            serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()
        ).decode()
        output = io.StringIO()

        with patch('boto3.client'), patch.dict(os.environ, {'ENV': 'test'}), redirect_stdout(output), \
                patch.object(self.function, 'get_jwt_private_key', return_value=private_key), \
                patch.object(self.function, 'get_rds_credentials'), \
                patch.object(self.function, 'create_database_session', side_effect=lambda *args: self.Session()):
            token = self.function.lambda_handler({'clientId': client_id, 'clientSecret': client_secret}, None)

        for value in (client_id, client_secret, token):
            self.assertNotIn(str(value), output.getvalue())

        return token

    def test_database_certificate_is_checked(self) -> None:
        rds = MagicMock()
        rds.describe_db_instances.return_value = {'DBInstances': [{'Endpoint': {'Address': 'db.example.com'}}]}
        secret = {'username': 'user', 'password': 'password'}

        with self.function.create_database_session(rds, secret, 'test') as session:
            engine = session.get_bind()
            _, options = engine.dialect.create_connect_args(engine.url)

        self.assertEqual(options['ssl'], {'ca': self.function.RDS_CA_PATH})
        self.assertTrue(Path(self.function.RDS_CA_PATH).is_file())

    def test_sign_in(self) -> None:
        for client_id in ('user1', 'user1@example.com'):
            with self.subTest(client_id):
                claims = jwt.decode(
                    self.sign_in(client_id), self.key.public_key(), algorithms=['RS256'], issuer='auth.saintsxctf.com'
                )
                self.assertEqual('user1', claims['sub'])
                self.assertEqual(7 * 24 * 60 * 60, claims['exp'] - claims['iat'])

    def test_long_password(self) -> None:
        self.assertIsNotNone(self.sign_in('user3', 'a' * 80))

    def test_sign_in_fails(self) -> None:
        self.assertIsNone(self.sign_in('user1', 'wrong password'))
        self.assertIsNone(self.sign_in('nobody'))

    def test_deleted_user(self) -> None:
        self.assertIsNone(self.sign_in('user2'))
        self.assertIsNone(self.sign_in('user2@example.com'))

    def test_credentials_that_are_not_text(self) -> None:
        self.assertIsNone(self.sign_in(12345, {'a': 'b'}))


if __name__ == '__main__':
    unittest.main()
