### Overview

Modules for deploying SQL scripts to the SaintsXCTF production database from GitHub Actions.

### Directories

| Directory Name | Description                                                                              |
|----------------|------------------------------------------------------------------------------------------|
| `ecs`          | ECS cluster, task definition and IAM role for the task that runs a SQL script.          |
| `iam`          | IAM role the `saints-xctf-database` GitHub Actions workflow assumes with OIDC.           |
| `s3`           | S3 bucket that holds deployed SQL scripts.                                               |
