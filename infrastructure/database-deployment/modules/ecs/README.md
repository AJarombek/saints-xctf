### Overview

Module for the ECS Fargate task that runs a SQL script against the SaintsXCTF production database.

### Files

| Filename     | Description                                                                                   |
|--------------|-----------------------------------------------------------------------------------------------|
| `main.tf`    | ECS cluster, task definition, log group, security group and the task's execution role.        |
| `var.tf`     | ARN of the policy that limits what the task's execution role can do.                          |
| `outputs.tf` | Values the GitHub Actions IAM role's policy needs.                                            |
