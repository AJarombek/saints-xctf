"""
Tests for the AWS Lambda function that rotates the keys used to sign tokens.
Author: Andrew Jarombek
Date: 12/22/2026
"""

import json
import os
import unittest
from unittest.mock import patch

from botocore.exceptions import ClientError

from test_tokens import load_function

SECRET_ID = 'arn:aws:secretsmanager:us-east-1:123456789012:secret:saints-xctf-auth-test'
PUBLIC_SECRET_ID = 'saints-xctf-auth-public-test'


class FakeSecretsManager:
    """
    Secrets Manager client that keeps one rotating secret in memory, and the last value of the public key secret.
    """

    class exceptions:
        ResourceNotFoundException = ClientError

    def __init__(self) -> None:
        self.stages = {'v1': ['AWSCURRENT'], 'v2': ['AWSPENDING']}
        self.values = {'v1': json.dumps({'PublicKey': 'public1', 'PrivateKey': 'private1'})}
        self.public = None
        self.current_when_published = None

    def describe_secret(self, SecretId):
        return {'RotationEnabled': True, 'VersionIdsToStages': self.stages}

    def version(self, stage):
        return next(version for version, stages in self.stages.items() if stage in stages)

    def get_secret_value(self, SecretId, VersionStage, VersionId=None):
        version = VersionId or self.version(VersionStage)
        if version not in self.values:
            raise ClientError({'Error': {'Code': 'ResourceNotFoundException'}}, 'GetSecretValue')
        return {'SecretString': self.values[version]}

    def put_secret_value(self, SecretId, SecretString, ClientRequestToken=None, VersionStages=None):
        if SecretId == PUBLIC_SECRET_ID:
            self.public = SecretString
            self.current_when_published = self.version('AWSCURRENT')
        else:
            self.values[ClientRequestToken] = SecretString

    def update_secret_version_stage(self, SecretId, VersionStage, MoveToVersionId, RemoveFromVersionId):
        self.stages = {MoveToVersionId: ['AWSCURRENT'], RemoveFromVersionId: ['AWSPREVIOUS']}


class TestRotate(unittest.TestCase):
    def test_rotation_publishes_new_and_current_public_key(self) -> None:
        secrets = FakeSecretsManager()

        with patch('boto3.client', return_value=secrets), patch.dict(os.environ, {'ENV': 'test'}):
            rotate = load_function('rotate')
            for step in ('createSecret', 'setSecret', 'testSecret', 'finishSecret'):
                rotate.lambda_handler({'SecretId': SECRET_ID, 'ClientRequestToken': 'v2', 'Step': step}, None)

        new_secret = json.loads(secrets.values['v2'])

        self.assertEqual({'PublicKeys': [new_secret['PublicKey'], 'public1']}, json.loads(secrets.public))
        self.assertEqual('v1', secrets.current_when_published)
        self.assertEqual('v2', secrets.version('AWSCURRENT'))


if __name__ == '__main__':
    unittest.main()
