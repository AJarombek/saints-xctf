### Overview

A VPC endpoint for Secrets Manager, which lets Lambda functions in the VPC reach it.

This stack used to have Lambda functions that backed up the database to S3.  RDS makes daily backups and keeps them for
two weeks, as configured in the `database` directory.

### Restore a Backup

A restore always creates a new database instance, so it doesn't change the existing one.

```bash
aws rds restore-db-instance-to-point-in-time \
    --source-db-instance-identifier saints-xctf-mysql-database-prod \
    --target-db-instance-identifier saints-xctf-mysql-database-restore \
    --restore-time 2026-12-22T12:00:00Z \
    --db-subnet-group-name <subnet group of the source> \
    --vpc-security-group-ids <security group of the source>
```

### Directories

| Directory Name    | Description                                                                   |
|-------------------|-------------------------------------------------------------------------------|
| `env`             | The stack, which is shared between all environments.                          |
| `modules`         | Terraform module for the VPC endpoint.                                        |
