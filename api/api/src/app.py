"""
Entry point to the SaintsXCTF API.  The API uses the flask library.
Author: Andrew Jarombek
Date: 6/8/2019
"""

import os
import logging

from flask import Flask, jsonify
from flask_sqlalchemy.extension import current_app
from flask_sqlalchemy.record_queries import get_recorded_queries
from flasgger import Swagger
from werkzeug.exceptions import HTTPException
from flaskBcrypt import flask_bcrypt

from commands import test
from config import config
from database import db
from utils.db import get_connection_url
from utils.sessions import use_session_cookie
from route.activationCodeRoute import activation_code_route
from route.apiRoute import api_route
from route.userRoute import user_route
from route.forgotPasswordRoute import forgot_password_route
from route.flairRoute import flair_route
from route.logRoute import log_route
from route.logFeedRoute import log_feed_route
from route.groupRoute import group_route
from route.commentRoute import comment_route
from route.rangeViewRoute import range_view_route
from route.notificationRoute import notification_route
from route.sessionRoute import session_route
from route.teamRoute import team_route
from route.typeRoute import type_route

CONTACT = "andrew@jarombek.com"

# What the API's response says about each HTTP error.
ERRORS = {
    400: {"error_description": "Bad Request", "contact": CONTACT},
    401: {"error_description": "Unauthorized", "contact": CONTACT},
    403: {"error_description": "Forbidden", "contact": CONTACT},
    404: {"error_description": "Page Not Found", "contact": CONTACT},
    409: {
        "error_description": "Conflict",
        "message": "You do not have permission to make this request.",
    },
    424: {
        "error_description": "Failed Dependency",
        "contact": CONTACT,
        "message": "An internal API call failed.",
    },
    500: {"error_description": "Internal Server Error", "contact": CONTACT},
}


def describe_error(ex: HTTPException):
    """
    Error handler for every HTTP code in ERRORS. Flask passes unhandled exceptions as a 500 error.
    :param ex: The HTTP error that occurred.
    :return: JSON describing the error.
    """
    return (
        jsonify({**ERRORS[ex.code], "exception": str(ex), "api_index": "/versions"}),
        ex.code,
    )


def create_app(config_name) -> Flask:
    """
    Application factory function for the Flask app.
    Source: http://flask.pocoo.org/docs/1.0/patterns/appfactories/
    """
    application = Flask(__name__)
    application.config.from_object(config[config_name])

    application.register_blueprint(activation_code_route)
    application.register_blueprint(api_route)
    application.register_blueprint(user_route)
    application.register_blueprint(forgot_password_route)
    application.register_blueprint(flair_route)
    application.register_blueprint(log_route)
    application.register_blueprint(log_feed_route)
    application.register_blueprint(group_route)
    application.register_blueprint(comment_route)
    application.register_blueprint(range_view_route)
    application.register_blueprint(notification_route)
    application.register_blueprint(session_route)
    application.register_blueprint(team_route)
    application.register_blueprint(type_route)

    application.config["SQLALCHEMY_DATABASE_URI"] = get_connection_url()
    application.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    application.config["SQLALCHEMY_RECORD_QUERIES"] = True
    application.config["SLOW_DB_QUERY_TIME"] = 0.5

    root_logger = logging.getLogger()
    formatter = logging.Formatter(
        "[%(asctime)s] %(levelname)s in %(module)s: %(message)s"
    )
    file_handler = logging.FileHandler("/logs/saints-xctf-api.log")
    file_handler.setLevel(logging.DEBUG)
    file_handler.setFormatter(formatter)
    root_logger.addHandler(file_handler)

    application.before_request(use_session_cookie)

    db.init_app(application)
    flask_bcrypt.init_app(application)

    application.cli.add_command(test)

    for code in ERRORS:
        application.register_error_handler(code, describe_error)

    return application


flask_env = os.getenv("FLASK_ENV") or "local"
app = create_app(flask_env)

swagger_config = {
    "headers": [],
    "specs": [
        {
            "endpoint": "apispec_1",
            "route": "/apispec_1.json",
            "rule_filter": lambda rule: True,
            "model_filter": lambda tag: True,
        }
    ],
    "static_url_path": "/flasgger_static",
    "swagger_ui": True,
    "specs_route": "/swagger",
}

swagger_template = {
    "swagger": "2.0",
    "info": {
        "title": "SaintsXCTF API",
        "description": "Documentation for the second version of the SaintsXCTF API",
        "contact": {
            "responsibleDeveloper": "Andrew Jarombek",
            "email": "andrew@jarombek.com",
            "url": "https://jarombek.com",
        },
        "version": "2.0.0",
    },
    "host": "localhost:5000",
    "basePath": "/",
    "securityDefinitions": {
        "bearerAuth": {"type": "apiKey", "name": "Authorization", "in": "header"}
    },
    "schemes": ["http", "https"],
}

swagger = Swagger(app, config=swagger_config, template=swagger_template)


@app.after_request
def after_request(response):
    """
    Actions to perform after each request to the API.  Keep track of slow database queries
    and log them as warnings to the console/log file.
    :param response: HTTP response object.
    :return: Propagate the HTTP response object
    """
    for query in get_recorded_queries():
        if query.duration >= current_app.config["SLOW_DB_QUERY_TIME"]:
            current_app.logger.warning(
                f"Slow query: {query.statement}\nParameters: {query.parameters}\nDuration: {query.duration}s\nContext: {query.location}\n"
            )
    return response
