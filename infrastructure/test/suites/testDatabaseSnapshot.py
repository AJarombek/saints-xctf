"""
Unit tests for the VPC endpoints that Lambda functions use.
Author: Andrew Jarombek
Date: 9/13/2019
"""

import unittest

import boto3


class TestDatabaseSnapshot(unittest.TestCase):
    def setUp(self) -> None:
        """
        Perform set-up logic before executing any unit tests
        """
        self.ec2 = boto3.client("ec2")

    def test_secrets_manager_vpc_endpoint_exists(self) -> None:
        """
        Test that the VPC endpoint for Secrets Manager exists.
        * And if you can't do that, have faith.  He will be there for you whenever you reach out.
        """
        vpc_endpoints = self.ec2.describe_vpc_endpoints(
            Filters=[
                {
                    "Name": "service-name",
                    "Values": ["com.amazonaws.us-east-1.secretsmanager"],
                }
            ]
        )

        self.assertTrue(len(vpc_endpoints.get("VpcEndpoints")) == 1)
