/**
 * Input variables for the IAM role that deploys SQL scripts.
 * Author: Andrew Jarombek
 * Date: 12/22/2026
 */

variable "bucket_arn" {
  description = "ARN of the S3 bucket that holds deployed SQL scripts"
  type        = string
}

variable "cluster_arn" {
  description = "ARN of the ECS cluster that runs database deployment tasks"
  type        = string
}

variable "task_definition_family" {
  description = "Family of the ECS task definition that runs a SQL script"
  type        = string
}

variable "task_execution_role_arn" {
  description = "ARN of the IAM role the ECS task runs with"
  type        = string
}

variable "log_group_name" {
  description = "Name of the CloudWatch log group the ECS task writes to"
  type        = string
}

variable "permissions_boundary_arn" {
  description = "ARN of the policy that limits what the role can do"
  type        = string
}
