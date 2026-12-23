"""
AWS Lambda function used to generate a token if valid credentials, or a token to renew, are passed in.
Author: Andrew Jarombek
Date: 5/31/2020
"""

import hashlib
import os
import boto3
import json
import re
import time
from typing import TYPE_CHECKING, Any, List, Optional

import jwt
import bcrypt
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import NullPool

from User import User

if TYPE_CHECKING:
    from mypy_boto3_rds import RDSClient
    from mypy_boto3_secretsmanager import SecretsManagerClient

# The certificate authorities of RDS in us-east-1, from https://truststore.pki.rds.amazonaws.com
RDS_CA_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rds-ca.pem')

# Tokens are valid for seven days.  A key rotation can't end them sooner, because the previous key is still accepted.
TOKEN_LIFETIME_SECONDS = 7 * 24 * 60 * 60

# A valid token can be renewed for this long after its user signed in with a password.
SESSION_LIFETIME_SECONDS = 90 * 24 * 60 * 60

EMAIL_PATTERN = re.compile('^(([a-zA-Z0-9_.-])+@([a-zA-Z0-9_.-])+\\.([a-zA-Z])+([a-zA-Z])+)?$')

# Checked when there's no such user, so that the response takes as long as it does for a wrong password.
UNKNOWN_USER_HASH = bcrypt.hashpw(b'unknown', bcrypt.gensalt(12)).decode('utf-8')


def lambda_handler(event, context):
    if event.get('token'):
        return renew_token(event['token'])

    client_id = event['clientId']
    client_secret = event['clientSecret']
    env = os.environ['ENV']

    if not isinstance(client_id, str) or not isinstance(client_secret, str):
        print("The credentials aren't text.")
        return None

    secretsmanager: SecretsManagerClient = boto3.client('secretsmanager', region_name='us-east-1')
    rds: RDSClient = boto3.client('rds', region_name='us-east-1')

    private_key = get_jwt_private_key(secretsmanager, env)
    db_secret = get_rds_credentials(secretsmanager, env)
    session = create_database_session(rds, db_secret, env)

    try:
        user = get_user(session, client_id)
        password_hash = user.password if user else UNKNOWN_USER_HASH
        # The API only hashes the first 72 bytes, which is the most that bcrypt supports.
        password_valid = bcrypt.checkpw(client_secret.encode('utf-8')[:72], password_hash.encode('utf-8'))

        if user is None or not password_valid:
            print("Sign-in failed." if user else "Sign-in failed: there is no such user.")
            return None

        print("Sign-in succeeded.")
        return create_token(user, private_key)
    finally:
        session.close()


def renew_token(token: Any) -> Optional[str]:
    """
    Create a new token for a user who has a valid one.  Deleted users don't get one.
    :param token: The user's current token.
    :return: The new token, or None if the user has to sign in again.
    """
    env = os.environ['ENV']
    secretsmanager: SecretsManagerClient = boto3.client('secretsmanager', region_name='us-east-1')

    try:
        claims = decode_token(token, get_jwt_public_keys(secretsmanager, env))
    except jwt.InvalidTokenError as e:
        print(f"The token can't be renewed: {type(e).__name__}")
        return None

    # Tokens from before renewals existed don't have an 'auth_time' claim.
    auth_time = claims.get('auth_time', claims['iat'])

    if time.time() - auth_time > SESSION_LIFETIME_SECONDS:
        print("The token can't be renewed: the user signed in too long ago.")
        return None

    rds: RDSClient = boto3.client('rds', region_name='us-east-1')
    session = create_database_session(rds, get_rds_credentials(secretsmanager, env), env)

    try:
        user = get_user(session, claims['sub'])

        if user is None:
            print("The token can't be renewed: there is no such user.")
            return None

        # Tokens from before this claim existed don't have it.  The last of those end seven days after its release.
        if claims.get('password_version') not in (None, get_password_version(user.password)):
            print("The token can't be renewed: the password changed.")
            return None

        print("The token is renewed.")
        return create_token(user, get_jwt_private_key(secretsmanager, env), auth_time)
    finally:
        session.close()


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


