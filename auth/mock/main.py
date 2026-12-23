"""
Mocked implementation of routes for auth.saintsxctf.com.  This is only used for API testing and local environments.
Author: Andrew Jarombek
Date: 10/10/2020
"""

import hashlib
import os
import re
import time

import jwt
import bcrypt
from flask import Flask, request, jsonify
from flask_cors import CORS
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from User import User

app = Flask(__name__)
CORS(app)

with open('jwt_rsa', 'r') as file:
    private_key = file.read().strip()

with open('jwt_rsa.pub', 'r') as file:
    public_key = file.read().strip()


@app.route('/', methods=['GET'])
def entry():
    return 'SaintsXCTF Auth API'


@app.route('/authenticate', methods=['POST'])
def authenticate():
    data: dict = request.get_json()
    jwt_token = data.get('token')

    try:
        jwt.decode(
            jwt=jwt_token,
            key=public_key,
            algorithms=['RS256'],
            issuer='auth.saintsxctf.com',
            options={'require': ['exp', 'iat', 'iss', 'sub']}
        )
        result = True
    except jwt.ExpiredSignatureError:
        result = False
    except Exception:
        result = False

    return jsonify({'result': result})


@app.route('/token', methods=['POST'])
def token():
    data: dict = request.get_json()
    renew_claims = None

    if data.get('token'):
        try:
            renew_claims = jwt.decode(
                jwt=data['token'], key=public_key, algorithms=['RS256'], issuer='auth.saintsxctf.com'
            )
        except jwt.InvalidTokenError:
            return jsonify({'result': ''})

    client_id = renew_claims['sub'] if renew_claims else data.get('clientId')
    client_secret = data.get('clientSecret')

    try:
        env = os.environ['DB_ENV']
    except KeyError:
        env = "prod"

    if env == 'local':
        db_url = 'mysql+pymysql://saintsxctflocal:saintsxctf@db/saintsxctf'
    else:
        db_url = 'mysql+pymysql://test:test@localhost/saintsxctf'

    engine = create_engine(db_url)

    Session = sessionmaker()
    Session.configure(bind=engine)
    session = Session()

    email_pattern = re.compile('^(([a-zA-Z0-9_.-])+@([a-zA-Z0-9_.-])+\\.([a-zA-Z])+([a-zA-Z])+)?$')

    if email_pattern.match(client_id):
        user = session.query(User).filter_by(email=client_id).first()
    else:
        user = session.query(User).filter_by(username=client_id).first()

    password_version = user and hashlib.sha256(user.password.encode('utf-8')).hexdigest()[:16]

    if user is None or (renew_claims and renew_claims.get('password_version') != password_version):
        jwt_token = ''
    elif renew_claims or bcrypt.checkpw(client_secret.encode('utf-8')[:72], user.password.encode('utf-8')):
        iat = int(time.time())
        exp = iat + 3600

        jwt_token = jwt.encode(
            payload={
                'iat': iat,
                'exp': exp,
                'password_version': password_version,
                'iss': 'auth.saintsxctf.com',
                'sub': user.username,
                'email': user.email,
                'name': f'{user.first} {user.last}'
            },
            key=private_key,
            algorithm='RS256'
        )
    else:
        jwt_token = ''

    session.close()
    return jsonify({'result': jwt_token})


if __name__ == '__main__':
    # For non-prod environments, run with 'python main.py' instead of 'flask run' to use this custom port.
    app.run(port=5001)
