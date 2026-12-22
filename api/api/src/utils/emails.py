"""
Send emails to users with the SaintsXCTF email functions.
Author: Andrew Jarombek
Date: 12/22/2026
"""

import asyncio
import json

import aiohttp
import boto3
from flask import current_app

from model.User import User


def send_activation_code_email(email: str, code: str) -> bool:
    """
    Email an activation code to someone who is invited to create an account.
    :param email: Email address that the activation code belongs to.
    :param code: Activation code used for registration.
    :return: True if the email is sent, False otherwise.
    """
    return _send(
        "SaintsXCTFActivationCodeEmail",
        "email/activation-code",
        {"email": email, "code": code},
    )


def send_forgot_password_email(user: User, code: str) -> bool:
    """
    Email a forgot password code to a user.
    :param user: The user who forgot their password.
    :param code: Code used to pick a new password.
    :return: True if the email is sent, False otherwise.
    """
    return _send(
        "SaintsXCTFForgotPasswordEmail",
        "email/forgot-password",
        {**_recipient(user), "code": code},
    )


def send_welcome_email(user: User) -> bool:
    """
    Email a welcome message to a new user.
    :param user: The user who created an account.
    :return: True if the email is sent, False otherwise.
    """
    return _send("SaintsXCTFWelcomeEmail", "email/welcome", _recipient(user))


def _recipient(user: User) -> dict:
    """
    Get the information about a user that the email functions expect.
    :param user: The user receiving an email.
    :return: A dictionary with the user's email address and names.
    """
    return {
        "to": user.email,
        "username": user.username,
        "firstName": user.first,
        "lastName": user.last,
    }


def _send(function_name: str, mock_path: str, payload: dict) -> bool:
    """
    Send an email with an AWS Lambda function.  Environments without AWS Lambda functions use a mock API instead.
    :param function_name: Name of the AWS Lambda function, without its environment.
    :param mock_path: Path of the same function in the mock API.
    :param payload: Values that the function needs to send the email.
    :return: True if the email is sent, False otherwise.
    """
    lambda_env = current_app.config.get("EMAIL_LAMBDA_ENV")

    try:
        if lambda_env:
            sent = _invoke_lambda(f"{function_name}{lambda_env}", payload)
        else:
            url = f"{current_app.config['FUNCTION_URL']}/{mock_path}"
            sent = asyncio.run(_post(url, payload))
    except Exception:  # pylint: disable=broad-except
        # An email that fails to send should never fail the request that it is a part of.
        current_app.logger.exception(f"Failed to call {function_name}")
        return False

    if not sent:
        current_app.logger.error(f"{function_name} failed to send an email")

    return sent


def _invoke_lambda(function_name: str, payload: dict) -> bool:
    """
    Invoke an AWS Lambda function and wait for its result.
    :param function_name: Name of the AWS Lambda function.
    :param payload: Event passed to the function.
    :return: True if the function succeeds, False otherwise.
    """
    aws_lambda = boto3.client("lambda", region_name="us-east-1")
    response = aws_lambda.invoke(
        FunctionName=function_name, Payload=json.dumps(payload).encode("utf-8")
    )
    result = json.loads(response["Payload"].read())
    return "FunctionError" not in response and result is True


async def _post(url: str, payload: dict) -> bool:
    """
    Call a function in the mock API.
    :param url: URL of the function.
    :param payload: JSON body of the request.
    :return: True if the function succeeds, False otherwise.
    """
    async with aiohttp.ClientSession() as session:
        async with session.post(url=url, json=payload) as response:
            response_body = await response.json()
            return response_body.get("result") is True
