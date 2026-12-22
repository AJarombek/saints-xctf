variable "db_client_access_cidr" {
  description = "Addresses that can open the database client, such as '203.0.113.7/32' for a single address."
  type        = string
  sensitive   = true

  validation {
    condition     = can(cidrhost(var.db_client_access_cidr, 0)) && try(tonumber(split("/", var.db_client_access_cidr)[1]) >= 24, false)
    error_message = "Provide an IPv4 CIDR block of /24 or smaller. The database client can't be open to everyone."
  }
}
