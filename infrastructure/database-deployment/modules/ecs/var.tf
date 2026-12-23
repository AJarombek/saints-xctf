/**
 * Input variables for the ECS task that deploys SQL scripts.
 * Author: Andrew Jarombek
 * Date: 12/23/2026
 */

variable "permissions_boundary_arn" {
  description = "ARN of the policy that limits what the role can do"
  type        = string
}
