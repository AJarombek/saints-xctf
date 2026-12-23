/**
 * ECS infrastructure for running a SQL script against the SaintsXCTF production database.  Each deployment is a one-off
 * Fargate task that downloads the script from a presigned S3 URL and runs it with the MySQL client.
 * Author: Andrew Jarombek
 * Date: 12/22/2026
 */

locals {
  name = "saints-xctf-database-deployment"
}

#-------------------
# Existing Resources
#-------------------

data "aws_vpc" "application-vpc" {
  tags = {
    Name = "application-vpc"
  }
}

data "aws_db_instance" "saints-xctf-mysql-database" {
  db_instance_identifier = "saints-xctf-mysql-database-prod"
}

data "aws_secretsmanager_secret" "saints-xctf-rds-secret" {
  name = "saints-xctf-rds-prod-secret"
}

#--------------------------------------
# SaintsXCTF Database Deployment Task
#--------------------------------------

resource "aws_ecs_cluster" "database-deployment" {
  name = local.name

  tags = {
    Name        = local.name
    Environment = "PROD"
    Application = "saints-xctf"
  }
}

resource "aws_cloudwatch_log_group" "database-deployment" {
  name              = "/ecs/${local.name}"
  retention_in_days = 30
}

resource "aws_ecs_task_definition" "database-deployment" {
  family                   = local.name
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = "256"
  memory                   = "512"
  execution_role_arn       = aws_iam_role.task-execution.arn

  container_definitions = jsonencode([
    {
      name       = "mysql"
      image      = "public.ecr.aws/docker/library/mysql:8.4"
      essential  = true
      entryPoint = ["sh", "-c"]

      # SCRIPT_URL is set per deployment by the GitHub Actions workflow.  MYSQL_PWD is read by the mysql client.
      command = [
        "curl --fail --silent --show-error --output /tmp/script.sql \"$SCRIPT_URL\" && mysql --host=\"$DB_HOST\" --user=\"$DB_USERNAME\" --database=saintsxctf --ssl-mode=REQUIRED --table -vvv < /tmp/script.sql"
      ]

      environment = [
        {
          name  = "DB_HOST"
          value = data.aws_db_instance.saints-xctf-mysql-database.address
        }
      ]

      secrets = [
        {
          name      = "DB_USERNAME"
          valueFrom = "${data.aws_secretsmanager_secret.saints-xctf-rds-secret.arn}:username::"
        },
        {
          name      = "MYSQL_PWD"
          valueFrom = "${data.aws_secretsmanager_secret.saints-xctf-rds-secret.arn}:password::"
        }
      ]

      logConfiguration = {
        logDriver = "awslogs"
        options = {
          awslogs-group         = aws_cloudwatch_log_group.database-deployment.name
          awslogs-region        = "us-east-1"
          awslogs-stream-prefix = "deployment"
        }
      }
    }
  ])

  tags = {
    Name        = local.name
    Environment = "PROD"
    Application = "saints-xctf"
  }
}

# The task only makes outbound connections: to pull its image, download the script, and connect to the database, whose
# security group allows MySQL traffic from the VPC.
resource "aws_security_group" "database-deployment" {
  name        = "${local.name}-sg"
  description = "SaintsXCTF database deployment ECS task"
  vpc_id      = data.aws_vpc.application-vpc.id

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name        = "${local.name}-sg"
    Environment = "PROD"
    Application = "saints-xctf"
  }
}

#---------------------------
# Task Execution IAM Role
#---------------------------

resource "aws_iam_role" "task-execution" {
  name                 = "${local.name}-task-execution-role"
  permissions_boundary = var.permissions_boundary_arn

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect    = "Allow"
        Principal = { Service = "ecs-tasks.amazonaws.com" }
        Action    = "sts:AssumeRole"
      }
    ]
  })

  tags = {
    Name        = "${local.name}-task-execution-role"
    Environment = "PROD"
    Application = "saints-xctf"
  }
}

resource "aws_iam_role_policy_attachment" "task-execution" {
  role       = aws_iam_role.task-execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

# ECS reads the database credentials into the container's environment, so they never pass through GitHub.
resource "aws_iam_policy" "task-execution-secret" {
  name        = "${local.name}-secret-access"
  description = "Read the SaintsXCTF database credentials for the database deployment ECS task"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = "secretsmanager:GetSecretValue"
        Resource = data.aws_secretsmanager_secret.saints-xctf-rds-secret.arn
      }
    ]
  })
}

resource "aws_iam_role_policy_attachment" "task-execution-secret" {
  role       = aws_iam_role.task-execution.name
  policy_arn = aws_iam_policy.task-execution-secret.arn
}
