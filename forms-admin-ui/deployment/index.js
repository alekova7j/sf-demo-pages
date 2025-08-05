const AWS = require('aws-sdk');
const https = require('https');
const url = require('url');

const s3 = new AWS.S3();
const cloudfront = new AWS.CloudFront();

exports.handler = async (event, context) => {
    console.log('Event:', JSON.stringify(event, null, 2));

    const { RequestType, ResourceProperties, ResponseURL, StackId, RequestId, LogicalResourceId } = event;
    const { BucketName, DistributionId } = ResourceProperties;

    let responseStatus = 'SUCCESS';
    let responseData = {};

    try {
        if (RequestType === 'Create' || RequestType === 'Update') {
            console.log('Processing Create/Update request');

            // Upload default files if they don't exist
            await ensureDefaultFiles(BucketName);
            console.log('Default files ensured');

            // Invalidate CloudFront cache
            await invalidateCloudFront(DistributionId);
            console.log('CloudFront cache invalidated');

            responseData = {
                Message: 'Deployment completed successfully',
                BucketName: BucketName,
                DistributionId: DistributionId
            };

        } else if (RequestType === 'Delete') {
            console.log('Processing Delete request');

            // Clean up bucket contents before deletion
            await emptyBucket(BucketName);
            console.log('Bucket emptied');

            responseData = {
                Message: 'Cleanup completed successfully'
            };
        }

    } catch (error) {
        console.error('Error:', error);
        responseStatus = 'FAILED';
        responseData = {
            Message: error.message || 'Unknown error occurred'
        };
    }

    // Send response to CloudFormation
    await sendResponse(event, context, responseStatus, responseData);
};

async function sendResponse(event, context, responseStatus, responseData) {
    const responseBody = JSON.stringify({
        Status: responseStatus,
        Reason: `See the details in CloudWatch Log Stream: ${context.logStreamName}`,
        PhysicalResourceId: event.PhysicalResourceId || context.logStreamName,
        StackId: event.StackId,
        RequestId: event.RequestId,
        LogicalResourceId: event.LogicalResourceId,
        Data: responseData
    });

    console.log('Response body:', responseBody);

    const parsedUrl = url.parse(event.ResponseURL);
    const options = {
        hostname: parsedUrl.hostname,
        port: 443,
        path: parsedUrl.path,
        method: 'PUT',
        headers: {
            'content-type': '',
            'content-length': responseBody.length
        }
    };

    return new Promise((resolve, reject) => {
        const request = https.request(options, (response) => {
            console.log('Status code:', response.statusCode);
            console.log('Status message:', response.statusMessage);
            resolve();
        });

        request.on('error', (error) => {
            console.error('Error sending response:', error);
            reject(error);
        });

        request.write(responseBody);
        request.end();
    });
}

async function ensureDefaultFiles(bucketName) {
    const defaultFiles = [
        {
            Key: 'index.html',
            Body: `<!DOCTYPE html>
<html>
<head>
    <title>Forms Admin UI - Deployment Pending</title>
    <style>
        body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
        .container { max-width: 600px; margin: 0 auto; }
        .status { color: #f39c12; }
    </style>
</head>
<body>
    <div class="container">
        <h1>Forms Admin UI</h1>
        <p class="status">Deployment in progress...</p>
        <p>Please upload your application files to complete the deployment.</p>
    </div>
</body>
</html>`,
            ContentType: 'text/html'
        }
    ];

    for (const file of defaultFiles) {
        try {
            // Check if file already exists
            await s3.headObject({
                Bucket: bucketName,
                Key: file.Key
            }).promise();

            console.log(`File ${file.Key} already exists, skipping...`);
        } catch (error) {
            if (error.code === 'NotFound') {
                // File doesn't exist, upload default
                await s3.putObject({
                    Bucket: bucketName,
                    Key: file.Key,
                    Body: file.Body,
                    ContentType: file.ContentType,
                    CacheControl: 'max-age=300'
                }).promise();

                console.log(`Uploaded default ${file.Key}`);
            } else {
                throw error;
            }
        }
    }
}

async function invalidateCloudFront(distributionId) {
    const params = {
        DistributionId: distributionId,
        InvalidationBatch: {
            Paths: {
                Quantity: 1,
                Items: ['/*']
            },
            CallerReference: `deployment-${Date.now()}`
        }
    };

    const result = await cloudfront.createInvalidation(params).promise();
    console.log('CloudFront invalidation created:', result.Invalidation.Id);
}

async function emptyBucket(bucketName) {
    try {
        const objects = await s3.listObjectsV2({ Bucket: bucketName }).promise();

        if (objects.Contents.length > 0) {
            const deleteParams = {
                Bucket: bucketName,
                Delete: {
                    Objects: objects.Contents.map(obj => ({ Key: obj.Key }))
                }
            };

            await s3.deleteObjects(deleteParams).promise();
            console.log(`Deleted ${objects.Contents.length} objects from bucket`);
        }
    } catch (error) {
        console.log('Error emptying bucket (may not exist):', error.message);
    }
}