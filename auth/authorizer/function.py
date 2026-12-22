"""
AWS Lambda authorizer function used to either accept or deny entry to another lambda function from API Gateway.
Author: Andrew Jarombek
Date: 5/31/2020
"""

import boto3
import os
import json
from typing import TYPE_CHECKING, List

import jwt

if TYPE_CHECKING:
    from mypy_boto3_secretsmanager import SecretsManagerClient


def lambda_handler(event, context):
    token = event['authorizationToken']
    method_arn = event['methodArn']
    env = os.environ['ENV']

    secretsmanager: SecretsManagerClient = boto3.client('secretsmanager')
    secret = secretsmanager.get_secret_value(SecretId=f"saints-xctf-auth-public-{env}")

    secret_string = secret['SecretString']
    public_keys: List[str] = json.loads(secret_string)['PublicKeys']

    try:
        claims = decode_token(token, public_keys)
        return allow_policy(method_arn, claims['sub'])
    except jwt.ExpiredSignatureError:
        # The date of the 'exp' claim is in the past, meaning the token is expired
        print("This token has expired.")
        return deny_policy()
    except jwt.InvalidTokenError as e:
        print(f"The token is invalid: {type(e).__name__}")
        return deny_policy()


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


def allow_policy(method_arn: str, username: str) -> dict:
    """
    Create a policy that lets a user call the API.  API Gateway reuses the policy for the user's next requests, so it
    covers every method in the API stage instead of only the current one.
    :param method_arn: ARN of the API method in the current request.
    :param username: Username from the verified token.  Functions get it from the request context.
    :return: The policy and its context.
    """
    api_stage = '/'.join(method_arn.split('/')[:2])

    return {
        "principalId": username,
        "policyDocument": {
            "Version": "2012-10-17",
            "Statement": [
                {
                    "Action": "execute-api:Invoke",
                    "Effect": "Allow",
                    "Resource": f"{api_stage}/*"
                }
            ]
        },
        "context": {
            "username": username
        }
    }


def deny_policy() -> dict:
    return {
        "principalId": "*",
        "policyDocument": {
            "Version": "2012-10-17",
            "Statement": [
                {
                    "Action": "*",
                    "Effect": "Deny",
                    "Resource": "*"
                }
            ]
        }
    }
