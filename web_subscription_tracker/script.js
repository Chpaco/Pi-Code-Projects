const subscriptionListElement = document.getElementById('subscriptionList');
const addSubscriptionForm = document.getElementById('addSubscriptionForm');
const monthlyTotalSpan = document.getElementById('monthlyTotal');
const yearlyTotalSpan = document.getElementById('yearlyTotal');

// Key used to store data in the browser's local storage
const STORAGE_KEY = 'subscriptions';

let subscriptions = [];

// Track which subscription is currently being edited (null if none)
let editingSubscriptionId = null;

/**
 * Migrates legacy subscription data that's missing the billingType field.
 */
function migrateLegacyData() {
    let migratedCount = 0;
    
    subscriptions.forEach(sub => {
        // Check if billingType is missing or null
        if (sub.billingType === undefined || sub.billingType === null) {
            // Default to monthly for legacy data
            sub.billingType = 'monthly';
            migratedCount++;
            console.log(`Migrated subscription: ${sub.name} (set billingType to 'monthly')`);
        }
        
        // Check if category is missing and add default
        if (!sub.category || sub.category === '') {
            sub.category = 'other';
            migratedCount++;
            console.log(`Migrated subscription: ${sub.name} (set category to 'other')`);
        }
    });
    
    if (migratedCount > 0) {
        console.log(`Migration complete: ${migratedCount} subscriptions updated.`);
    }
}

/**
 * Checks available LocalStorage quota and warns if approaching limit.
 */
function checkStorageQuota() {
    return new Promise((resolve) => {
        const estimatedSize = JSON.stringify(subscriptions).length;
        
        // Estimate: 5MB is ~5,000,000 bytes
        // We'll warn at 80% of limit (4MB)
        const warningThreshold = 4 * 1024 * 1024; // 4 MB in bytes
        
        if (estimatedSize > warningThreshold) {
            console.warn(`Storage usage: ${((estimatedSize / 5242880) * 100).toFixed(1)}% of estimated 5MB limit`);
        }
        
        resolve(true); // Always resolves - we'll handle errors in save/load
    });
}

/**
 * Migrates legacy subscription data that's missing the billingType field.
 * Assigns 'monthly' as default for backwards compatibility.
 */
function migrateLegacyData() {
    let migratedCount = 0;
    
    subscriptions.forEach(sub => {
        // Check if billingType is missing or null
        if (sub.billingType === undefined || sub.billingType === null) {
            // Default to monthly for legacy data
            sub.billingType = 'monthly';
            migratedCount++;
            console.log(`Migrated subscription: ${sub.name} (set billingType to 'monthly')`);
        }
    });
    
    if (migratedCount > 0) {
        console.log(`Migration complete: ${migratedCount} subscriptions updated.`);
    }
}

/**
 * Real-time validation for the name input field.
 */
document.getElementById('name').addEventListener('input', function() {
    const value = this.value.trim();
    
    // Clear error when user starts typing
    if (value.length > 0) {
        clearFieldErrors();
    }
});

/**
 * Real-time validation for the cost input field.
 */
document.getElementById('costInput').addEventListener('input', function() {
    const value = this.value;
    
    // Clear error when user starts typing
    if (value !== '' && !isNaN(parseFloat(value))) {
        clearFieldErrors();
    }
});

/**
 * Displays a toast notification to the user.
 */
function showToast(message, type = 'success', duration = 3000) {
    const toastContainer = document.getElementById('toastContainer');
    
    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let icon = '✓';
    if (type === 'error') icon = '✕';
    else if (type === 'warning') icon = '!';
    
    toast.innerHTML = `
        <span class="toast-icon">${icon}</span>
        <span class="toast-message">${message}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
        fadeOutAndRemove(toast);
    }, duration);
}

/**
 * Fades out and removes a toast notification.
 */
function fadeOutAndRemove(toast) {
    toast.style.animation = 'fadeOut 0.3s ease-out forwards';
    
    setTimeout(() => {
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
    }, 300);
}

/**
 * Shows a validation error message for a specific input field.
 */
function showFieldError(inputId, errorMessage) {
    const errorElement = document.querySelector(`#${inputId} + .validation-error`);
    if (errorElement) {
        errorElement.textContent = errorMessage;
        errorElement.style.display = 'block';
        inputId = inputId.replace('#', '');
        document.getElementById(inputId).classList.add('error');
    }
}

