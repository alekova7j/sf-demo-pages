// Configuration constants (moved here to avoid loading order issues)
const CONFIG = {
    // For development, we need to solve CORS. Options:
    // 1. Use CORS proxy (may not work with custom headers)
    // 2. Run Chrome with --disable-web-security
    // 3. Deploy to same origin as API
    // 4. Configure API server to allow CORS
    
    // For testing with disabled web security:
    API_BASE_URL: 'https://dc4z2o80680ni.cloudfront.net',
    // Using cors-anywhere proxy (if needed):
    // API_BASE_URL: 'https://cors-anywhere.herokuapp.com/https://dc4z2o80680ni.cloudfront.net',
    API_TOKEN: '37c8c423-bb90-48b4-ade1-81606cf801ed',
    ORG_ID: '32'
};

console.log('CONFIG defined:', CONFIG);

class FormsService {
    constructor() {
        console.log('FormsService constructor called, CONFIG:', CONFIG);
        this.baseUrl = CONFIG.API_BASE_URL;
        this.token = CONFIG.API_TOKEN;
        this.orgId = CONFIG.ORG_ID;
        console.log('FormsService initialized with:', { baseUrl: this.baseUrl, orgId: this.orgId });
    }

    getAuthHeaders() {
        const headers = {
            'x-api-token': this.token,
            'Content-Type': 'application/json'
        };
        console.log('Generated auth headers:', headers);
        return headers;
    }



    // Manual preflight check
    async checkPreflight(url) {
        try {
            console.log('Sending manual preflight OPTIONS request...');
            const preflightResponse = await fetch(url, {
                method: 'OPTIONS',
                headers: {
                    'Access-Control-Request-Method': 'GET',
                    'Access-Control-Request-Headers': 'x-api-token, content-type',
                    'Origin': window.location.origin
                },
                mode: 'cors'
            });
            
            console.log('Preflight response status:', preflightResponse.status);
            console.log('Preflight response headers:', [...preflightResponse.headers.entries()]);
            
            return preflightResponse;
        } catch (error) {
            console.error('Preflight request failed:', error);
            throw error;
        }
    }

    async getPublishedForms(limit = 20, offset = 0) {
        try {
            const url = new URL(`${this.baseUrl}/form-schemas`);
            url.searchParams.append('org_id', this.orgId);
            url.searchParams.append('status', 'published');
            url.searchParams.append('limit', limit.toString());
            url.searchParams.append('offset', offset.toString());

            const headers = this.getAuthHeaders();
            console.log('Request URL:', url.toString());
            console.log('Request headers:', headers);

            // Try manual preflight first
            try {
                await this.checkPreflight(url.toString());
            } catch (preflightError) {
                console.warn('Manual preflight failed, continuing with actual request...');
            }

            const fetchOptions = {
                method: 'GET',
                headers: headers,
                mode: 'cors', // Explicitly set CORS mode
                credentials: 'omit', // Don't send cookies
                cache: 'no-cache' // Ensure fresh request
            };

            console.log('Fetch options:', fetchOptions);

            const response = await fetch(url.toString(), fetchOptions);

            console.log('Response status:', response.status);
            console.log('Response headers:', [...response.headers.entries()]);

            if (!response.ok) {
                const errorText = await response.text();
                console.error('Error response body:', errorText);
                throw new Error(`HTTP ${response.status}: ${response.statusText} - ${errorText}`);
            }

            const data = await response.json();
            console.log('Response data:', data);

            // Handle nested response structure: {"data": {"items": [...]}}
            let responseData = data;
            if (data.data && data.data.items) {
                responseData = data.data;
                console.log('Using nested data structure:', responseData);
            }

            // Validate response structure
            if (!responseData.items || !Array.isArray(responseData.items)) {
                console.error('Invalid response structure. Expected items array, got:', responseData);
                throw new Error('Invalid response format: missing items array');
            }

            console.log(`Found ${responseData.items.length} forms`);
            return responseData;
        } catch (error) {
            console.error('Error fetching published forms:', error);
            throw error;
        }
    }

    async getFormById(formId, version) {
        try {
            console.log('getFormById called with:', { formId, version });
            console.log('Base URL:', this.baseUrl);
            console.log('CONFIG.API_BASE_URL:', CONFIG.API_BASE_URL);
            
            // Ensure we have valid parameters
            if (!formId || !version) {
                throw new Error(`Invalid parameters: formId=${formId}, version=${version}`);
            }
            
            const url = `${this.baseUrl}/form-schema/${encodeURIComponent(formId)}/${encodeURIComponent(version)}`;
            console.log('Detail request URL:', url);

            const headers = this.getAuthHeaders();
            console.log('Detail request headers:', headers);

            const response = await fetch(url, {
                method: 'GET',
                headers: headers,
                mode: 'cors',
                credentials: 'omit'
            });

            console.log('Detail response status:', response.status);
            console.log('Detail response headers:', [...response.headers.entries()]);

            if (!response.ok) {
                const errorText = await response.text();
                console.error('Detail error response body:', errorText);
                if (response.status === 404) {
                    throw new Error('Form not found');
                }
                throw new Error(`HTTP ${response.status}: ${response.statusText} - ${errorText}`);
            }

            const data = await response.json();
            console.log('Detail response data:', data);

            // Validate response structure
            if (!data.data) {
                throw new Error('Invalid response format: missing data object');
            }

            return data.data;
        } catch (error) {
            console.error('Error fetching form details:', error);
            throw error;
        }
    }

    // Helper method to validate form object structure
    validateFormObject(form) {
        const requiredFields = ['form_id', 'version', 'descriptor', 'author'];
        for (const field of requiredFields) {
            if (!form.hasOwnProperty(field)) {
                throw new Error(`Invalid form object: missing ${field}`);
            }
        }
        return true;
    }
}

// Create global instance
const formsService = new FormsService();

console.log('FormsService initialized');