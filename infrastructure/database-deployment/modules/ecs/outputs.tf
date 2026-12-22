output "cluster_arn" {
  value = aws_ecs_cluster.database-deployment.arn
}

output "task_definition_family" {
  value = aws_ecs_task_definition.database-deployment.family
}

output "task_execution_role_arn" {
  value = aws_iam_role.task-execution.arn
}

output "log_group_name" {
  value = aws_cloudwatch_log_group.database-deployment.name
}
