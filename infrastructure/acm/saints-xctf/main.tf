/**
 * ACM certificates for the SaintsXCTF Application
 * Author: Andrew Jarombek
 * Date: 2/26/2019
 */

provider "aws" {
  region = "us-east-1"
}

terraform {
  required_version = "~> 1.14.5"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  backend "s3" {
    bucket  = "andrew-jarombek-terraform-state"
    encrypt = true
    key     = "saints-xctf-infrastructure/acm/saints-xctf"
    region  = "us-east-1"
  }
}

locals {
  terraform_tag = "saints-xctf-infrastructure/acm/saints-xctf"
}

#--------------------------
# New AWS Resources for ACM
#--------------------------

module "saints-xctf-acm-certificate" {
  source = "../../modules/acm-certificate"

  # Mandatory arguments
  name              = "saints-xctf-acm-certificate"
  route53_zone_name = "saintsxctf.com."
  acm_domain_name   = "saintsxctf.com"

  # Optional arguments
  route53_zone_private = false

  tags = {
    Name        = "saints-xctf-acm-certificate"
    Application = "saints-xctf"
    Environment = "production"
    Terraform   = local.terraform_tag
  }
}

module "saints-xctf-wildcard-acm-certificate" {
  source = "../../modules/acm-certificate"

  # Mandatory arguments
  name              = "saints-xctf-wildcard-acm-certificate"
  route53_zone_name = "saintsxctf.com."
  acm_domain_name   = "*.saintsxctf.com"

  # Optional arguments
  route53_zone_private = false

  tags = {
    Name        = "saints-xctf-wildcard-acm-certificate"
    Application = "saints-xctf"
    Environment = "all"
    Terraform   = local.terraform_tag
  }
}