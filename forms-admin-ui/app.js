// Global application state
let appState = {
    forms: [],           // Array of form objects
    selectedForm: null,  // Currently selected form object
    loading: false,      // Loading state boolean
    error: null,         // Error message string
    currentView: 'list'  // 'list' | 'detail'
};

console.log('app.js loaded');

// Main application class
class FormsAdminApp {
    constructor() {
        this.initialized = false;
    }

    async init() {
        if (this.initialized) {
            console.warn('App already initialized');
            return;
        }

        try {
            console.log('Initializing Forms Admin App...');

            // Initialize UI components
            this.initializeEventHandlers();

            // Initialize UI state (no automatic loading)
            this.initializeUIState();

            this.initialized = true;
            console.log('Forms Admin App initialized successfully');

        } catch (error) {
            ErrorHandler.handle(error, 'during app initialization');
        }
    }

    initializeEventHandlers() {
        console.log('Initializing event handlers...');
        // Initialize button handlers
        ShowFormsButtonHandler.init();
        ViewButtonHandler.init();
        BackButtonHandler.init();

        // Initialize retry button
        const retryButton = UIUtils.elements.retryButton;
        if (retryButton) {
            retryButton.addEventListener('click', () => {
                UIUtils.hideError();
                // Trigger show forms functionality instead of direct loading
                ShowFormsButtonHandler.handleShowFormsClick();
            });
        }

        console.log('Event handlers initialized');
    }

    initializeUIState() {
        // Show empty state with instruction message
        UIUtils.showEmptyState('Click "Show Forms" to load published forms.');

        // Ensure we're showing the list view
        UIUtils.showListView();

        // Enable the Show Forms button
        UIUtils.enableShowFormsButton();

        console.log('UI state initialized');
    }

    async loadForms() {
        try {
            console.log('Loading forms...');
            UIUtils.showLoading();
            UIUtils.hideError();

            // Fetch published forms
            const response = await formsService.getPublishedForms();

            // Update app state
            appState.forms = response.items || [];
            appState.selectedForm = null;

            // Render forms table
            UIUtils.renderFormsTable(appState.forms);

            // Ensure we're showing the list view
            UIUtils.showListView();

            console.log(`Loaded ${appState.forms.length} forms`);

        } catch (error) {
            ErrorHandler.handle(error, 'while loading forms');
        } finally {
            UIUtils.hideLoading();
        }
    }

    // Public methods for external access
    refresh() {
        // Use the Show Forms button functionality for refresh
        return ShowFormsButtonHandler.handleShowFormsClick();
    }

    getState() {
        return { ...appState };
    }
}

// Global app instance
let formsApp;

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', async () => {
    console.log('DOM loaded, initializing app...');
    
    // Debug: Check if button exists
    const showFormsButton = document.getElementById('show-forms-button');
    console.log('Show Forms button element:', showFormsButton);
    
    formsApp = new FormsAdminApp();
    await formsApp.init();
});

// Handle page visibility changes - no automatic refresh, user must click Show Forms
document.addEventListener('visibilitychange', () => {
    if (!document.hidden && formsApp && formsApp.initialized) {
        console.log('Page became visible - forms can be refreshed by clicking "Show Forms"');
        // No automatic refresh - user controls when to load data
    }
});

console.log('Main application logic loaded');

// Enhanced error handling
class ErrorHandler {
    static handleAuthenticationError(error) {
        console.error('Authentication error:', error);
        UIUtils.showError(
            'Authentication failed. Please check your API token configuration.',
            false
        );
    }

    static handleNetworkError(error) {
        console.error('Network error:', error);
        let message = 'Network error occurred. Please check your connection and try again.';

        if (error.message.includes('Failed to fetch')) {
            message = 'Unable to connect to the API. Please check if the service is available.';
        } else if (error.message.includes('timeout')) {
            message = 'Request timed out. Please try again.';
        }

        UIUtils.showError(message, true);
    }

    static handleAPIError(error, context = '') {
        console.error(`API error ${context}:`, error);
        let message = `API error: ${error.message}`;

        if (error.message.includes('HTTP 401')) {
            return this.handleAuthenticationError(error);
        } else if (error.message.includes('HTTP 403')) {
            message = 'Access denied. You do not have permission to access this resource.';
        } else if (error.message.includes('HTTP 404')) {
            message = context.includes('form details') ?
                'The requested form was not found.' :
                'The requested resource was not found.';
        } else if (error.message.includes('HTTP 429')) {
            message = 'Too many requests. Please wait a moment and try again.';
        } else if (error.message.includes('HTTP 5')) {
            message = 'Server error occurred. Please try again later.';
        }

        UIUtils.showError(message, true);
    }

    static handleValidationError(error, context = '') {
        console.error(`Validation error ${context}:`, error);
        UIUtils.showError(`Data validation error: ${error.message}`, true);
    }

    static handleGenericError(error, context = '') {
        console.error(`Generic error ${context}:`, error);
        UIUtils.showError(
            `An unexpected error occurred${context ? ` ${context}` : ''}. Please try again.`,
            true
        );
    }

    // Main error routing method
    static handle(error, context = '') {
        if (!error) return;

        // Determine error type and route to appropriate handler
        if (error.message.includes('HTTP 401') || error.message.includes('authentication')) {
            this.handleAuthenticationError(error);
        } else if (error.message.includes('Failed to fetch') || error.message.includes('network')) {
            this.handleNetworkError(error);
        } else if (error.message.includes('HTTP') || error.message.includes('API')) {
            this.handleAPIError(error, context);
        } else if (error.message.includes('validation') || error.message.includes('Invalid')) {
            this.handleValidationError(error, context);
        } else {
            this.handleGenericError(error, context);
        }
    }
}

// Global error handler for unhandled errors
window.addEventListener('error', (event) => {
    console.error('Unhandled error:', event.error);
    ErrorHandler.handleGenericError(event.error, 'in application');
});

// Global handler for unhandled promise rejections
window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
    ErrorHandler.handleGenericError(event.reason, 'in async operation');
    event.preventDefault(); // Prevent default browser error handling
});

console.log('Error handling system loaded');