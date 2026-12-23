"""
Functions which represent Unit tests for the RDS instances and database backups
Author: Andrew Jarombek
Date: 3/5/2019
"""

import unittest
import os

import boto3

try:
    prod_env = os.environ["TEST_ENV"] == "prod"
except KeyError:
    prod_env = True


class TestDatabase(unittest.TestCase):
    def setUp(self) -> None:
        """
        Perform set-up logic before executing any unit tests
        """
        self.rds = boto3.client("rds")
        self.ec2 = boto3.resource("ec2")
        self.s3 = boto3.client("s3")

        # Get the infrastructure environment to test (from an environment variable)
        self.prod_env = prod_env

        if self.prod_env:
            self.rds_instance = self.get_rds("saints-xctf-mysql-database-prod")
        else:
            self.rds_instance = self.get_rds("saints-xctf-mysql-database-dev")

    def get_rds(self, db_id: str) -> dict:
        """
        Retrieve an RDS instance with a specific ID from AWS
        :param db_id: The identifier (name) of the RDS instance
        :return: An object representing metadata about an RDS database
        """
        prod_db_result = self.rds.describe_db_instances(DBInstanceIdentifier=db_id)
        return prod_db_result.get("DBInstances")[0]

    @unittest.skipIf(not prod_env, "Development RDS instance not running.")
    def test_rds_running(self) -> None:
        """
        Make sure that an RDS instance is running
        """
        status = self.rds_instance.get("DBInstanceStatus")
        self.assertTrue(status == "available")

    @unittest.skipIf(not prod_env, "Development RDS instance not running.")
    def test_rds_engine_as_expected(self) -> None:
        """
        Determine if the engine and version of an RDS database is as expected
        """
        rds_engine = self.rds_instance.get("Engine")
        rds_version = self.rds_instance.get("EngineVersion")
        self.assertEqual(rds_engine, "mysql")
        self.assertTrue(rds_version.startswith("8.4."), rds_version)

    @unittest.skipIf(not prod_env, "Development RDS instance not running.")
    def test_rds_parameter_group(self) -> None:
        """
        The database uses the parameter group that makes it refuse connections without TLS
        """
        groups = self.rds_instance.get("DBParameterGroups")
        self.assertEqual(
            ["saints-xctf-mysql-prod"],
            [group.get("DBParameterGroupName") for group in groups],
        )

    @unittest.skipIf(not prod_env, "Development RDS instance not running.")
    def test_rds_in_proper_subnets(self) -> None:
        """
        Confirm that RDS is highly available across multiple subnets
        """
        filters = [
            {
                "Name": "tag:Name",
                "Values": [
                    "saints-xctf-com-cassiah-private-subnet",
                    "saints-xctf-com-carolined-private-subnet",
                    "application-teddy-private-subnet",
                ],
            }
        ]

        subnets = list(self.ec2.subnets.filter(Filters=filters))
        subnets = [subnet.id for subnet in subnets]

        rds_subnets_data = self.rds_instance.get("DBSubnetGroup").get("Subnets")

        rds_subnets = []
        for subnet in rds_subnets_data:
            rds_subnets.append(subnet.get("SubnetIdentifier"))

        self.assertTrue(len(subnets) == len(rds_subnets))
        self.assertTrue(all((rds_subnet in subnets) for rds_subnet in rds_subnets))

    @unittest.skipIf(not prod_env, "Development RDS instance not running.")
    def test_rds_has_standby(self) -> None:
        """
        Confirm that the database has a standby in another availability zone
        """
        self.assertTrue(self.rds_instance.get("MultiAZ"))

    @unittest.skipIf(not prod_env, "Development RDS instance not running.")
    def test_rds_encrypted(self) -> None:
        """
        Confirm that the storage of the database is encrypted.  Its backups are too, then
        """
        self.assertTrue(self.rds_instance.get("StorageEncrypted"))

    @unittest.skipIf(not prod_env, "Development RDS instance not running.")
    def test_rds_backups_retained(self) -> None:
        """
        Confirm that RDS keeps its daily backups for two weeks
        """
        self.assertEqual(self.rds_instance.get("BackupRetentionPeriod"), 14)

    @unittest.skipIf(not prod_env, "Development RDS instance not running.")
    def test_rds_access_limited_to_security_groups(self) -> None:
        """
        Confirm that only other security groups can reach the database, and not whole address ranges
        """
        group_ids = [
            group.get("VpcSecurityGroupId")
            for group in self.rds_instance.get("VpcSecurityGroups")
        ]

        for group in self.ec2.security_groups.filter(GroupIds=group_ids):
            for permission in group.ip_permissions:
                self.assertEqual(permission.get("IpRanges"), [])
                self.assertEqual(permission.get("Ipv6Ranges"), [])
                self.assertNotEqual(permission.get("UserIdGroupPairs"), [])

    @unittest.skipIf(not prod_env, "S3 database backup not setup in development.")
    def test_s3_backup_bucket_exists(self) -> None:
        """
        Test if an S3 bucket for database backups exists
        """
        if self.prod_env:
            bucket_name = "saints-xctf-db-backups-prod"
        else:
            bucket_name = "saints-xctf-db-backups-dev"

        s3_bucket = self.s3.list_objects(Bucket=bucket_name)
        self.assertTrue(s3_bucket.get("Name") == bucket_name)
