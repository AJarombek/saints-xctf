"""
Unit tests for RDS database deployment infrastructure.
Author: Andrew Jarombek
Date: 9/19/2020
"""

import unittest
import os

import boto3
from boto3_type_annotations.s3 import Client as S3Client
from boto3_type_annotations.ecs import Client as ECSClient
from boto3_type_annotations.iam import Client as IAMClient

from aws_test_functions.IAM import IAM
from aws_test_functions.SecurityGroup import SecurityGroup
from aws_test_functions.VPC import VPC

try:
    prod_env = os.environ["TEST_ENV"] == "prod"
except KeyError:
    prod_env = True


class TestDatabaseDeployment(unittest.TestCase):
    def setUp(self) -> None:
        """
        Perform set-up logic before executing any unit tests
        """
        self.ecs: ECSClient = boto3.client("ecs")
        self.iam: IAMClient = boto3.client("iam")
        self.s3: S3Client = boto3.client("s3")

        self.prod_env = prod_env
        self.bucket_name = "saints-xctf-database-deployments"
        self.name = "saints-xctf-database-deployment"

    def test_deployment_cluster_exists(self) -> None:
        """
        Test that an ECS cluster for running SQL script deployments exists.
        """
        clusters = self.ecs.describe_clusters(clusters=[self.name]).get("clusters")
        self.assertEqual(1, len(clusters))
        self.assertEqual("ACTIVE", clusters[0].get("status"))

    def test_deployment_task_definition(self) -> None:
        """
        Test that the ECS task definition that runs a SQL script uses Fargate and the MySQL client image.
        """
        task_definition = self.ecs.describe_task_definition(
            taskDefinition=self.name
        ).get("taskDefinition")
        container = task_definition.get("containerDefinitions")[0]

        self.assertEqual(["FARGATE"], task_definition.get("requiresCompatibilities"))
        self.assertEqual("awsvpc", task_definition.get("networkMode"))
        self.assertEqual(
            "public.ecr.aws/docker/library/mysql:8.4", container.get("image")
        )
        self.assertEqual(
            {"DB_USERNAME", "MYSQL_PWD"},
            {secret.get("name") for secret in container.get("secrets")},
        )

    def test_deployment_task_execution_role_policies(self) -> None:
        """
        Test that the ECS task's execution role can pull its image, write logs and read the database credentials.
        """
        role_name = f"{self.name}-task-execution-role"
        self.assertTrue(IAM.iam_role_exists(role_name=role_name))

        policies = self.iam.list_attached_role_policies(RoleName=role_name).get(
            "AttachedPolicies"
        )
        self.assertEqual(
            {"AmazonECSTaskExecutionRolePolicy", f"{self.name}-secret-access"},
            {policy.get("PolicyName") for policy in policies},
        )

    def test_github_deploy_role_trusts_main_branch(self) -> None:
        """
        Test that only the saints-xctf-database repository's main branch can assume the GitHub Actions deploy role.
        """
        role_name = "saints-xctf-database-github-deploy"
        role = self.iam.get_role(RoleName=role_name).get("Role")
        condition = (
            role.get("AssumeRolePolicyDocument").get("Statement")[0].get("Condition")
        )

        self.assertEqual(
            "repo:AJarombek/saints-xctf-database:ref:refs/heads/main",
            condition.get("StringEquals").get(
                "token.actions.githubusercontent.com:sub"
            ),
        )
        self.assertTrue(
            IAM.iam_policy_attached_to_role(role_name=role_name, policy_name=role_name)
        )

    def test_deployment_security_group_in_vpc(self) -> None:
        """
        Test that the ECS task's security group is in the application VPC, which the database is in.
        """
        security_group = SecurityGroup.get_security_group(f"{self.name}-sg")
        vpc = VPC.get_vpc("application-vpc")
        self.assertEqual(vpc.get("VpcId"), security_group.get("VpcId"))

    def test_saints_xctf_database_deployments_s3_bucket_exists(self) -> None:
        """
        Test if a saints-xctf-database-deployments S3 bucket exists
        """
        bucket_name = "saints-xctf-database-deployments"
        s3_bucket = self.s3.list_objects(Bucket=self.bucket_name)
        self.assertTrue(s3_bucket.get("Name") == self.bucket_name)

    def test_saints_xctf_database_deployments_s3_bucket_public_access(self) -> None:
        """
        Test whether the public access configuration for a saints-xctf-database-deployments S3 bucket is correct
        """
        public_access_block = self.s3.get_public_access_block(Bucket=self.bucket_name)
        config = public_access_block.get("PublicAccessBlockConfiguration")
        self.assertTrue(config.get("BlockPublicAcls"))
        self.assertTrue(config.get("IgnorePublicAcls"))
        self.assertTrue(config.get("BlockPublicPolicy"))
        self.assertTrue(config.get("RestrictPublicBuckets"))
