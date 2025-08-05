# Design Document

## Overview

The Forms Admin UI is a React-based single-page application that provides a secure administrative interface for viewing published forms. The application will be built using modern web technologies and deployed to AWS CloudFront for global distribution. The design emphasizes simplicity, security, and efficient data presentation.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    A[User Browser] --> B[AWS CloudFront]
    B --> C[S3 Static Website]
    C --> D[HTML/CSS/JS SPA]
    D --> E[Forms Management API]
    
    subgraph "AWS Infrastructure"
        B
        C
    end
    
    subgraph "SPA Structure"
        D --> F[auth.js - Authentication]
        D --> G[forms.js - API Service]
        D --> H[ui.js - DOM Manipulation]
        D --> I[index.html - Main Page]
    end
```

### Technology Stack

- **Frontend**: Vanilla HTML, CSS, and JavaScript (ES6+)
- **HTTP Client**: Fetch API for API communication
- **UI Styling**: Custom CSS with modern CSS Grid/Flexbox
- **Build Tool**: Simple bundling or direct file serving
- **Hosting**: AWS S3 + CloudFront
- **Authentication**: Bearer token (hardcoded)

## Components and Interfaces

### Core Files and Modules

#### 1. index.html
- Main HTML structure with "Show Forms" button, table and detail view containers
- Includes all necessary CSS and JavaScript files
- Contains hardcoded bearer token and configuration
- Initial state shows enabled "Show Forms" button without auto-loading data

#### 2. styles.css
- CSS styling for table, buttons, and layout
- Responsive design with CSS Grid/Flexbox
- Loading states and error message styling

#### 3. app.js (Main Application Logic)
- Application initialization and state management
- View switching between list and detail views
- Event handlers for user interactions including "Show Forms" button click
- Manages on-demand form loading instead of automatic loading

#### 4. forms.js (Forms Service)
- API communication with forms-management-api
- Data fetching and error handling
- Response parsing and validation

#### 5. ui.js (UI Utilities)
- DOM manipulation helpers
- Table rendering and row selection
- Loading states and error display functions
- "Show Forms" button state management and click handling

### Service Layer

#### 1. FormsService (forms.js)
```javascript
// Configuration constants
const API_BASE_URL = 'https://your-cloudfront-domain.cloudfront.net';
const API_TOKEN = 'your-hardcoded-x-api-token-here';
const ORG_ID = 'your-org-id-here';

class FormsService {
  constructor() {
    this.baseUrl = API_BASE_URL;
    this.token = API_TOKEN;
    this.orgId = ORG_ID;
  }

  async getPublishedForms() {
    // GET /form-schemas?org_id={orgId}&status=published
    // Returns paginated response with form objects
  }

  async getFormById(formId, version) {
    // GET /form-schema/{formId}/{version}
    // Returns detailed form object
  }

