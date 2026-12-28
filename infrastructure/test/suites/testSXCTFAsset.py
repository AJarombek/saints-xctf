"""
Unit tests for the asset.saintsxctf.com S3 bucket
Author: Andrew Jarombek
Date: 7/3/2020
"""

from typing import TYPE_CHECKING
import unittest
import os

import boto3

if TYPE_CHECKING:
    from mypy_boto3_cloudfront import CloudFrontClient
    from mypy_boto3_s3 import S3Client

try:
    prod_env = os.environ["TEST_ENV"] == "prod"
except KeyError:
    prod_env = True

BUCKET_NAMES = ["asset.saintsxctf.com", "uasset.saintsxctf.com"]


class TestSXCTFAsset(unittest.TestCase):
    def setUp(self) -> None:
        """
        Perform set-up logic before executing any unit tests
        """
        self.s3: S3Client = boto3.client("s3")
        self.cloudfront: CloudFrontClient = boto3.client("cloudfront")
        self.prod_env = prod_env

    def test_s3_bucket_exists(self) -> None:
        """
        Test if the asset.saintsxctf.com and uasset.saintsxctf.com S3 buckets exist
        """
        for bucket_name in BUCKET_NAMES:
            with self.subTest(bucket_name):
                s3_bucket = self.s3.list_objects(Bucket=bucket_name)
                self.assertEqual(bucket_name, s3_bucket.get("Name"))

    def test_s3_bucket_public_access(self) -> None:
        """
        Test whether the public access configuration for each S3 bucket is correct
        """
        for bucket_name in BUCKET_NAMES:
            with self.subTest(bucket_name):
                public_access_block = self.s3.get_public_access_block(
                    Bucket=bucket_name
                )
                config = public_access_block.get("PublicAccessBlockConfiguration")
                self.assertTrue(config.get("BlockPublicAcls"))
                self.assertTrue(config.get("IgnorePublicAcls"))
                self.assertTrue(config.get("BlockPublicPolicy"))
                self.assertTrue(config.get("RestrictPublicBuckets"))

    def test_s3_bucket_objects_correct(self) -> None:
        """
        Test if the S3 bucket for asset.saintsxctf.com contains the proper objects
        """
        contents = self.s3.list_objects(Bucket="asset.saintsxctf.com").get("Contents")
        self.assertTrue(
            all(
                [
                    len(contents) == 13,
                    contents[0].get("Key") == "amazon-app-store.png",
                    contents[1].get("Key") == "app-store.png",
                    contents[2].get("Key") == "ben-f.jpg",
                    contents[3].get("Key") == "evan-g.jpg",
                    contents[4].get("Key") == "google-play-store.svg",
                    contents[5].get("Key") == "joe-s.jpg",
                    contents[6].get("Key") == "lisa-g.jpg",
                    contents[7].get("Key") == "mens-background.jpg",
                    contents[8].get("Key") == "saintsxctf-vid.mp4",
                    contents[9].get("Key") == "saintsxctf.png",
                    contents[10].get("Key") == "thomas-c.jpg",
                    contents[11].get("Key") == "trevor-b.jpg",
                    contents[12].get("Key") == "womens-background.jpg",
                ]
            )
        )

    def test_s3_bucket_cloudfront_distributed(self) -> None:
        """
        Ensure that each S3 bucket is distributed with CloudFront as expected
        """
        distributions = self.cloudfront.list_distributions()
        dist_list = distributions.get("DistributionList").get("Items")

        for bucket_name in BUCKET_NAMES:
            with self.subTest(bucket_name):
                dists = [
                    item
                    for item in dist_list
                    if item.get("Aliases").get("Items")[0] == bucket_name
                ]
                self.assertEqual(1, len(dists))
                dist = dists[0]

                self.assertEqual("Deployed", dist["Status"])

                methods = dist["DefaultCacheBehavior"]["AllowedMethods"]
                self.assertEqual(3, methods["Quantity"])
                self.assertEqual(["HEAD", "GET", "OPTIONS"], methods["Items"])
                self.assertEqual(3, methods["CachedMethods"]["Quantity"])
                self.assertEqual(
                    ["HEAD", "GET", "OPTIONS"], methods["CachedMethods"]["Items"]
                )

                self.assertEqual(
                    "none", dist["Restrictions"]["GeoRestriction"]["RestrictionType"]
                )
                self.assertEqual("HTTP2", dist["HttpVersion"])
                self.assertEqual(
                    "TLSv1.2_2021", dist["ViewerCertificate"]["MinimumProtocolVersion"]
                )
