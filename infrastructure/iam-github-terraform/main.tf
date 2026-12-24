/**
 * IAM roles for GitHub Actions.  This stack is applied by hand, so that no workflow can change its own permissions.
 * Author: Andrew Jarombek
 * Date: 6/23/2026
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
    key     = "saints-xctf-infrastructure/iam-github-terraform"
    region  = "us-east-1"
  }
}

data "aws_caller_identity" "current" {}

# Created manually in the AWS console.
data "aws_iam_openid_connect_provider" "github" {
  url = "https://token.actions.githubusercontent.com"
}

locals {
  account_id = data.aws_caller_identity.current.account_id

  # GitHub immutable subject: owner and repository IDs, so a recreated repository with the same name can't assume a role.
  repository = "repo:AJarombek@12420525/saints-xctf@1507511278"

  # The workflow runs that can assume each role.
  subjects = {
    tests     = ["${local.repository}:pull_request", "${local.repository}:ref:refs/heads/main"]
    images    = ["${local.repository}:ref:refs/heads/main"]
    terraform = ["${local.repository}:environment:production"]
  }
}

data "aws_iam_policy_document" "github_trust" {
  for_each = local.subjects

  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = [data.aws_iam_openid_connect_provider.github.arn]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = each.value
    }
  }
}

#------------------------------------
# Role for the AWS tests (read only)
#------------------------------------

resource "aws_iam_role" "github_tests" {
  name               = "saints-xctf-github-tests"
  description        = "Read the configuration of AWS resources in tests that run on GitHub Actions"
  assume_role_policy = data.aws_iam_policy_document.github_trust["tests"].json
}

resource "aws_iam_role_policy" "github_tests" {
  name = "read-configuration"
  role = aws_iam_role.github_tests.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "acm:DescribeCertificate",
          "acm:ListCertificates",
          "apigateway:GET",
          "autoscaling:Describe*",
          "cloudfront:Get*",
          "cloudfront:List*",
          "ec2:Describe*",
          "ecr:DescribeImages",
          "ecr:DescribeRepositories",
          "ecs:Describe*",
          "ecs:List*",
          "elasticloadbalancing:Describe*",
          "events:DescribeRule",
          "events:List*",
          "iam:GetInstanceProfile",
          "iam:GetRole",
          "iam:ListAttachedRolePolicies",
          "lambda:GetFunction",
          "lambda:GetFunctionConfiguration",
          "lambda:GetProvisionedConcurrencyConfig",
          "lambda:List*",
          "logs:DescribeLogGroups",
          "rds:Describe*",
          "route53:Get*",
          "route53:List*",
          "s3:GetBucketPolicy",
          "s3:GetBucketPublicAccessBlock",
          "s3:ListBucket",
          "secretsmanager:DescribeSecret",
          "synthetics:Describe*",
          "synthetics:GetCanary"
        ]
        Resource = "*"
      }
    ]
  })
}

#----------------------------------
# Role for pushing the API's images
#----------------------------------

resource "aws_iam_role" "github_images" {
  name               = "saints-xctf-github-images"
  description        = "Push Docker images of the API from GitHub Actions"
  assume_role_policy = data.aws_iam_policy_document.github_trust["images"].json
}

resource "aws_iam_role_policy" "github_images" {
  name = "push-images"
  role = aws_iam_role.github_images.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = "ecr:GetAuthorizationToken"
        Resource = "*"
      },
      {
        Effect = "Allow"
        Action = [
          "ecr:BatchCheckLayerAvailability",
          "ecr:BatchGetImage",
          "ecr:CompleteLayerUpload",
          "ecr:GetDownloadUrlForLayer",
          "ecr:InitiateLayerUpload",
          "ecr:PutImage",
          "ecr:UploadLayerPart"
        ]
        Resource = [
          "arn:aws:ecr:us-east-1:${local.account_id}:repository/saints-xctf-api-flask",
          "arn:aws:ecr:us-east-1:${local.account_id}:repository/saints-xctf-api-nginx"
        ]
      }
    ]
  })
}

#--------------------------------------------------
# Boundary for the roles that deployments manage
#--------------------------------------------------

# The most that an application role can do.  It covers what the roles in the ecs, database-client-ecs and
# database-deployment stacks use, so add to it by hand before one of them needs more.
resource "aws_iam_policy" "application_boundary" {
  name        = "saints-xctf-github-application-boundary"
  description = "Permissions boundary for the application roles that GitHub Actions deploys"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      # ECS task execution roles: the same access as the AmazonECSTaskExecutionRolePolicy managed policy.
      {
        Effect = "Allow"
        Action = [
          "ecr:BatchCheckLayerAvailability",
          "ecr:BatchGetImage",
          "ecr:GetAuthorizationToken",
          "ecr:GetDownloadUrlForLayer",
          "logs:CreateLogStream",
          "logs:PutLogEvents"
        ]
        Resource = "*"
      },
      # The API and the database deployment task.
      {
        Effect   = "Allow"
        Action   = "secretsmanager:GetSecretValue"
        Resource = "arn:aws:secretsmanager:us-east-1:${local.account_id}:secret:saints-xctf-rds-prod-secret-*"
      },
      # The API.
      {
        Effect   = "Allow"
        Action   = "rds:DescribeDBInstances"
        Resource = "arn:aws:rds:us-east-1:${local.account_id}:db:saints-xctf-mysql-database-prod"
      },
      {
        Effect   = "Allow"
        Action   = "lambda:InvokeFunction"
        Resource = "arn:aws:lambda:us-east-1:${local.account_id}:function:SaintsXCTF*EmailPROD"
      },
      # The role that deploys SQL scripts from the saints-xctf-database repository.
      {
        Effect   = "Allow"
        Action   = ["s3:GetObject", "s3:PutObject"]
        Resource = "arn:aws:s3:::saints-xctf-database-deployments/prod/*"
      },
      {
        Effect = "Allow"
        Action = ["ecs:DescribeTasks", "ecs:RunTask"]
        Resource = [
          "arn:aws:ecs:us-east-1:${local.account_id}:task/saints-xctf-database-deployment/*",
          "arn:aws:ecs:us-east-1:${local.account_id}:task-definition/saints-xctf-database-deployment:*"
        ]
      },
      {
        Effect   = "Allow"
        Action   = "iam:PassRole"
        Resource = "arn:aws:iam::${local.account_id}:role/saints-xctf-database-deployment-task-execution-role"
        Condition = {
          StringEquals = { "iam:PassedToService" = "ecs-tasks.amazonaws.com" }
        }
      },
      {
        Effect   = "Allow"
        Action   = "logs:GetLogEvents"
        Resource = "arn:aws:logs:us-east-1:${local.account_id}:log-group:/ecs/saints-xctf-database-deployment:log-stream:*"
      },
      {
        Effect   = "Allow"
        Action   = ["ec2:DescribeSecurityGroups", "ec2:DescribeSubnets"]
        Resource = "*"
      }
    ]
  })
}

#------------------------------------
# Role for deployments with Terraform
#------------------------------------

resource "aws_iam_role" "github_terraform" {
  name               = "saints-xctf-github-terraform"
  assume_role_policy = data.aws_iam_policy_document.github_trust["terraform"].json
}

resource "aws_iam_policy" "terraform_backend" {
  name        = "saints-xctf-terraform-backend-access"
  description = "Permissions for Terraform S3 state and DynamoDB lock table"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "s3:GetObject",
          "s3:PutObject"
        ]
        Resource = [
          "arn:aws:s3:::andrew-jarombek-terraform-state/saints-xctf/*",
          "arn:aws:s3:::andrew-jarombek-terraform-state/saints-xctf-infrastructure/*"
        ]
      },
      {
        Effect   = "Allow"
        Action   = "s3:ListBucket"
        Resource = "arn:aws:s3:::andrew-jarombek-terraform-state"
      },
      {
        Effect = "Allow"
        Action = [
          "dynamodb:GetItem",
          "dynamodb:PutItem",
          "dynamodb:DeleteItem",
          "dynamodb:UpdateItem"
        ]
        Resource = "arn:aws:dynamodb:us-east-1:${local.account_id}:table/terraform-locks"
      }
    ]
  })
}

resource "aws_iam_policy" "terraform_services" {
  name        = "saints-xctf-github-terraform-services-admin"
  description = "Service-scoped admin permissions for GitHub Actions Terraform"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "iam:Get*",
          "iam:List*"
        ]
        Resource = "*"
      },
      {
        Effect = "Allow"
        Action = [
          "iam:CreateRole",
          "iam:UpdateRole",
          "iam:DeleteRole",
          "iam:TagRole",
          "iam:UntagRole",
          "iam:PassRole",
          "iam:CreatePolicy",
          "iam:CreatePolicyVersion",
          "iam:DeletePolicyVersion",
          "iam:DeletePolicy",
          "iam:TagPolicy",
          "iam:UntagPolicy",
          "iam:AttachRolePolicy",
          "iam:DetachRolePolicy",
          "iam:PutRolePermissionsBoundary",
          "iam:CreateServiceLinkedRole"
        ]
        Resource = [
          "arn:aws:iam::${local.account_id}:role/saints*",
          "arn:aws:iam::${local.account_id}:role/ecsSaintsXCTF*",
          "arn:aws:iam::${local.account_id}:role/ecsDatabaseClient*",
          "arn:aws:iam::${local.account_id}:policy/saints*",
          "arn:aws:iam::${local.account_id}:role/aws-service-role/*"
        ]
      },
      # These roles and policies, which include the boundary, are only changed by hand.
      {
        Effect = "Deny"
        NotAction = [
          "iam:Get*",
          "iam:List*"
        ]
        Resource = [
          "arn:aws:iam::${local.account_id}:role/saints-xctf-github-*",
          "arn:aws:iam::${local.account_id}:policy/saints-xctf-github-*",
          "arn:aws:iam::${local.account_id}:policy/saints-xctf-terraform-backend-access"
        ]
      },
      {
        Effect = "Allow"
        Action = [
          "acm:Describe*",
          "acm:Get*",
          "acm:List*",
          "ec2:AuthorizeSecurityGroup*",
          "ec2:CreateSecurityGroup",
          "ec2:CreateTags",
          "ec2:DeleteSecurityGroup",
          "ec2:DeleteTags",
          "ec2:Describe*",
          "ec2:ModifySecurityGroupRules",
          "ec2:RevokeSecurityGroup*",
          "ec2:UpdateSecurityGroupRuleDescriptions*",
          "ecs:*",
          "elasticloadbalancing:*",
          "logs:CreateLogGroup",
          "logs:DeleteLogGroup",
          "logs:DeleteRetentionPolicy",
          "logs:Describe*",
          "logs:List*",
          "logs:PutRetentionPolicy",
          "logs:TagResource",
          "logs:UntagResource",
          "rds:Describe*",
          "rds:List*",
          "route53:ChangeResourceRecordSets",
          "route53:Get*",
          "route53:List*",
          "secretsmanager:DescribeSecret",
          "secretsmanager:GetResourcePolicy"
        ]
        Resource = "*"
      },
      {
        Effect   = "Allow"
        Action   = "s3:*"
        Resource = "arn:aws:s3:::saints-xctf-database-deployment*"
      }
    ]
  })
}

resource "aws_iam_role_policy_attachment" "github_terraform_backend" {
  role       = aws_iam_role.github_terraform.name
  policy_arn = aws_iam_policy.terraform_backend.arn
}

resource "aws_iam_role_policy_attachment" "github_terraform_services" {
  role       = aws_iam_role.github_terraform.name
  policy_arn = aws_iam_policy.terraform_services.arn
}

# Require the boundary on each role that a deployment creates or adds permissions to.  Apply this after the application
# roles have the boundary (see README.md).  Detaching a policy doesn't need the boundary, so that a stack that was
# deployed without it can still be destroyed.
resource "aws_iam_role_policy" "require_application_boundary" {
  name = "require-application-boundary"
  role = aws_iam_role.github_terraform.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Deny"
        Action = [
          "iam:AttachRolePolicy",
          "iam:CreateRole",
          "iam:PutRolePermissionsBoundary",
          "iam:PutRolePolicy"
        ]
        Resource = "*"
        Condition = {
          StringNotEquals = {
            "iam:PermissionsBoundary" = aws_iam_policy.application_boundary.arn
          }
        }
      },
      {
        Effect   = "Deny"
        Action   = "iam:DeleteRolePermissionsBoundary"
        Resource = "*"
      }
    ]
  })
}
