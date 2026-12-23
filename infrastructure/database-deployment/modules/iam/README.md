### Overview

Module for the IAM role the `saints-xctf-database` repository's GitHub Actions workflow assumes with OIDC.  Only runs
on the `main` branch can assume it.

### Files

| Filename  | Description                                                                         |
|-----------|-------------------------------------------------------------------------------------|
| `main.tf` | IAM role and policy for uploading a SQL script and running the ECS task.            |
| `var.tf`  | ARNs and names of the S3 bucket, ECS resources and permissions boundary.            |
