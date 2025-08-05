# Forms Admin UI

A single-page application (SPA) for viewing and managing published forms. Built with vanilla HTML, CSS, and JavaScript, designed to be hosted on AWS CloudFront.

## Features

- **Secure Access**: Authentication via x-api-token
- **Forms List**: View published forms in a table format
- **Form Details**: View complete form schema and metadata
- **Responsive Design**: Works on desktop and mobile devices
- **Error Handling**: Comprehensive error handling with user-friendly messages
- **AWS Hosting**: Optimized for S3 + CloudFront deployment

## Configuration

Before using the application, update the configuration in `app.js`:

```javascript
const CONFIG = {
    API_BASE_URL: 'https://your-cloudfront-domain.cloudfront.net',
    API_TOKEN: 'your-hardcoded-x-api-token-here',
    ORG_ID: 'your-org-id-here'
};
```

## Development

### Local Development

1. Update the configuration in `app.js`
2. Start a local server:
   ```bash
   npm run serve
   ```
3. Open http://localhost:8691 in your browser

### Building for Production

```bash
npm run build
```

This will create a `dist/` folder with minified files ready for deployment.

## Deployment

### Option 1: Using SAM (Recommended)

1. Install SAM CLI:
   ```bash
   # macOS
   brew install aws-sam-cli
   
   # Windows
   # Download from: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/serverless-sam-cli-install.html
   ```

2. Configure AWS credentials:
   ```bash
   aws configure
   ```

3. Deploy with SAM:
   ```bash
   chmod +x deploy-sam.sh
   ./deploy-sam.sh
   ```

   Or manually:
   ```bash
   sam build
   sam deploy --guided
   ```

### Option 2: Using the Basic Deployment Script

1. Configure AWS credentials:
   ```bash
   aws configure
   ```

2. Update the deployment script with your bucket name and CloudFront distribution ID:
   ```bash
   # Edit deploy.sh
   BUCKET_NAME="your-forms-admin-ui-bucket"
   CLOUDFRONT_DISTRIBUTION_ID="your-cloudfront-distribution-id"
   ```

3. Deploy:
   ```bash
   npm run deploy
   ```

### Option 3: Using CloudFormation

1. Deploy the infrastructure:
   ```bash
   aws cloudformation create-stack \
     --stack-name forms-admin-ui \
     --template-body file://cloudformation.json \
     --parameters ParameterKey=BucketName,ParameterValue=your-bucket-name
   ```

2. Upload files to the created S3 bucket:
   ```bash
   aws s3 sync dist/ s3://your-bucket-name
   ```

## API Integration

The application integrates with the Forms Management API using these endpoints:

- `GET /form-schemas` - List published forms
- `GET /form-schema/{form_id}/{version}` - Get form details

### Authentication

All API requests include the `x-api-token` header for authentication.

## File Structure

```
forms-admin-ui/
├── index.html              # Main HTML structure
├── styles.css              # CSS styling
├── app.js                  # Main application logic and configuration
├── forms.js                # Forms API service
├── ui.js                   # UI utilities and DOM manipulation
├── deploy.js               # Build and deployment script
├── package.json            # NPM configuration
├── README.md               # This file
├── template.yaml           # SAM template (recommended)
├── samconfig.toml          # SAM configuration
├── deploy-sam.sh           # SAM deployment script
├── deployment/             # Lambda deployment function
│   ├── index.js           # Deployment automation
│   └── package.json       # Lambda dependencies
├── deploy.sh               # Basic deployment script
├── cloudformation.json     # CloudFormation template
└── dist/                   # Built files (generated)
```

## Browser Support

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## Error Handling

The application includes comprehensive error handling for:

- Authentication errors (invalid API token)
- Network errors (connection issues)
- API errors (HTTP status codes)
- Data validation errors
- Unexpected application errors

## Security Considerations

- API token is hardcoded in the application (suitable for internal admin tools)
- All communication uses HTTPS
- No sensitive data is stored client-side beyond the API token
- CORS must be configured on the API server

## Troubleshooting

### Common Issues

1. **"Authentication failed"**: Check that the API_TOKEN in `app.js` is correct
2. **"Unable to connect to API"**: Verify the API_BASE_URL is correct and the API is accessible
3. **"No forms found"**: Check that the ORG_ID is correct and there are published forms for that organization

### Development Tips

- Use browser developer tools to inspect network requests
- Check the console for detailed error messages
- Verify API responses match the expected format

## License

MIT License - see LICENSE file for details.

# Custom Steps

npm install
npm run build
sam build --template template.yaml --manifest package.json
sam validate --template template.yaml
sam deploy --capabilities CAPABILITY_NAMED_IAM

another=0e1bab8c-2f2b-490b-ac0d-ec6d49b25656