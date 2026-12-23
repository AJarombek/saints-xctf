### Overview

IAM roles that GitHub Actions workflows assume with OIDC. Apply this stack by hand. It isn't part of the deploy workflow,
so no workflow can change its own permissions.

### Resources

| Role                           | Used by                 | Who can assume it                                     | Access                                   |
|--------------------------------|-------------------------|-------------------------------------------------------|------------------------------------------|
| `saints-xctf-github-tests`     | AWS tests               | Pull requests from this repository, and `main`        | Read the configuration of resources      |
| `saints-xctf-github-images`    | API image builds        | `main`                                                | Push the two API images to ECR           |
| `saints-xctf-github-terraform` | Infrastructure deploys  | The `production` environment (`main`, with approval)  | Terraform state and the deployed stacks  |

### Permissions Boundary

`saints-xctf-github-application-boundary` is the most that an application role can do. The roles in the `ecs`,
`database-client-ecs` and `database-deployment` stacks have it, and `saints-xctf-github-terraform` can only create a role
or add permissions to one that has it. Roles in the other stacks are applied by hand and don't need it.

- **An application role needs more access:** add it to the boundary and apply this stack, then deploy the role.
- **A new stack joins the deploy workflow:** set `permissions_boundary` on its roles, and add what they use to the
  boundary first.

Apply it in this order the first time:

1. Create the boundary, and let deployments set it on roles:

   ```bash
   terraform apply -target=aws_iam_policy.application_boundary -target=aws_iam_policy.terraform_services
   ```

2. Deploy `ecs` and `database-deployment`, and `database-client-ecs` if it's running, so that their roles have the
   boundary.
3. Require the boundary with a full `terraform apply`.

### Usage

```bash
terraform init
terraform plan
terraform apply
```