/**
 * Clears all validation errors from the form.
 */
function clearFieldErrors() {
    // Hide any visible error messages
    document.querySelectorAll('.validation-error').forEach(error => {
        error.style.display = 'none';
    });
    
    // Remove error styling from inputs
    document.querySelectorAll('input.error').forEach(input => {
        input.classList.remove('error');
    });
}

/**
 * Displays a toast notification to the user.
 * @param {string} message - The message to display
 * @param {string} type - Type of toast: 'success', 'warning', or 'error'
 * @param {number} duration - How long to show the toast in milliseconds (default: 3000)
 */
function showToast(message, type = 'success', duration = 3000) {
    const toastContainer = document.getElementById('toastContainer');
    
    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    // Get icon based on type
    let icon = '✓';
    if (type === 'error') icon = '✕';
    else if (type === 'warning') icon = '!';
    
    toast.innerHTML = `
        <span class="toast-icon">${icon}</span>
        <span class="toast-message">${message}</span>
    `;
    
    // Add to container
    toastContainer.appendChild(toast);
    
    // Auto-remove after duration
    setTimeout(() => {
        fadeOutAndRemove(toast);
    }, duration);
}

/**
 * Fades out and removes a toast notification.
 */
function fadeOutAndRemove(toast) {
    toast.style.animation = 'fadeOut 0.3s ease-out forwards';
    
    // Remove from DOM after animation completes
    setTimeout(() => {
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
    }, 300); // Match animation duration
}

/**
 * Renders the current list of subscriptions and updates the cost summary.
 */
function renderSubscriptions() {
    subscriptionListElement.innerHTML = ''; // Clear existing list

    if (subscriptions.length === 0) {
        const emptyMessage = document.createElement('p');
        emptyMessage.classList.add('empty-state');
        emptyMessage.textContent = 'No subscriptions added yet.';
        subscriptionListElement.appendChild(emptyMessage);
    }

    let totalMonthlyCost = 0;
    let totalYearlyCost = 0;

    subscriptions.forEach(sub => {
        // Calculate totals
        totalMonthlyCost += sub.monthlyCost;
        if (sub.yearlyCost) {
            totalYearlyCost += sub.yearlyCost;
        }

        // Determine cycle indicator text and set data attribute for styling
        const cycleIndicator = `<span class="billing-indicator ${sub.billingType}">${sub.billingType === 'monthly' ? 'Monthly' : 'Yearly'}</span>`;


        // Create list item element
        const listItem = document.createElement('li');
        listItem.className = 'subscription-item';
        listItem.dataset.id = sub.id;
        listItem.dataset.billing = sub.billingType; // Set data attribute for CSS targeting

        let costDisplayHtml = '';
        
        if (sub.billingType === 'monthly') {
            // Monthly billing: Show monthly as primary, yearly equivalent as secondary
            const yearlyEquivalent = sub.monthlyCost * 12;
            costDisplayHtml = `
                <span class="primary-cost">Monthly: $${sub.monthlyCost.toFixed(2)}</span>
                <span class="secondary-cost">(Yearly: $${yearlyEquivalent.toFixed(2)})</span>`;
        } else if (sub.billingType === 'yearly') {
            // Yearly billing: Show yearly as primary, monthly equivalent as secondary
            const monthlyEquivalent = sub.yearlyCost / 12;
            costDisplayHtml = `
                <span class="primary-cost">Yearly: $${sub.yearlyCost.toFixed(2)}</span>
                <span class="secondary-cost">(Monthly: $${monthlyEquivalent.toFixed(2)})</span>`;
        } else {
            // Fallback for legacy data
            costDisplayHtml = `
                <span class="primary-cost">Monthly: $${sub.monthlyCost.toFixed(2)}</span>
                <span class="secondary-cost">Yearly: $${sub.yearlyCost ? sub.yearlyCost.toFixed(2) : 'N/A'}</span>`;
        }

        listItem.innerHTML = `
            <div class="subscription-info">
                <h4>${sub.name} ${cycleIndicator}</h4>
                <div class="subscription-costs">
                    ${costDisplayHtml}
                </div>
            </div>

            <!-- Category Badge -->
            <span class="category-badge ${sub.category || 'other'}">${(sub.category || 'other').toUpperCase()}</span>

            <div class="action-buttons">
                <button class="edit-btn" data-id="${sub.id}" title="Edit Subscription">✏️</button>
                <button class="delete-btn" data-id="${sub.id}" title="Delete Subscription">🗑️</button>
            </div>
        `;

        subscriptionListElement.appendChild(listItem);
    });

    // Update cost summary elements (using monthly total for general comparison)
    monthlyTotalSpan.textContent = totalMonthlyCost.toFixed(2);
    yearlyTotalSpan.textContent = totalYearlyCost.toFixed(2);
}

