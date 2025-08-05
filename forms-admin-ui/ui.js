class UIUtils {
    // DOM element getters
    static get elements() {
        return {
            loadingOverlay: document.getElementById('loading-overlay'),
            errorContainer: document.getElementById('error-container'),
            errorText: document.getElementById('error-text'),
            retryButton: document.getElementById('retry-button'),
            listView: document.getElementById('list-view'),
            detailView: document.getElementById('detail-view'),
            formsTable: document.getElementById('forms-table'),
            formsTbody: document.getElementById('forms-tbody'),
            emptyState: document.getElementById('empty-state'),
            showFormsButton: document.getElementById('show-forms-button'),
            viewButton: document.getElementById('view-button'),
            backButton: document.getElementById('back-button'),
            formDetails: document.getElementById('form-details')
        };
    }

    // Loading state management
    static showLoading() {
        this.elements.loadingOverlay.classList.remove('hidden');
    }

    static hideLoading() {
        this.elements.loadingOverlay.classList.add('hidden');
    }

    // Error display functions
    static showError(message, showRetry = true) {
        this.elements.errorText.textContent = message;
        this.elements.retryButton.style.display = showRetry ? 'inline-block' : 'none';
        this.elements.errorContainer.classList.remove('hidden');
        this.hideLoading();
    }

    static hideError() {
        this.elements.errorContainer.classList.add('hidden');
    }

    // View switching
    static showListView() {
        this.elements.listView.classList.remove('hidden');
        this.elements.detailView.classList.add('hidden');
        appState.currentView = 'list';
    }

    static showDetailView() {
        this.elements.listView.classList.add('hidden');
        this.elements.detailView.classList.remove('hidden');
        appState.currentView = 'detail';
    }

    // Table rendering functions
    static renderFormsTable(forms) {
        const tbody = this.elements.formsTbody;
        tbody.innerHTML = '';

        if (!forms || forms.length === 0) {
            this.showEmptyState();
            return;
        }

        this.hideEmptyState();

        forms.forEach((form, index) => {
            const row = this.createTableRow(form, index);
            tbody.appendChild(row);
        });
    }

    static createTableRow(form, index) {
        console.log(`Creating table row ${index} for form:`, form);
        console.log('Form keys:', Object.keys(form));

        const row = document.createElement('tr');
        row.dataset.formIndex = index;

        // Handle different possible structures
        const formId = form.form_id || form.id || `form-${index}`;
        const version = form.version || 1;
        row.dataset.formId = formId;
        row.dataset.version = version;

        // Form Description - use descriptor.title with version info
        const descriptionCell = document.createElement('td');
        const baseDescription = form.descriptor?.title || form.form_id || 'Untitled Form';
        const description = `${baseDescription} (v${form.version})`;
        descriptionCell.textContent = description;
        console.log(`Row ${index} description:`, description);

        // Author
        const authorCell = document.createElement('td');
        const author = form.author || 'Unknown';
        authorCell.textContent = author;
        console.log(`Row ${index} author:`, author);

        // Published date - use created_at since these are published forms
        const publishedCell = document.createElement('td');
        let publishedDate = 'Not published';
        if (form.created_at) {
            publishedDate = new Date(form.created_at).toLocaleDateString();
        }
        publishedCell.textContent = publishedDate;
        console.log(`Row ${index} published:`, publishedDate);

        row.appendChild(descriptionCell);
        row.appendChild(authorCell);
        row.appendChild(publishedCell);

        // Add click handler for row selection
        row.addEventListener('click', () => this.selectTableRow(row, index));

        return row;
    }

    static selectTableRow(row, index) {
        // Remove selection from all rows
        const allRows = this.elements.formsTbody.querySelectorAll('tr');
        allRows.forEach(r => r.classList.remove('selected'));

        // Add selection to clicked row
        row.classList.add('selected');

        // Update app state
        appState.selectedForm = appState.forms[index];

        // Enable view button
        this.elements.viewButton.disabled = false;
    }

    static clearTableSelection() {
        const allRows = this.elements.formsTbody.querySelectorAll('tr');
        allRows.forEach(r => r.classList.remove('selected'));
        appState.selectedForm = null;
        this.elements.viewButton.disabled = true;
    }

    // Empty state management
    static showEmptyState(message = 'Click "Show Forms" to load published forms.') {
        this.elements.emptyState.querySelector('p').textContent = message;
        this.elements.emptyState.classList.remove('hidden');
        this.elements.formsTable.classList.add('hidden');
    }

    static hideEmptyState() {
        this.elements.emptyState.classList.add('hidden');
        this.elements.formsTable.classList.remove('hidden');
    }

    // Show Forms button management
    static enableShowFormsButton() {
        const button = this.elements.showFormsButton;
        if (button) {
            button.disabled = false;
            button.textContent = 'Show Forms';
        }
    }

    static disableShowFormsButton() {
        const button = this.elements.showFormsButton;
        if (button) {
            button.disabled = true;
            button.textContent = 'Loading...';
        }
    }

    // Form details rendering
    static renderFormDetails(form) {
        const container = this.elements.formDetails;
        container.innerHTML = '';

        // Create form details HTML
        const detailsHTML = `
            <h2>${this.escapeHtml(form.descriptor?.title || form.form_id || 'Form Details')}</h2>
            
            <div class="detail-section">
                <h3>Basic Information</h3>
                <div class="detail-item">
                    <span class="detail-label">Form ID:</span>
                    <span class="detail-value">${this.escapeHtml(form.form_id)}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Version:</span>
                    <span class="detail-value">${form.version}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Author:</span>
                    <span class="detail-value">${this.escapeHtml(form.author || 'Unknown')}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Status:</span>
                    <span class="detail-value">${this.escapeHtml(form.status || 'Unknown')}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Published:</span>
                    <span class="detail-value">${form.published ? new Date(form.published).toLocaleString() : 'Not published'}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Description:</span>
                    <span class="detail-value">${this.escapeHtml(form.description || 'No description available')}</span>
                </div>
            </div>

            <div class="detail-section">
                <h3>Form Schema</h3>
                <div class="schema-container">
${JSON.stringify(form.descriptor || {}, null, 2)}
                </div>
            </div>
        `;

        container.innerHTML = detailsHTML;
    }

    // Utility functions
    static escapeHtml(text) {
        if (typeof text !== 'string') return text;
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Element selection helpers
    static getElementById(id) {
        const element = document.getElementById(id);
        if (!element) {
            console.warn(`Element with id '${id}' not found`);
        }
        return element;
    }

    static querySelector(selector) {
        const element = document.querySelector(selector);
        if (!element) {
            console.warn(`Element with selector '${selector}' not found`);
        }
        return element;
    }
}

console.log('UIUtils loaded');

// Show Forms button functionality
class ShowFormsButtonHandler {
    static init() {
        const showFormsButton = UIUtils.elements.showFormsButton;
        if (showFormsButton) {
            console.log('Show Forms button found, adding event listener');
            showFormsButton.addEventListener('click', this.handleShowFormsClick.bind(this));
        } else {
            console.error('Show Forms button not found!');
        }
    }

    static async handleShowFormsClick() {
        console.log('Show Forms button clicked!');
        try {
            UIUtils.disableShowFormsButton();
            UIUtils.showLoading();
            UIUtils.hideError();

            // Fetch published forms
            const response = await formsService.getPublishedForms();

            // Update app state
            appState.forms = response.items || [];
            appState.selectedForm = null;

            console.log('Forms loaded into appState:', appState.forms);
            console.log('First form structure:', appState.forms[0]);

            // Render forms table
            UIUtils.renderFormsTable(appState.forms);

            // Clear any previous selection
            UIUtils.clearTableSelection();

            console.log(`Loaded ${appState.forms.length} forms`);

        } catch (error) {
            ErrorHandler.handle(error, 'while loading forms');
            // Show empty state with error message on failure
            UIUtils.showEmptyState('Failed to load forms. Please try again.');
        } finally {
            UIUtils.hideLoading();
            UIUtils.enableShowFormsButton();
        }
    }
}

console.log('ShowFormsButtonHandler loaded');

// Debug: Add to window for manual testing
window.testShowForms = () => {
    console.log('Manual test triggered');
    ShowFormsButtonHandler.handleShowFormsClick();
};

// View button functionality
class ViewButtonHandler {
    static init() {
        const viewButton = UIUtils.elements.viewButton;
        if (viewButton) {
            viewButton.addEventListener('click', this.handleViewClick.bind(this));
        }
    }

    static async handleViewClick() {
        if (!appState.selectedForm) {
            console.warn('No form selected');
            return;
        }

        try {
            UIUtils.showLoading();
            UIUtils.hideError();

            // Fetch detailed form data
            const formDetails = await formsService.getFormById(
                appState.selectedForm.form_id,
                appState.selectedForm.version
            );

            // Update app state with detailed form data
            appState.selectedForm = formDetails;

            // Render form details and switch to detail view
            UIUtils.renderFormDetails(formDetails);
            UIUtils.showDetailView();

        } catch (error) {
            ErrorHandler.handle(error, 'while loading form details');
        } finally {
            UIUtils.hideLoading();
        }
    }

    static updateButtonState() {
        const viewButton = UIUtils.elements.viewButton;
        if (viewButton) {
            viewButton.disabled = !appState.selectedForm;
        }
    }
}

console.log('ViewButtonHandler loaded');

// Back button functionality
class BackButtonHandler {
    static init() {
        const backButton = UIUtils.elements.backButton;
        if (backButton) {
            backButton.addEventListener('click', this.handleBackClick.bind(this));
        }
    }

    static handleBackClick() {
        // Clear selection and switch back to list view
        UIUtils.clearTableSelection();
        UIUtils.showListView();
        UIUtils.hideError();
    }
}

console.log('BackButtonHandler loaded');