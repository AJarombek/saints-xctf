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
