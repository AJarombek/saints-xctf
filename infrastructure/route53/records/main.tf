/**
 * DNS records that say who can send email and create certificates for saintsxctf.com.
 * Author: Andrew Jarombek
 * Date: 12/22/2026
 */

provider "aws" {
  region = "us-east-1"
}

terraform {
  required_version = "~> 1.17.3"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  backend "s3" {
    bucket  = "andrew-jarombek-terraform-state"
    encrypt = true
    key     = "saints-xctf-infrastructure/route53/records"
    region  = "us-east-1"
  }
}

data "aws_route53_zone" "saintsxctf" {
  name = "saintsxctf.com."
}

# The application sends its emails from jarombek.com, so no server may send email as saintsxctf.com.
resource "aws_route53_record" "spf" {
  zone_id = data.aws_route53_zone.saintsxctf.zone_id
  name    = "saintsxctf.com."
  type    = "TXT"
  ttl     = 3600
  records = ["v=spf1 -all"]
}

resource "aws_route53_record" "dmarc" {
  zone_id = data.aws_route53_zone.saintsxctf.zone_id
  name    = "_dmarc.saintsxctf.com."
  type    = "TXT"
  ttl     = 3600
  records = ["v=DMARC1; p=reject; sp=reject; adkim=s; aspf=s"]
}

# All certificates come from AWS Certificate Manager.
resource "aws_route53_record" "caa" {
  zone_id = data.aws_route53_zone.saintsxctf.zone_id
  name    = "saintsxctf.com."
  type    = "CAA"
  ttl     = 3600
  records = ["0 issue \"amazon.com\""]
}