/**
 * Saves the current subscriptions array to local storage.
 */
function saveSubscriptions() {
    try {
        // Check storage quota first
        checkStorageQuota();
        
        localStorage.setItem(STORAGE_KEY, JSON.stringify(subscriptions));
        console.log(`Saved ${subscriptions.length} subscriptions to local storage.`);
        return true;
    } catch (error) {
        console.error('Error saving subscriptions:', error);
        
        // Handle quota exceeded
        if (error.name === 'QuotaExceededError' || error.code === 22) {
            alert('Storage limit reached! Please delete some old subscriptions or use a larger browser storage allowance.');
        } else {
            showToast('Failed to save subscriptions. Try again.', 'error', 4000);
        }
        return false;
    }
}

/**
 * Loads subscriptions from local storage on page load.
 */
function loadSubscriptions() {
    try {
        const storedData = localStorage.getItem(STORAGE_KEY);
        
        if (storedData) {
            // Parse the stored data
            const parsedData = JSON.parse(storedData);
            
            // Migrate any legacy data that's missing billingType
            migrateLegacyData();
            
            subscriptions = parsedData;
            console.log(`Loaded ${subscriptions.length} subscriptions from storage.`);
        } else {
            subscriptions = [];
            console.log('No stored subscriptions found. Starting with empty list.');
        }
    } catch (error) {
        console.error('Error loading subscriptions:', error);
        
        // Handle corrupted data
        if (error.name === 'InvalidStateError' || error.code === 11) {
            showToast('Storage appears to be corrupted. Starting with empty list.', 'warning', 5000);
        }
        
        subscriptions = []; // Fallback to empty array if data is corrupted
    }
    renderSubscriptions();
}

/**
 * Handles the form submission event for adding or editing a subscription.
 */
addSubscriptionForm.addEventListener('submit', function(event) {
    event.preventDefault();

    // Get values and determine cycle
    const nameInput = document.getElementById('name');
    const costInput = document.getElementById('costInput');
    const cycleInputs = document.querySelectorAll('input[name="billingCycle"]');

    const name = nameInput.value.trim();
    const costAmount = parseFloat(costInput.value);

    let billingType = 'monthly'; // Default
    cycleInputs.forEach(input => {
        if (input.checked) {
            billingType = input.value;
        }
    });

    let monthlyCost, yearlyCost;

    // Inline validation with field-specific error messages
    if (!name || name.length === 0) {
        showFieldError('#name', 'Please enter a subscription name.');
        return;
    }
    
    if (isNaN(costAmount) || costAmount <= 0) {
        showFieldError('#costInput', 'Please enter a valid positive amount.');
        return;
    }
    
    // Additional validation: Name should be at least 2 characters
    if (name.length < 2) {
        showFieldError('#name', 'Name must be at least 2 characters long.');
        return;
    }
    
    const categorySelect = document.getElementById('categorySelect');
    if (!categorySelect.value || categorySelect.value === '') {
        showFieldError('#categorySelect', 'Please select a category.');
        return;
    }
    
    if (billingType === 'monthly') {
        monthlyCost = costAmount;
        yearlyCost = parseFloat((costAmount * 12).toFixed(2));
    } else { // Yearly billing type selected
        yearlyCost = costAmount;
        // Calculate monthly equivalent precisely
        const monthlyCalc = (costAmount / 12);
        monthlyCost = parseFloat(monthlyCalc.toFixed(2));
    }

    if (editingSubscriptionId !== null) {
        // UPDATE EXISTING SUBSCRIPTION
        const indexToUpdate = subscriptions.findIndex(sub => sub.id === editingSubscriptionId);
        
        if (indexToUpdate !== -1) {
            subscriptions[indexToUpdate] = {
                id: subscriptions[indexToUpdate].id, // Preserve original ID
                name: name,
                monthlyCost: monthlyCost,
                yearlyCost: yearlyCost > 0 ? yearlyCost : null,
                billingType: billingType
            };
            
            console.log('Subscription updated:', subscriptions[indexToUpdate]);
        }
    } else {
        // ADD NEW SUBSCRIPTION
        const newSub = {
            id: Date.now(), // Simple unique ID generation based on timestamp
            name: name,
            monthlyCost: monthlyCost,
            yearlyCost: yearlyCost > 0 ? yearlyCost : null,
            billingType: billingType,
            category: categorySelect.value
        };

        subscriptions.push(newSub);
    }

    saveSubscriptions();
    renderSubscriptions();

    // Reset edit mode - use CSS class for cleaner state management
    addSubscriptionForm.classList.remove('editing-subscription');
    editingSubscriptionId = null;
    
    const listHeader = subscriptionListElement.querySelector('h3');
    if (listHeader) {
        listHeader.textContent = "Your Subscriptions";
        listHeader.style.color = '';
    }

    // Clear form fields after successful submission - reset() is the most reliable method
    addSubscriptionForm.reset();
    
    // Show success feedback
    showToast('Subscription saved successfully!', 'success', 2500);
    
    // Force focus back to the name input so user can continue adding more
    document.getElementById('name').focus();
});


