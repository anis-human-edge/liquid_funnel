terraform {
  required_version = ">= 1.5"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 4.0"
    }
  }

  backend "s3" {
    bucket = "liquid-terraform-state"
    key    = "prod/terraform.tfstate"
    region = "us-east-1"
  }
}

provider "aws" {
  region = var.aws_region
}

provider "cloudflare" {
  api_token = var.cloudflare_api_token
}

# --- Variables ---

variable "aws_region" {
  default = "us-east-1"
}

variable "environment" {
  default = "production"
}

variable "cloudflare_api_token" {
  type      = string
  sensitive = true
}

variable "cloudflare_account_id" {
  type = string
}

variable "db_password" {
  type      = string
  sensitive = true
}

# --- VPC ---

resource "aws_vpc" "main" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  enable_dns_support   = true

  tags = {
    Name        = "liquid-${var.environment}"
    Environment = var.environment
  }
}

resource "aws_subnet" "private_a" {
  vpc_id            = aws_vpc.main.id
  cidr_block        = "10.0.1.0/24"
  availability_zone = "${var.aws_region}a"

  tags = { Name = "liquid-private-a" }
}

resource "aws_subnet" "private_b" {
  vpc_id            = aws_vpc.main.id
  cidr_block        = "10.0.2.0/24"
  availability_zone = "${var.aws_region}b"

  tags = { Name = "liquid-private-b" }
}

resource "aws_subnet" "public_a" {
  vpc_id                  = aws_vpc.main.id
  cidr_block              = "10.0.10.0/24"
  availability_zone       = "${var.aws_region}a"
  map_public_ip_on_launch = true

  tags = { Name = "liquid-public-a" }
}

# --- RDS PostgreSQL ---

resource "aws_db_subnet_group" "main" {
  name       = "liquid-db-${var.environment}"
  subnet_ids = [aws_subnet.private_a.id, aws_subnet.private_b.id]
}

resource "aws_db_instance" "postgres" {
  identifier        = "liquid-${var.environment}"
  engine            = "postgres"
  engine_version    = "16"
  instance_class    = "db.r6g.large"
  allocated_storage = 50

  db_name  = "liquid"
  username = "liquid"
  password = var.db_password

  db_subnet_group_name   = aws_db_subnet_group.main.name
  multi_az               = true
  storage_encrypted      = true
  backup_retention_period = 7

  tags = {
    Name        = "liquid-postgres-${var.environment}"
    Environment = var.environment
  }
}

# --- ElastiCache Redis ---

resource "aws_elasticache_subnet_group" "main" {
  name       = "liquid-redis-${var.environment}"
  subnet_ids = [aws_subnet.private_a.id, aws_subnet.private_b.id]
}

resource "aws_elasticache_cluster" "redis" {
  cluster_id           = "liquid-${var.environment}"
  engine               = "redis"
  engine_version       = "7.0"
  node_type            = "cache.r6g.large"
  num_cache_nodes      = 1
  parameter_group_name = "default.redis7"
  subnet_group_name    = aws_elasticache_subnet_group.main.name

  tags = {
    Name        = "liquid-redis-${var.environment}"
    Environment = var.environment
  }
}

# --- ECS Cluster ---

resource "aws_ecs_cluster" "main" {
  name = "liquid-${var.environment}"

  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}

# --- Cloudflare KV Namespaces ---

resource "cloudflare_workers_kv_namespace" "variants" {
  account_id = var.cloudflare_account_id
  title      = "liquid-variants-${var.environment}"
}

resource "cloudflare_workers_kv_namespace" "slugs" {
  account_id = var.cloudflare_account_id
  title      = "liquid-slugs-${var.environment}"
}

# --- Outputs ---

output "vpc_id" {
  value = aws_vpc.main.id
}

output "rds_endpoint" {
  value = aws_db_instance.postgres.endpoint
}

output "redis_endpoint" {
  value = aws_elasticache_cluster.redis.cache_nodes[0].address
}

output "ecs_cluster_name" {
  value = aws_ecs_cluster.main.name
}

output "kv_variants_id" {
  value = cloudflare_workers_kv_namespace.variants.id
}

output "kv_slugs_id" {
  value = cloudflare_workers_kv_namespace.slugs.id
}
