/**
 * IAM role that the saints-xctf-database repository's GitHub Actions workflow assumes with OIDC to deploy SQL scripts.
 * Author: Andrew Jarombek
 * Date: 9/17/2020
 */

data "aws_caller_identity" "current" {}

locals {
  account_id = data.aws_caller_identity.current.account_id
  name       = "saints-xctf-database-github-deploy"

  # The GitHub OIDC provider was created manually in the AWS console.
  github_oidc_provider_arn = "arn:aws:iam::${local.account_id}:oidc-provider/token.actions.githubusercontent.com"
}

resource "aws_iam_role" "github-deploy" {
  name                 = local.name
  permissions_boundary = var.permissions_boundary_arn

  # Only workflow runs on the main branch can deploy to the production database.
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          Federated = local.github_oidc_provider_arn
        }
        Action = "sts:AssumeRoleWithWebIdentity"
        Condition = {
          StringEquals = {
            "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
            "token.actions.githubusercontent.com:sub" = "repo:AJarombek/saints-xctf-database:ref:refs/heads/main"
          }
        }
      }
    ]
  })

  tags = {
    Name        = local.name
    Environment = "PROD"
    Application = "saints-xctf"
  }
}

resource "aws_iam_policy" "github-deploy" {
  name        = local.name
  description = "Upload a SQL script and run it with the SaintsXCTF database deployment ECS task"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        # GetObject lets the workflow presign the URL that the task downloads the script from.
        Effect   = "Allow"
        Action   = ["s3:PutObject", "s3:GetObject"]
        Resource = "${var.bucket_arn}/prod/*"
      },
      {
        Effect   = "Allow"
        Action   = "ecs:RunTask"
        Resource = "arn:aws:ecs:us-east-1:${local.account_id}:task-definition/${var.task_definition_family}:*"
        Condition = {
          ArnEquals = { "ecs:cluster" = var.cluster_arn }
        }
      },
      {
        Effect   = "Allow"
        Action   = "ecs:DescribeTasks"
        Resource = "arn:aws:ecs:us-east-1:${local.account_id}:task/${element(split("/", var.cluster_arn), 1)}/*"
      },
      {
        Effect   = "Allow"
        Action   = "iam:PassRole"
        Resource = var.task_execution_role_arn
        Condition = {
          StringEquals = { "iam:PassedToService" = "ecs-tasks.amazonaws.com" }
        }
      },
      {
        Effect   = "Allow"
        Action   = "logs:GetLogEvents"
        Resource = "arn:aws:logs:us-east-1:${local.account_id}:log-group:${var.log_group_name}:log-stream:*"
      },
      {
        # The workflow looks up the task's subnets and security group by name.
        Effect   = "Allow"
        Action   = ["ec2:DescribeSubnets", "ec2:DescribeSecurityGroups"]
        Resource = "*"
      }
    ]
  })
}

resource "aws_iam_role_policy_attachment" "github-deploy" {
  role       = aws_iam_role.github-deploy.name
  policy_arn = aws_iam_policy.github-deploy.arn
}
