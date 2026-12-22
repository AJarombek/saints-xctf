# Database Client ECS Infrastructure

This directory contains Terraform infrastructure for running PhpMyAdmin as an ECS service for adhoc MySQL database administration.

## Overview

The service is designed for adhoc access only and should not be kept running continuously.

## Architecture

- **ECS Cluster**: `saints-xctf-database-client`
- **ECS Service**: Running PhpMyAdmin container
- **Load Balancer**: Application Load Balancer (ALB) with HTTPS support
- **DNS**: `db.saintsxctf.com`
- **Container**: `phpmyadmin`, pinned to a version
- **Resources**: 256 CPU, 512 MB memory (minimal tier for adhoc use)

## Security

- HTTPS/TLS required (HTTP redirects to HTTPS)
- ALB security group restricts access via configurable CIDR block
- `db_client_access_cidr` has no default, and only accepts a block of 256 addresses or fewer
- The client only connects to the production database, and MySQL asks for a username and password

## Usage

### Deploy

Allow only your own address:

```bash
cd database-client-ecs
terraform init
export TF_VAR_db_client_access_cidr="$(curl -s https://checkip.amazonaws.com)/32"
terraform plan
terraform apply
```

To use the GitHub Actions workflow instead, set the `DB_CLIENT_ACCESS_CIDR` secret on the `production` environment first.
It is a secret because the workflow's logs are public.

### Access the Service

Once deployed, navigate to: `https://db.saintsxctf.com`

### Destroy

When finished with database administration:

```bash
terraform destroy
```

## Configuration

Environment variables for PhpMyAdmin:
- `PMA_HOST` - Hostname of the production database

See [PhpMyAdmin documentation](https://docs.phpmyadmin.net/en/latest/) for additional configuration options.

## Terraform State

State is stored in S3 bucket:
- Bucket: `andrew-jarombek-terraform-state`
- Key: `saints-xctf-infrastructure/database-client-ecs`
- Region: `us-east-1`
