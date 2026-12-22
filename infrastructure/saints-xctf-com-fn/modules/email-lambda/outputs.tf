/**
 * Output variables for the AWS Lambda function.
 * Author: Andrew Jarombek
 * Date: 5/24/2020
 */

output "report-function-name" {
  value = local.lambda_functions.report.function_name
}

output "report-invoke-arn" {
  value = [
    for function in aws_lambda_function.email : function.invoke_arn
    if function.function_name == local.lambda_functions.report.function_name
  ][0]
}