/**
 * Handles deletion of a subscription when the delete button is clicked.
 */
subscriptionListElement.addEventListener('click', function(event) {
    if (event.target.classList.contains('delete-btn')) {
        const idToDelete = parseInt(event.target.dataset.id);

        // Confirmation dialog for deletion (Task 5 implementation)
        if (!confirm("Are you sure you want to delete this subscription? This action cannot be undone.")) {
            return; // Stop the process if the user cancels
        }

        // Filter out the item with the matching ID
        subscriptions = subscriptions.filter(sub => sub.id !== idToDelete);

        saveSubscriptions(); // Save the updated list
        renderSubscriptions(); // Re-render the UI and totals
    }
});

/**
 * Handles editing of a subscription when the edit button is clicked.
 */
subscriptionListElement.addEventListener('click', function(event) {
    if (event.target.classList.contains('edit-btn')) {
        const idToEdit = parseInt(event.target.dataset.id);
        
        // Find and update the subscription in the array
        const subscriptionToUpdate = subscriptions.find(sub => sub.id === idToEdit);
        
        if (subscriptionToUpdate) {
            editingSubscriptionId = idToEdit;
            
            // Update form fields with current values
            document.getElementById('name').value = subscriptionToUpdate.name;
            
            // Set billing cycle radio button
            const monthlyCycle = document.getElementById('monthlyCycle');
            const yearlyCycle = document.getElementById('yearlyCycle');
            if (subscriptionToUpdate.billingType === 'monthly') {
                monthlyCycle.checked = true;
            } else {
                yearlyCycle.checked = true;
            }
            
            // Set cost amount
            const costInput = document.getElementById('costInput');
            if (subscriptionToUpdate.billingType === 'monthly') {
                costInput.value = subscriptionToUpdate.monthlyCost.toFixed(2);
            } else {
                costInput.value = subscriptionToUpdate.yearlyCost ? subscriptionToUpdate.yearlyCost.toFixed(2) : '';
            }
            
            // Set category selector
            const categorySelect = document.getElementById('categorySelect');
            if (subscriptionToUpdate.category && subscriptionToUpdate.category !== '') {
                categorySelect.value = subscriptionToUpdate.category;
            } else {
                // Default to 'other' for legacy subscriptions without a category
                categorySelect.value = 'other';
            }
            
            // Show a visual indicator that we're in edit mode
            addSubscriptionForm.classList.add('editing-subscription');
            
            const listHeader = subscriptionListElement.querySelector('h3');
            if (listHeader) {
                listHeader.textContent = 'Editing Subscription';
                listHeader.style.color = 'var(--accent-color)';
            }
        }
    }
});


// Initialize the app by loading saved data when the script runs
loadSubscriptions();