/**
 * IAM roles and policies for the saintsxctf RDS database backup/restore lambda functions
 * Author: Andrew Jarombek
 * Date: 7/19/2020
 */

data "aws_caller_identity" "current" {}

locals {
  account = "us-east-1:${data.aws_caller_identity.current.account_id}"
}

resource "aws_iam_role" "lambda-role" {
  name               = "saints-xctf-rds-backup-lambda-role"
  assume_role_policy = file("${path.module}/role.json")

  tags = {
    Name        = "saints-xctf-rds-backup-lambda-role"
    Environment = "all"
    Application = "saints-xctf"
  }
}

resource "aws_iam_policy" "rds-backup-lambda-policy" {
  name = "rds-backup-lambda-policy"
  path = "/saintsxctf/"
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        # AWS adds a random suffix to the ARN of a secret.
        Effect   = "Allow"
        Action   = "secretsmanager:GetSecretValue"
        Resource = "arn:aws:secretsmanager:${local.account}:secret:saints-xctf-rds-*"
      },
      {
        Effect   = "Allow"
        Action   = ["s3:GetObject", "s3:PutObject"]
        Resource = "arn:aws:s3:::saints-xctf-db-backups-*/backup.sql"
      },
      {
        # The functions run in a VPC.  AWS only supports these actions for all resources.
        Effect = "Allow"
        Action = [
          "ec2:CreateNetworkInterface",
          "ec2:DescribeNetworkInterfaces",
          "ec2:DescribeSubnets",
          "ec2:DeleteNetworkInterface"
        ]
        Resource = "*"
      },
      {
        Effect   = "Allow"
        Action   = ["logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "arn:aws:logs:${local.account}:log-group:/aws/lambda/SaintsXCTFMySQL*"
      }
    ]
  })
}

resource "aws_iam_role_policy_attachment" "lambda-role-policy-attachment" {
  policy_arn = aws_iam_policy.rds-backup-lambda-policy.arn
  role       = aws_iam_role.lambda-role.name
}