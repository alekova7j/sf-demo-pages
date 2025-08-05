#!/bin/bash

# AWS S3 Deployment Script for Forms Admin UI
# Make sure to configure your AWS credentials before running this script

# Configuration
BUCKET_NAME="your-forms-admin-ui-bucket"
CLOUDFRONT_DISTRIBUTION_ID="your-cloudfront-distribution-id"
BUILD_DIR="./dist"

echo "Starting deployment to S3..."

# Upload files to S3
aws s3 sync $BUILD_DIR s3://$BUCKET_NAME --delete --cache-control "max-age=31536000"

# Set cache control for HTML files (shorter cache)
aws s3 cp $BUILD_DIR/index.html s3://$BUCKET_NAME/index.html --cache-control "max-age=300"

echo "Files uploaded to S3 successfully!"

# Invalidate CloudFront cache
echo "Invalidating CloudFront cache..."
aws cloudfront create-invalidation --distribution-id $CLOUDFRONT_DISTRIBUTION_ID --paths "/*"

echo "Deployment completed successfully!"
echo "Your application should be available at your CloudFront domain shortly."