  getAuthHeaders() {
    return {
      'x-api-token': this.token,
      'Content-Type': 'application/json'
    };
  }
}
```

### API Integration

#### Forms Management API Endpoints

**GET /form-schemas**
- Query Parameters:
  - `org_id`: Organization identifier (hardcoded)
  - `status`: Filter by status (set to "published")
  - `limit`: Maximum number of items to return (optional, default 20)
  - `offset`: Number of items to skip (optional, default 0)
- Headers:
  - `x-api-token: {token}`
- Response: Paginated response with form schema objects
```javascript
{
  "items": [FormSchema...],
  "pagination": {
    "total": 150,
    "limit": 20,
    "offset": 0,
    "currentPage": 1,
    "hasMore": true
  }
}
```

**GET /form-schema/{form_id}/{version}**
- Path Parameters:
  - `form_id`: Unique identifier for the form
  - `version`: Version number of the form schema
- Headers:
  - `x-api-token: {token}`
- Response: Complete form schema object wrapped in success response
```javascript
{
  "data": FormSchema,
  "timestamp": "2024-01-15T10:30:00Z",
  "requestId": "req-123..."
}
```

## User Interaction Flow

### Initial Application State
1. **Application loads** - Shows empty table with enabled "Show Forms" button
2. **No automatic API calls** - Forms are not fetched until user action
3. **Clean interface** - Table headers visible but no data rows

### Form Loading Flow
1. **User clicks "Show Forms"** - Triggers form fetching process
2. **Button disabled** - Prevents multiple simultaneous requests
3. **Loading indicator** - Shows spinner/loading state
4. **API call** - Fetches forms from /form-schemas endpoint
5. **Results display** - Populates table with form data
6. **Button re-enabled** - Allows refresh functionality

### Error Handling Flow
1. **API failure** - Shows error message with retry option
2. **Empty results** - Displays "no forms found" message
3. **Network issues** - Provides user-friendly error with retry button

## Data Models

### Data Structures

#### FormSchema Object
```javascript
// Expected form object structure from API
const formSchema = {
  id: 'string',
  descriptor: 'string',  // Form Description
  author: 'string',
  published: 'string',   // Publication date/status
  orgId: 'string',
  formStatus: 'published', // 'published' | 'draft' | 'archived'
  schema: {
    // Complete form schema structure
    title: 'string',
    description: 'string',
    fields: [], // Array of form field objects
    metadata: {} // Additional metadata
  }
};
```

### Application State (Global Variables)
```javascript
// Global application state
let appState = {
  forms: [],           // Array of form objects
  selectedForm: null,  // Currently selected form object
  loading: false,      // Loading state boolean
  error: null,         // Error message string
  currentView: 'list'  // 'list' | 'detail'
};
```

## Error Handling

### Error Types
1. **Authentication Errors**: Invalid or expired bearer token
2. **Network Errors**: API unavailable or timeout
3. **Data Errors**: Invalid response format or missing data
4. **Application Errors**: Component rendering or state management issues

### Error Handling Strategy
- Global error boundary for unhandled React errors
- Service-level error handling with typed error responses
- User-friendly error messages with retry options
- Fallback UI states for error conditions

### Error Display
- Toast notifications for transient errors
- Inline error messages for form validation
- Full-page error states for critical failures
- Loading states to prevent user confusion

## Testing Strategy

### Testing Strategy

#### Manual Testing
- Browser-based testing of user interactions
- Cross-browser compatibility testing
- Mobile responsiveness testing
- API integration testing with real endpoints

#### Automated Testing (Optional)
- Simple JavaScript unit tests for utility functions
- API mocking for development and testing
- Basic end-to-end testing with browser automation

### Test Scenarios
1. **Happy Path**: Click "Show Forms" button, load forms, select row, view details
2. **Authentication**: Handle invalid token scenarios when "Show Forms" is clicked
3. **Empty State**: Display when no forms are available after clicking "Show Forms"
4. **Error Handling**: Network failures and API errors on button click
5. **Loading States**: Proper loading indicators during form fetching
6. **Button States**: "Show Forms" button enabled on load, disabled during loading

## Deployment Architecture

### AWS Infrastructure
- **S3 Bucket**: Static website hosting for SPA assets
- **CloudFront Distribution**: Global CDN for fast content delivery
- **Route 53** (optional): Custom domain configuration
- **IAM Roles**: Minimal permissions for deployment

### Build and Deploy Process
1. Minify CSS and JavaScript files (optional)
2. Upload HTML, CSS, and JS files directly to S3 bucket
3. Invalidate CloudFront cache
4. Verify deployment health

### Configuration Management
- Environment-specific configuration files
- Hardcoded values for org_id and bearer token
- API endpoint configuration per environment

## Security Considerations

### Authentication
- Bearer token stored as application constant
- Token included in all API requests
- No client-side token storage or management

### Content Security
- HTTPS-only communication
- CloudFront security headers
- No sensitive data in client-side code (except hardcoded token)

### API Security
- CORS configuration for API endpoints
- Request validation and sanitization
- Rate limiting considerations