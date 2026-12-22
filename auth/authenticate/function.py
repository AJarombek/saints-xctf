"""
AWS Lambda function used to authenticate a user with a JWT token.
Author: Andrew Jarombek
Date: 5/31/2020
"""

import os
import boto3
import json
from typing import TYPE_CHECKING, List

import jwt

if TYPE_CHECKING:
    from mypy_boto3_secretsmanager import SecretsManagerClient


def lambda_handler(event, context):
    token = event['token']
    env = os.environ['ENV']

    secretsmanager: SecretsManagerClient = boto3.client('secretsmanager')
    secret = secretsmanager.get_secret_value(SecretId=f"saints-xctf-auth-public-{env}")

    secret_string = secret['SecretString']
    public_keys: List[str] = json.loads(secret_string)['PublicKeys']

    try:
        decode_token(token, public_keys)
        return True
    except jwt.ExpiredSignatureError:
        print("This token has expired.")
        return False
    except jwt.InvalidTokenError as e:
        print(f"The token is invalid: {type(e).__name__}")
        return False


def decode_token(token: str, public_keys: List[str]) -> dict:
    """
    Verify a token with the current public key or the one before it, so that a key rotation doesn't sign users out.
    :param token: JWT to verify.
    :param public_keys: Public keys that tokens can be signed for.
    :return: The claims of the token.
    """
    error = jwt.InvalidTokenError()

    for public_key in public_keys:
        try:
            return jwt.decode(
                jwt=token,
                key=public_key,
                algorithms=['RS256'],
                issuer='auth.saintsxctf.com',
                options={'require': ['exp', 'iat', 'iss', 'sub']}
            )
        except jwt.InvalidSignatureError as e:
            error = e

    raise error
