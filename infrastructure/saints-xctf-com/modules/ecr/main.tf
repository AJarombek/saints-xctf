/**
 * Docker image repositories in Elastic Container Registry for the SaintsXCTF application.
 * A version always stays the same image.  Only the "latest" tag can move.
 * Author: Andrew Jarombek
 * Date: 7/13/2020
 */

resource "aws_ecr_repository" "saints-xctf-web-base-repository" {
  name                 = "saints-xctf-web-base"
  image_tag_mutability = "IMMUTABLE_WITH_EXCLUSION"

  image_tag_mutability_exclusion_filter {
    filter      = "latest"
    filter_type = "WILDCARD"
  }

  image_scanning_configuration {
    scan_on_push = true
  }

  tags = {
    Name        = "saints-xctf-web-base-container-repository"
    Application = "saints-xctf"
    Environment = "all"
  }
}

resource "aws_ecr_repository" "saints-xctf-web-nginx-repository" {
  name                 = "saints-xctf-web-nginx"
  image_tag_mutability = "IMMUTABLE_WITH_EXCLUSION"

  image_tag_mutability_exclusion_filter {
    filter      = "latest"
    filter_type = "WILDCARD"
  }

  image_scanning_configuration {
    scan_on_push = true
  }

  tags = {
    Name        = "saints-xctf-web-nginx-container-repository"
    Application = "saints-xctf"
    Environment = "production"
  }
}
