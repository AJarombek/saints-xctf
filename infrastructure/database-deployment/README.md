### Overview

Infrastructure for deploying SQL scripts to the SaintsXCTF production database.  The **Deploy SQL Script** GitHub
Actions workflow in the `saints-xctf-database` repository uploads a script to the S3 bucket, then runs it with a
one-off ECS Fargate task.  The task runs inside the database's VPC, downloads the script with a presigned URL, and
runs it with the MySQL client.  ECS reads the database credentials from Secrets Manager, so they never reach GitHub.

### Commands

```bash
terraform init
terraform plan
terraform apply
```

### Files

| Filename  | Description                                                                         |
|-----------|-------------------------------------------------------------------------------------|
| `main.tf` | Terraform configuration for the S3 bucket, ECS task and GitHub Actions IAM role.    |
| `modules` | Modules for the S3 bucket, the ECS task and the GitHub Actions IAM role.            |
