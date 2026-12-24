/**
 * Infrastructure for deploying SQL scripts to the SaintsXCTF production database.  A manual GitHub Actions workflow in
 * the saints-xctf-database repository uploads a script to S3, then runs it with a one-off ECS task inside the VPC.
 * Author: Andrew Jarombek
 * Date: 9/17/2020
 */

provider "aws" {
  region = "us-east-1"
}

terraform {
  required_version = "~> 1.17.3"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  backend "s3" {
    bucket  = "andrew-jarombek-terraform-state"
    encrypt = true
    # This configuration used to live in env/all, and its state still does.
    key    = "saints-xctf-infrastructure/database-deployment/env/all"
    region = "us-east-1"
  }
}

# The most that the roles in this stack can do.  Created by hand in iam-github-terraform.
data "aws_iam_policy" "application_boundary" {
  name = "saints-xctf-github-application-boundary"
}

module "s3" {
  source = "./modules/s3"
}

module "ecs" {
  source = "./modules/ecs"

  permissions_boundary_arn = data.aws_iam_policy.application_boundary.arn
}

module "iam" {
  source = "./modules/iam"

  bucket_arn               = module.s3.bucket_arn
  cluster_arn              = module.ecs.cluster_arn
  task_definition_family   = module.ecs.task_definition_family
  task_execution_role_arn  = module.ecs.task_execution_role_arn
  log_group_name           = module.ecs.log_group_name
  permissions_boundary_arn = data.aws_iam_policy.application_boundary.arn
}
