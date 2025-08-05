#!/usr/bin/env node

/**
 * Deployment script for Forms Admin UI
 * This script handles minification and AWS S3 deployment
 */

const fs = require('fs');
const path = require('path');

class Minifier {
    static minifyCSS(css) {
        return css
            .replace(/\/\*[\s\S]*?\*\//g, '') // Remove comments
            .replace(/\s+/g, ' ') // Replace multiple spaces with single space
            .replace(/;\s*}/g, '}') // Remove semicolon before closing brace
            .replace(/\s*{\s*/g, '{') // Remove spaces around opening brace
            .replace(/;\s*/g, ';') // Remove spaces after semicolon
            .replace(/,\s*/g, ',') // Remove spaces after comma
            .trim();
    }

    static minifyJS(js) {
        return js
            .replace(/\/\*[\s\S]*?\*\//g, '') // Remove block comments
            .replace(/\/\/.*$/gm, '') // Remove line comments
            .replace(/\s+/g, ' ') // Replace multiple spaces with single space
            .replace(/;\s*}/g, ';}') // Ensure semicolon before closing brace
            .replace(/\s*{\s*/g, '{') // Remove spaces around opening brace
            .replace(/;\s*/g, ';') // Remove spaces after semicolon
            .replace(/,\s*/g, ',') // Remove spaces after comma
            .trim();
    }
}

class Deployer {
    constructor() {
        this.sourceDir = './';
        this.buildDir = './dist';
        this.files = {
            'index.html': 'index.html',
            'styles.css': 'styles.min.css',
            'app.js': 'app.min.js',
            'forms.js': 'forms.min.js',
            'ui.js': 'ui.min.js'
        };
    }

    async build() {
        console.log('Starting build process...');

        // Create build directory
        if (!fs.existsSync(this.buildDir)) {
            fs.mkdirSync(this.buildDir, { recursive: true });
        }

        // Process each file
        for (const [source, target] of Object.entries(this.files)) {
            await this.processFile(source, target);
        }

        console.log('Build process completed!');
    }

    async processFile(source, target) {
        const sourcePath = path.join(this.sourceDir, source);
        const targetPath = path.join(this.buildDir, target);

        if (!fs.existsSync(sourcePath)) {
            console.warn(`Source file not found: ${sourcePath}`);
            return;
        }

        let content = fs.readFileSync(sourcePath, 'utf8');

        // Apply minification based on file type
        if (source.endsWith('.css')) {
            content = Minifier.minifyCSS(content);
            console.log(`Minified CSS: ${source} -> ${target}`);
        } else if (source.endsWith('.js')) {
            content = Minifier.minifyJS(content);
            console.log(`Minified JS: ${source} -> ${target}`);
        } else if (source.endsWith('.html')) {
            // Update HTML to reference minified files
            content = this.updateHTMLReferences(content);
            console.log(`Updated HTML references: ${source} -> ${target}`);
        }

        fs.writeFileSync(targetPath, content);
    }

    updateHTMLReferences(html) {
        return html
            .replace('styles.css', 'styles.min.css')
            .replace('forms.js', 'forms.min.js')
            .replace('ui.js', 'ui.min.js')
            .replace('app.js', 'app.min.js');
    }

    generateDeploymentScript() {
        const script = `#!/bin/bash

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
`;

        fs.writeFileSync('./deploy.sh', script);
        console.log('Generated deployment script: deploy.sh');
    }

    generateCloudFormationTemplate() {
        const template = {
            AWSTemplateFormatVersion: '2010-09-09',
            Description: 'Forms Admin UI - S3 and CloudFront infrastructure',
            Parameters: {
                BucketName: {
                    Type: 'String',
                    Default: 'forms-admin-ui-bucket',
                    Description: 'Name for the S3 bucket'
                }
            },
            Resources: {
                S3Bucket: {
                    Type: 'AWS::S3::Bucket',
                    Properties: {
                        BucketName: { Ref: 'BucketName' },
                        WebsiteConfiguration: {
                            IndexDocument: 'index.html',
                            ErrorDocument: 'index.html'
                        },
                        PublicAccessBlockConfiguration: {
                            BlockPublicAcls: false,
                            BlockPublicPolicy: false,
                            IgnorePublicAcls: false,
                            RestrictPublicBuckets: false
                        }
                    }
                },
                BucketPolicy: {
                    Type: 'AWS::S3::BucketPolicy',
                    Properties: {
                        Bucket: { Ref: 'S3Bucket' },
                        PolicyDocument: {
                            Statement: [{
                                Effect: 'Allow',
                                Principal: '*',
                                Action: 's3:GetObject',
                                Resource: {
                                    'Fn::Sub': '${S3Bucket}/*'
                                }
                            }]
                        }
                    }
                },
                CloudFrontDistribution: {
                    Type: 'AWS::CloudFront::Distribution',
                    Properties: {
                        DistributionConfig: {
                            Origins: [{
                                Id: 'S3Origin',
                                DomainName: {
                                    'Fn::GetAtt': ['S3Bucket', 'DomainName']
                                },
                                CustomOriginConfig: {
                                    HTTPPort: 80,
                                    HTTPSPort: 443,
                                    OriginProtocolPolicy: 'http-only'
                                }
                            }],
                            Enabled: true,
                            DefaultRootObject: 'index.html',
                            DefaultCacheBehavior: {
                                TargetOriginId: 'S3Origin',
                                ViewerProtocolPolicy: 'redirect-to-https',
                                AllowedMethods: ['GET', 'HEAD'],
                                CachedMethods: ['GET', 'HEAD'],
                                Compress: true,
                                ForwardedValues: {
                                    QueryString: false,
                                    Cookies: { Forward: 'none' }
                                }
                            },
                            CustomErrorResponses: [{
                                ErrorCode: 404,
                                ResponseCode: 200,
                                ResponsePagePath: '/index.html'
                            }]
                        }
                    }
                }
            },
            Outputs: {
                BucketName: {
                    Description: 'Name of the S3 bucket',
                    Value: { Ref: 'S3Bucket' }
                },
                CloudFrontDomain: {
                    Description: 'CloudFront distribution domain',
                    Value: {
                        'Fn::GetAtt': ['CloudFrontDistribution', 'DomainName']
                    }
                }
            }
        };

        fs.writeFileSync('./cloudformation.json', JSON.stringify(template, null, 2));
        console.log('Generated CloudFormation template: cloudformation.json');
    }
}

// Main execution
if (require.main === module) {
    const deployer = new Deployer();
    
    deployer.build()
        .then(() => {
            deployer.generateDeploymentScript();
            deployer.generateCloudFormationTemplate();
            
            console.log('\n=== Deployment Setup Complete ===');
            console.log('1. Built and minified files are in ./dist/');
            console.log('2. Configure AWS credentials');
            console.log('3. Update bucket name and CloudFront ID in deploy.sh');
            console.log('4. Run: chmod +x deploy.sh && ./deploy.sh');
            console.log('5. Or use CloudFormation template: cloudformation.json');
        })
        .catch(error => {
            console.error('Deployment setup failed:', error);
            process.exit(1);
        });
}

module.exports = { Deployer, Minifier };