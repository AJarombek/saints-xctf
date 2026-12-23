/**
 * Docker image repositories in Elastic Container Registry for the SaintsXCTF API application.
 * A version always stays the same image.  Only the "latest" tag can move.
 * Author: Andrew Jarombek
 * Date: 7/13/2020
 */

resource "aws_ecr_repository" "saints-xctf-api-flask-repository" {
  name                 = "saints-xctf-api-flask"
  image_tag_mutability = "IMMUTABLE_WITH_EXCLUSION"

  image_tag_mutability_exclusion_filter {
    filter      = "latest"
    filter_type = "WILDCARD"
  }

  image_scanning_configuration {
    scan_on_push = true
  }

  tags = {
    Name        = "saints-xctf-api-flask-container-repository"
    Application = "saints-xctf"
    Environment = "all"
  }
}

resource "aws_ecr_repository" "saints-xctf-api-nginx-repository" {
  name                 = "saints-xctf-api-nginx"
  image_tag_mutability = "IMMUTABLE_WITH_EXCLUSION"

  image_tag_mutability_exclusion_filter {
    filter      = "latest"
    filter_type = "WILDCARD"
  }

  image_scanning_configuration {
    scan_on_push = true
  }

  tags = {
    Name        = "saints-xctf-api-nginx-container-repository"
    Application = "saints-xctf"
    Environment = "all"
  }
}
