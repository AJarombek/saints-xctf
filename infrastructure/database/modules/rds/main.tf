/**
 * Infrastructure for the MySQL saintsxctf database
 * Author: Andrew Jarombek
 * Date: 12/3/2018
 */

locals {
  env                   = var.prod ? "prod" : "dev"
  backups_retained_days = var.prod ? 14 : 0
  db_identifier         = "saints-xctf-mysql-database-${local.env}"

  # The database client adds its own rule, because it only exists while it's in use.
  clients = var.prod ? {
    "API"                 = "saintsxctf-ecs-sg"
    "token function"      = "saints-xctf-auth-token-lambda-security-prod"
    "database deployment" = "saints-xctf-database-deployment-sg"
  } : {}
}

#----------------------------------
# Existing SaintsXCTF VPC Resources
#----------------------------------

data "aws_vpc" "application-vpc" {
  tags = {
    Name = "application-vpc"
  }
}

data "aws_subnet" "application-vpc-private-subnet-0" {
  tags = {
    Name = "saints-xctf-com-cassiah-private-subnet"
  }
}

data "aws_subnet" "application-vpc-private-subnet-1" {
  tags = {
    Name = "saints-xctf-com-carolined-private-subnet"
  }
}

data "aws_subnet" "application-vpc-private-subnet-2" {
  tags = {
    Name = "application-teddy-private-subnet"
  }
}

#------------------------------------
# SaintsXCTF MySQL Database Resources
#------------------------------------

/* Only the services in 'local.clients' can reach the database. */
resource "aws_security_group" "saints-xctf-database-security" {
  name        = "saints-xctf-database-security-${local.env}"
  description = "Allow incoming traffic to the MySQL port"
  vpc_id      = data.aws_vpc.application-vpc.id

  tags = {
    Name        = "saints-xctf-database-security-${local.env}"
    Environment = upper(local.env)
    Application = "saints-xctf"
    Terraform   = var.terraform_tag
  }
}

data "aws_security_group" "clients" {
  for_each = local.clients
  name     = each.value
  vpc_id   = data.aws_vpc.application-vpc.id
}

resource "aws_vpc_security_group_ingress_rule" "clients" {
  for_each                     = local.clients
  security_group_id            = aws_security_group.saints-xctf-database-security.id
  description                  = "MySQL from the ${each.key}"
  ip_protocol                  = "tcp"
  from_port                    = 3306
  to_port                      = 3306
  referenced_security_group_id = data.aws_security_group.clients[each.key].id
}

/* Refuse connections without TLS.  A database starts to use its parameter group after its next restart. */
resource "aws_db_parameter_group" "saints-xctf-mysql-database" {
  name        = "saints-xctf-mysql-${local.env}"
  family      = "mysql8.4"
  description = "Settings of the SaintsXCTF ${upper(local.env)} database"

  parameter {
    name  = "require_secure_transport"
    value = "1"
  }

  tags = {
    Name        = "saints-xctf-mysql-${local.env}"
    Environment = upper(local.env)
    Application = "saints-xctf"
    Terraform   = var.terraform_tag
  }
}

resource "aws_db_instance" "saints-xctf-mysql-database" {
  identifier     = local.db_identifier
  instance_class = "db.t3.micro"
  engine         = "mysql"
  engine_version = "8.4.10"

  parameter_group_name = aws_db_parameter_group.saints-xctf-mysql-database.name

  allocated_storage       = 5
  backup_retention_period = local.backups_retained_days
  storage_type            = "gp2"
  storage_encrypted       = true
  backup_window           = "07:00-08:00"

  # When updating, wait for the maintenance window
  apply_immediately         = false
  maintenance_window        = "Mon:04:00-Mon:07:00"
  final_snapshot_identifier = "saintsxctf-${local.env}"

  db_name  = "saintsxctf"
  username = var.username
  password = var.password
  port     = 3306

  # Allow resources to access the DB instance via IAM policies instead of usernames/passwords.
  # IAM authentication is not available on small instance sizes.
  iam_database_authentication_enabled = true

  vpc_security_group_ids = [aws_security_group.saints-xctf-database-security.id]
  db_subnet_group_name   = aws_db_subnet_group.saints-xctf-mysql-database-subnet.name
  publicly_accessible    = false

  # Enables HA for the database instance
  multi_az = true

  deletion_protection = true
  skip_final_snapshot = false

  lifecycle {
    # AWS installs minor versions during the maintenance window.
    ignore_changes = [engine_version]

    # Fail instead of replacing the database, for example because of a different username.
    prevent_destroy = true
  }

  tags = {
    Name        = "saints-xctf-mysql-${local.env}-database"
    Environment = upper(local.env)
    Application = "saints-xctf"
    Terraform   = var.terraform_tag
  }
}

/*
 * The subnets to use for a highly available database.  The zone of the first one, us-east-1e, can't run new databases of
 * this size, so the database and its standby are in the zones of the other two.
 */
resource "aws_db_subnet_group" "saints-xctf-mysql-database-subnet" {
  subnet_ids = [
    data.aws_subnet.application-vpc-private-subnet-0.id,
    data.aws_subnet.application-vpc-private-subnet-1.id,
    data.aws_subnet.application-vpc-private-subnet-2.id
  ]

  tags = {
    Name        = "saints-xctf-mysql-${local.env}-database-subnets"
    Environment = upper(local.env)
    Application = "saints-xctf"
    Terraform   = var.terraform_tag
  }
}

data "aws_sns_topic" "alert-email" {
  name = "alert-email-topic"
}

/* An alarm is set up in case the database is running out of storage space.  This will signal an upgrade is needed. */
resource "aws_cloudwatch_metric_alarm" "saints-xctf-mysql-database-storage-low-alarm" {
  alarm_name        = "saints-xctf-mysql-${local.env}-database-storage-low-alarm"
  alarm_description = "The SaintsXCTF MySQL Database in ${upper(local.env)} has less than 1 GB of free storage"
  alarm_actions     = [data.aws_sns_topic.alert-email.arn]

  metric_name         = "FreeStorageSpace"
  namespace           = "AWS/RDS"
  comparison_operator = "LessThanThreshold"

  # The number of periods where data is compared to the threshold
  evaluation_periods = 2

  # The number of seconds that the statistic is applied
  period    = 300
  statistic = "Average"

  # The value that trips the alarm, in bytes
  threshold = 1024 * 1024 * 1024

  dimensions = {
    DBInstanceIdentifier = local.db_identifier
  }
}
