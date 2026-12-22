### Overview

IAM roles that GitHub Actions workflows assume with OIDC. Apply this stack by hand. It isn't part of the deploy workflow,
so no workflow can change its own permissions.

### Resources

| Role                           | Used by                 | Who can assume it                                     | Access                                   |
|--------------------------------|-------------------------|-------------------------------------------------------|------------------------------------------|
| `saints-xctf-github-tests`     | AWS tests               | Pull requests from this repository, and `main`        | Read the configuration of resources      |
| `saints-xctf-github-images`    | API image builds        | `main`                                                | Push the two API images to ECR           |
| `saints-xctf-github-terraform` | Infrastructure deploys  | The `production` environment (`main`, with approval)  | Terraform state and the deployed stacks  |

### Usage

```bash
terraform init
terraform plan
terraform apply
```