def get_user(session: Any, client_id: str) -> Optional[User]:
    """
    Find the user who is signing in.  Deleted users can't sign in.
    :param session: A session with the database.
    :param client_id: Username or email address of the user.
    :return: The user, or None if there isn't one.
    """
    column = User.email if EMAIL_PATTERN.match(client_id) else User.username
    return session.query(User).filter(column == client_id, User.deleted.is_(False)).first()


def get_password_version(password_hash: str) -> str:
    """
    Get a short value that changes with the password of a user, so that a new password ends the sessions from before it.
    It says nothing about the password.  The API has the same function, in api/api/src/utils/passwords.py.
    :param password_hash: Hash of the user's password, with its random salt.
    :return: The first characters of a hash of the password hash.
    """
    return hashlib.sha256(password_hash.encode('utf-8')).hexdigest()[:16]


def create_token(user: User, private_key: str, auth_time: Optional[int] = None) -> str:
    """
    Create a JWT for a user who signed in.
    :param user: The user who signed in.
    :param private_key: Key to sign the token with.
    :param auth_time: When the user signed in with a password, in seconds.  By default, that's now.
    :return: The token.
    """
    iat = int(time.time())

    return jwt.encode(
        payload={
            'iat': iat,
            'exp': iat + TOKEN_LIFETIME_SECONDS,
            'auth_time': iat if auth_time is None else auth_time,
            'password_version': get_password_version(user.password),
            'iss': 'auth.saintsxctf.com',
            'sub': user.username,
            'email': user.email,
            'name': f'{user.first} {user.last}'
        },
        key=private_key,
        algorithm='RS256'
    )


def get_jwt_private_key(secretsmanager: SecretsManagerClient, env: str) -> str:
    """
    Get the RSA encrypted private key used to create JWT tokens.
    :param secretsmanager: boto3 client for working with SecretsManager.
    :param env: Environment of the SaintsXCTF authentication private key.
    :return: A string representing the RSA encrypted private key.
    """
    secret = secretsmanager.get_secret_value(SecretId=f"saints-xctf-auth-{env}")

    secret_string = secret.get('SecretString')
    secret_dict: dict = json.loads(secret_string)
    return secret_dict["PrivateKey"]


def get_jwt_public_keys(secretsmanager: SecretsManagerClient, env: str) -> List[str]:
    """
    Get the public keys used to verify JWT tokens.
    :param secretsmanager: boto3 client for working with SecretsManager.
    :param env: Environment of the SaintsXCTF authentication public keys.
    :return: The current public key and the one before it.
    """
    secret = secretsmanager.get_secret_value(SecretId=f"saints-xctf-auth-public-{env}")
    return json.loads(secret['SecretString'])['PublicKeys']


def get_rds_credentials(secretsmanager: SecretsManagerClient, env: str) -> dict:
    """
    Get the RDS username and password.
    :param secretsmanager: boto3 client for working with SecretsManager.
    :param env: Environment of the SaintsXCTF database.
    :return: A dictionary containing username and password keys.
    """
    response = secretsmanager.get_secret_value(SecretId=f'saints-xctf-rds-{env}-secret')
    secret_string = response.get("SecretString")
    return json.loads(secret_string)


def create_database_session(rds: RDSClient, db_secret: dict, env: str) -> Any:
    """
    Create a database session with RDS in a given environment.
    :param rds: boto3 client for working with RDS.
    :param db_secret: Dictionary containing the username and password for the SaintsXCTF RDS/MySQL database.
    :param env: Environment of the SaintsXCTF database.
    :return: A session with the database.
    """
    rds_instances = rds.describe_db_instances(DBInstanceIdentifier=f'saints-xctf-mysql-database-{env}')
    instance = rds_instances.get('DBInstances')[0]
    hostname = instance.get('Endpoint').get('Address')

    username = db_secret.get("username")
    password = db_secret.get("password")
    database = 'saintsxctf'

    # With a certificate authority, the connection requires TLS and checks that the server is the RDS host.
    db_url = f'mysql+pymysql://{username}:{password}@{hostname}/{database}?ssl_ca={RDS_CA_PATH}'

    # Each request gets a new connection, which closes with the session.
    engine = create_engine(db_url, poolclass=NullPool)

    Session = sessionmaker()
    Session.configure(bind=engine)

    return Session()
