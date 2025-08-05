#!/bin/bash

# SAM Deployment Script for Forms Admin UI
# This script deploys the infrastructure and uploads the application files

set -e

# Configuration
STACK_NAME="forms-admin-ui"
ENVIRONMENT="dev"
BUCKET_PREFIX="forms-admin-ui"
REGION="us-east-1"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}🚀 Starting SAM deployment for Forms Admin UI${NC}"

# Check if SAM CLI is installed
if ! command -v sam &> /dev/null; then
    echo -e "${RED}❌ SAM CLI is not installed. Please install it first.${NC}"
    echo "Visit: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/serverless-sam-cli-install.html"
    exit 1
fi

# Check if AWS CLI is configured
if ! aws sts get-caller-identity &> /dev/null; then
    echo -e "${RED}❌ AWS CLI is not configured. Please run 'aws configure' first.${NC}"
    exit 1
fi

echo -e "${YELLOW}📦 Building SAM application...${NC}"

# Build the SAM application
sam build

echo -e "${YELLOW}🚀 Deploying infrastructure...${NC}"

# Deploy the SAM application
sam deploy \
    --stack-name "$STACK_NAME" \
    --parameter-overrides \
        BucketName="$BUCKET_PREFIX" \
        Environment="$ENVIRONMENT" \
    --capabilities CAPABILITY_IAM \
    --region "$REGION" \
    --confirm-changeset

echo -e "${YELLOW}📤 Uploading application files...${NC}"

# Get the bucket name from CloudFormation outputs
BUCKET_NAME=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --region "$REGION" \
    --query 'Stacks[0].Outputs[?OutputKey==`BucketName`].OutputValue' \
    --output text)

DISTRIBUTION_ID=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --region "$REGION" \
    --query 'Stacks[0].Outputs[?OutputKey==`DistributionId`].OutputValue' \
    --output text)

if [ -z "$BUCKET_NAME" ]; then
    echo -e "${RED}❌ Could not retrieve bucket name from stack outputs${NC}"
    exit 1
fi

echo -e "${GREEN}📁 Uploading to bucket: $BUCKET_NAME${NC}"

# Upload application files
aws s3 sync . s3://"$BUCKET_NAME" \
    --exclude "*.sh" \
    --exclude "*.yaml" \
    --exclude "*.json" \
    --exclude "*.md" \
    --exclude "deployment/*" \
    --exclude ".aws-sam/*" \
    --exclude "node_modules/*" \
    --cache-control "max-age=31536000"

# Set shorter cache for HTML files
aws s3 cp index.html s3://"$BUCKET_NAME"/index.html \
    --cache-control "max-age=300"

echo -e "${YELLOW}🔄 Invalidating CloudFront cache...${NC}"

# Invalidate CloudFront cache
aws cloudfront create-invalidation \
    --distribution-id "$DISTRIBUTION_ID" \
    --paths "/*" \
    --region "$REGION"

# Get the website URL
WEBSITE_URL=$(aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --region "$REGION" \
    --query 'Stacks[0].Outputs[?OutputKey==`WebsiteURL`].OutputValue' \
    --output text)

echo -e "${GREEN}✅ Deployment completed successfully!${NC}"
echo -e "${GREEN}🌐 Website URL: $WEBSITE_URL${NC}"
echo -e "${YELLOW}📝 Note: CloudFront distribution may take a few minutes to fully propagate.${NC}"

# Display useful information
echo -e "\n${YELLOW}📊 Stack Information:${NC}"
echo "Stack Name: $STACK_NAME"
echo "Bucket Name: $BUCKET_NAME"
echo "Distribution ID: $DISTRIBUTION_ID"
echo "Region: $REGION"

echo -e "\n${YELLOW}🔧 Useful Commands:${NC}"
echo "View stack: aws cloudformation describe-stacks --stack-name $STACK_NAME"
echo "Delete stack: sam delete --stack-name $STACK_NAME"
echo "View logs: sam logs --stack-name $STACK_NAME"