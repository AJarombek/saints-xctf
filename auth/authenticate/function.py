"""
AWS Lambda function used to authenticate a user with a JWT token.
Author: Andrew Jarombek
Date: 5/31/2020
"""

import os
import boto3
import json

import jwt
from boto3_type_annotations.secretsmanager import Client


def lambda_handler(event, context):
    token = event['token']
    env = os.environ['ENV']

    secretsmanager: Client = boto3.client('secretsmanager')
    secret = secretsmanager.get_secret_value(SecretId=f"saints-xctf-auth-{env}")

    secret_string = secret['SecretString']
    secret_dict: dict = json.loads(secret_string)

    try:
        jwt.decode(
            jwt=token,
            key=secret_dict["PublicKey"],
            algorithms=['RS256'],
            issuer='auth.saintsxctf.com',
            options={'require': ['exp', 'iat', 'iss', 'sub']}
        )
        return True
    except jwt.ExpiredSignatureError:
        print("This token has expired.")
        return False
    except jwt.InvalidTokenError as e:
        print(f"The token is invalid: {type(e).__name__}")
        return False
