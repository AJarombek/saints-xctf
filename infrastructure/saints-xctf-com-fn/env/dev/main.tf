/**
 * Infrastructure for the SaintsXCTF API Gateway endpoints and Lambda functions in the DEV environment.
 * Author: Andrew Jarombek
 * Date: 5/24/2020
 */

provider "aws" {
  region = "us-east-1"
}

terraform {
  required_version = ">= 1.14.5"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  backend "s3" {
    bucket  = "andrew-jarombek-terraform-state"
    encrypt = true
    key     = "saints-xctf-infrastructure/saints-xctf-com-fn/env/dev"
    region  = "us-east-1"
  }
}

module "email-lambda" {
  source = "../../modules/email-lambda"
  prod   = false
}

module "uasset-lambda" {
  source = "../../modules/uasset-lambda"
  prod   = false
}

module "api-gateway" {
  source = "../../modules/api-gateway"
  prod   = false

  enable-xray-tracing = true

  email-report-lambda-name                  = module.email-lambda.report-function-name
  email-report-lambda-invoke-arn            = module.email-lambda.report-invoke-arn
  uasset-user-signed-url-lambda-name        = module.uasset-lambda.uasset-signed-url-user-function-name
  uasset-user-signed-url-lambda-invoke-arn  = module.uasset-lambda.uasset-signed-url-user-function-invoke-arn
  uasset-group-signed-url-lambda-name       = module.uasset-lambda.uasset-signed-url-group-function-name
  uasset-group-signed-url-lambda-invoke-arn = module.uasset-lambda.uasset-signed-url-group-function-invoke-arn
}
