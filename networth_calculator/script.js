// ==================== UTILITY FUNCTIONS ====================

/**
 * Generate a unique UUID for new records
 */
function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16).toUpperCase();
    });
}

/**
 * Validate and round financial values to avoid floating point errors
 */
function validateFinancialValue(value, defaultValue = 0) {
    const num = parseFloat(value);
    if (isNaN(num)) return defaultValue;
    // Round to 2 decimal places for currency
    return Math.round(num * 100) / 100;
}

/**
 * Format number with thousand separators and 2 decimal places
 */
function formatCurrency(value) {
    return '$' + validateFinancialValue(value).toLocaleString('en-US', { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
    });
}

// ==================== DATA MANAGEMENT ====================

/**
 * Enhanced data model with proper structure:
 * - assets: Array of objects with category, accountName, currentBalance, notes, recurringAddition
 * - debts: Array of objects with balance, minimumPayment, interestRate, targetPayoffDate, recurringSubtraction
 * - income: Array of income sources with frequency
 * - budgetItems: Array of budget allocations
 */

// Storage keys for localStorage
const STORAGE_KEY = 'networth_calculator_data';
const HISTORY_KEY = 'networth_calculator_history';

const DEFAULT_DATA = {
    assets: { savings: [], investments: [] },
    liabilities: [],
    income: [],
    budgetItems: [],
    adjustments: [],
    netWorthHistory: []
};

let data = JSON.parse(JSON.stringify(DEFAULT_DATA));

function normalizeId(id) {
    if (typeof id === 'string' && /^\d+$/.test(id)) {
        return Number(id);
    }
    return id;
}

function migrateOldData(parsedData) {
    if (!parsedData || typeof parsedData !== 'object') {
        return parsedData;
    }

    if (parsedData.assets && parsedData.assets.savings && parsedData.assets.investments) {
        return parsedData;
    }

    if (Array.isArray(parsedData.assets)) {
        const migratedAssets = {
            savings: parsedData.assets.map(item => ({
                id: item.id || generateUUID(),
                name: item.name || item.accountName || 'Savings Account',
                amount: parseFloat(item.amount) || 0
            })),
            investments: []
        };

        const migratedData = {
            ...JSON.parse(JSON.stringify(DEFAULT_DATA)),
            assets: migratedAssets,
            liabilities: Array.isArray(parsedData.liabilities) ? parsedData.liabilities.map(item => ({
                id: item.id || generateUUID(),
                name: item.name || item.accountName || 'Debt',
                amount: parseFloat(item.amount) || 0
            })) : [],
            income: Array.isArray(parsedData.income) ? parsedData.income : [],
            budgetItems: Array.isArray(parsedData.budgetItems) ? parsedData.budgetItems : [],
            adjustments: Array.isArray(parsedData.adjustments) ? parsedData.adjustments : [],
            netWorthHistory: Array.isArray(parsedData.netWorthHistory) ? parsedData.netWorthHistory : []
        };

        localStorage.setItem(STORAGE_KEY, JSON.stringify(migratedData));
        console.log('Migrated old asset array data to updated format');
        return migratedData;
    }

    if (parsedData.assets && typeof parsedData.assets === 'object' && !Array.isArray(parsedData.assets)) {
        const migratedAssets = {
            savings: Array.isArray(parsedData.assets.savings) ? parsedData.assets.savings.map(item => ({
                id: item.id || generateUUID(),
                name: item.name || item.accountName || 'Savings Account',
                amount: parseFloat(item.amount) || 0,
                interestRate: parseFloat(item.interestRate) || 0,
                lastInterestApplied: item.lastInterestApplied || new Date().toISOString()
            })) : [],
            investments: Array.isArray(parsedData.assets.investments) ? parsedData.assets.investments.map(item => ({
                id: item.id || generateUUID(),
                name: item.name || item.accountName || 'Investment Account',
                amount: parseFloat(item.amount) || 0,
                interestRate: parseFloat(item.interestRate) || 0
            })) : []
        };

        const migratedLiabilities = Array.isArray(parsedData.liabilities)
            ? parsedData.liabilities.map(item => ({
                id: item.id || generateUUID(),
                name: item.name || item.accountName || 'Debt',
                amount: parseFloat(item.amount) || 0,
                interestRate: parseFloat(item.interestRate) || 0,
                totalPaymentsMade: parseFloat(item.totalPaymentsMade) || 0
            }))
            : [];

        const migratedData = {
            ...JSON.parse(JSON.stringify(DEFAULT_DATA)),
            assets: migratedAssets,
            liabilities: migratedLiabilities,
            income: Array.isArray(parsedData.income) ? parsedData.income : [],
            budgetItems: Array.isArray(parsedData.budgetItems) ? parsedData.budgetItems : [],
            adjustments: Array.isArray(parsedData.adjustments) ? parsedData.adjustments : [],
            netWorthHistory: Array.isArray(parsedData.netWorthHistory) ? parsedData.netWorthHistory : []
        };

        localStorage.setItem(STORAGE_KEY, JSON.stringify(migratedData));
        console.log('Migrated old data structure to updated format');
        return migratedData;
    }

    return parsedData;
}

function loadData() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            const parsed = JSON.parse(stored);
            data = migrateOldData(parsed);
            data = { ...JSON.parse(JSON.stringify(DEFAULT_DATA)), ...data };

            if (!data.assets || typeof data.assets !== 'object') {
                data.assets = { savings: [], investments: [] };
            }
            if (!Array.isArray(data.assets.savings)) data.assets.savings = [];
            if (!Array.isArray(data.assets.investments)) data.assets.investments = [];
            if (!Array.isArray(data.liabilities)) data.liabilities = [];
            // Ensure assets and liabilities have interest information and tracking fields
            data.assets.savings = data.assets.savings.map(item => ({
                ...item,
                interestRate: item.interestRate || 0,
                lastInterestApplied: item.lastInterestApplied || new Date().toISOString()
            }));
            data.assets.investments = data.assets.investments.map(item => ({
                ...item,
                interestRate: item.interestRate || 0
            }));
            data.liabilities = data.liabilities.map(item => ({
                ...item,
                interestRate: item.interestRate || 0,
                totalPaymentsMade: item.totalPaymentsMade || 0
            }));
            if (!Array.isArray(data.income)) data.income = [];
            if (!Array.isArray(data.budgetItems)) data.budgetItems = [];
            // Ensure budgetItems have new fields
            data.budgetItems = data.budgetItems.map(item => ({
                ...item,
                dayOfMonth: item.dayOfMonth || null,
                target: item.target || null,
                type: item.type || null,
                lastApplied: item.lastApplied || null,
                allocationTargetId: item.allocationTargetId || null
            }));
            if (!Array.isArray(data.adjustments)) data.adjustments = [];
            if (!Array.isArray(data.netWorthHistory)) data.netWorthHistory = [];
        } else {
            data = JSON.parse(JSON.stringify(DEFAULT_DATA));
        }
    } catch (error) {
        console.error('Error loading data:', error);
        data = JSON.parse(JSON.stringify(DEFAULT_DATA));
    }
}

function saveData() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        return true;
    } catch (error) {
        console.error('Error saving data:', error);
        showToast('Failed to save data', 'error');
        return false;
    }
}

function loadHistory() {
    try {
        const stored = localStorage.getItem(HISTORY_KEY);
        if (stored) {
            data.adjustments = JSON.parse(stored);
        }
    } catch (error) {
        console.error('Error loading history:', error);
    }
}

function saveHistory() {
    try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(data.adjustments));
    } catch (error) {
        console.error('Error saving history:', error);
    }
}


// ==================== TOAST NOTIFICATIONS ====================

function showToast(message, type = 'success', duration = 3000) {
    const container = document.getElementById('toastContainer');
    
    if (!container) return; // Will be available when DOM is ready
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let icon = '✓';
    if (type === 'error') icon = '✕';
    else if (type === 'warning') icon = '!';
    
    toast.innerHTML = `<span class="toast-icon">${icon}</span><span>${message}</span>`;
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.3s ease-out forwards';
        setTimeout(() => toast.remove(), 300);
    }, duration);
}


function saveHistory() {
    try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(data.adjustments));
    } catch (error) {
        console.error('Error saving history:', error);
    }
}

// ==================== CALCULATIONS ====================

function calculateTotals() {
    let totalAssets = 0;
    let totalLiabilities = 0;
    
    // Calculate assets
    data.assets.savings.forEach(item => totalAssets += parseFloat(item.amount) || 0);
    data.assets.investments.forEach(item => totalAssets += parseFloat(item.amount) || 0);
    
    // Calculate liabilities
    data.liabilities.forEach(item => totalLiabilities += parseFloat(item.amount) || 0);
    
    const netWorth = totalAssets - totalLiabilities;
    
    return {
        totalAssets,
        totalLiabilities,
        netWorth
    };
}

function calculateIncome() {
    let monthlyIncome = 0;
    data.income.forEach(item => {
        const amount = parseFloat(item.amount) || 0;
        switch(item.frequency) {
            case 'weekly': monthlyIncome += amount * 4.33; break;
            case 'biweekly': monthlyIncome += amount * 2.17; break;
            default: monthlyIncome += amount;
        }
    });
    return monthlyIncome;
}

function calculateBudgeted() {
    let total = 0;
    data.budgetItems.forEach(item => {
        // Calculate monthly equivalent for recurring items
        const amount = parseFloat(item.amount) || 0;
        if (item.recurring) {
            switch(item.frequency) {
                case 'weekly': total += amount * 4.33; break;
                case 'biweekly': total += amount * 2.17; break;
                default: total += amount;
            }
        } else {
            total += amount;
        }
    });
    return total;
}

function calculateSavingsRate() {
    const income = calculateIncome();
    if (income <= 0) return 0;
    
    const savingsTotal = data.assets.savings.reduce((sum, item) => sum + parseFloat(item.amount), 0);
    const investmentTotal = data.assets.investments.reduce((sum, item) => sum + parseFloat(item.amount), 0);
    
    return Math.round(((savingsTotal + investmentTotal) / income) * 100);
}

function calculateTotalSavingsInterest() {
    return data.assets.savings.reduce((sum, account) => {
        const amount = parseFloat(account.amount) || 0;
        const rate = parseFloat(account.interestRate) || 0;
        return sum + (amount * rate / 100 / 12);
    }, 0);
}

function calculateDTI() {
    const income = calculateIncome();
    if (income <= 0) return 0;
    
    // Monthly debt payments (minimum from budget items)
    let monthlyDebt = data.budgetItems
        .filter(item => item.category === 'debt-minimum' || item.category === 'debt-extra')
        .reduce((sum, item) => sum + parseFloat(item.amount), 0);
    
    return Math.round((monthlyDebt / income) * 100);
}


/**
 * Calculate leftover/balance after all budget allocations
 * Returns the amount remaining from income after subtracting total budgeted amounts
 */
function calculateLeftover() {
    const income = calculateIncome();
    const budgeted = calculateBudgeted();
    
    if (income <= 0) return 0;
    
    // Leftover = Income - Budgeted Amounts
    return Math.max(0, income - budgeted);
}

/**
 * Get detailed budget breakdown for display
 * Returns array of budget items with their amounts and percentages
 */
function getBudgetBreakdown() {
    const income = calculateIncome();
    if (income <= 0) return [];
    
    let totalBudgeted = 0;
    data.budgetItems.forEach(item => {
        const amount = parseFloat(item.amount) || 0;
        if (item.recurring) {
            switch(item.frequency) {
                case 'weekly': totalBudgeted += amount * 4.33; break;
                case 'biweekly': totalBudgeted += amount * 2.17; break;
                default: totalBudgeted += amount;
            }
        } else {
            totalBudgeted += amount;
        }
    });
    
    if (totalBudgeted === 0) return [];
    
    // Calculate monthly equivalent for each item and percentage of income
    const breakdown = data.budgetItems.map(item => {
        let monthlyAmount = parseFloat(item.amount) || 0;
        
        if (item.recurring) {
            switch(item.frequency) {
                case 'weekly': monthlyAmount *= 4.33; break;
                case 'biweekly': monthlyAmount *= 2.17; break;
            }
        }
        
        return {
            id: item.id,
            name: item.name || 'Unnamed',
            category: item.category || 'other',
            amount: monthlyAmount,
            percentageOfIncome: (monthlyAmount / income) * 100,
            isRecurring: item.recurring || false
        };
    });
    
    // Sort by amount descending
    return breakdown.sort((a, b) => b.amount - a.amount);
}

// ==================== RENDERING ====================
// ==================== RENDERING ====================

function renderNetWorthDisplay() {
    const totals = calculateTotals();
    
    document.getElementById('netWorthDisplay').textContent = `$${totals.netWorth.toFixed(2)}`;
    document.getElementById('totalAssets').textContent = `$${totals.totalAssets.toFixed(2)}`;
    document.getElementById('totalLiabilities').textContent = `$${totals.totalLiabilities.toFixed(2)}`;
    
    // Calculate debt metrics (only recurring payments count toward monthly)
    const totalMonthlyDebtPayment = data.budgetItems
        .filter(item => item.category.startsWith('debt-') && item.recurring)
        .reduce((sum, item) => sum + convertToMonthlyAmount(item), 0);
    
    const totalDebt = data.liabilities.reduce((sum, debt) => sum + debt.amount, 0);
    const weightedInterest = data.liabilities.reduce((sum, debt) => sum + (debt.amount * debt.interestRate), 0);
    const averageInterestRate = totalDebt > 0 ? weightedInterest / totalDebt : 0;
    
    const totalMonthlyInterest = data.liabilities.reduce((sum, debt) => {
        const monthlyRate = debt.interestRate / 100 / 12;
        return sum + (debt.amount * monthlyRate);
    }, 0);
    
    const totalPayoffMonths = calculatePayoffMonths(totalDebt, totalMonthlyDebtPayment, averageInterestRate / 100 / 12);
    
    const subscript = document.getElementById('liabilitiesSubscript');
    if (totalMonthlyDebtPayment > 0) {
        const payoffText = totalPayoffMonths ? `${totalPayoffMonths} months to pay off total debt` : 'Insufficient payment to pay off debt';
        subscript.textContent = `$${totalMonthlyDebtPayment.toFixed(2)}/mo payments | ${averageInterestRate.toFixed(2)}% avg APR | $${totalMonthlyInterest.toFixed(2)}/mo interest | ${payoffText}`;
    } else {
        subscript.textContent = '';
    }
    
    // Calculate total interest to be paid based on payoff timeline
    const totalInterestCost = calculateTotalInterestCost(totalDebt, totalMonthlyDebtPayment, averageInterestRate / 100 / 12);
    const totalInterestElement = document.getElementById('totalInterestCost');
    if (totalMonthlyDebtPayment > 0 && totalInterestCost > 0) {
        const totalPayment = totalDebt + totalInterestCost;
        totalInterestElement.textContent = `Total interest to pay: $${totalInterestCost.toFixed(2)} | Total amount paid: $${totalPayment.toFixed(2)}`;
    } else {
        totalInterestElement.textContent = '';
    }
    
    // Color coding for net worth
    const display = document.getElementById('netWorthDisplay');
    if (totals.netWorth >= 0) {
        display.style.color = 'var(--success-color)';
    } else {
        display.style.color = 'var(--error-color)';
    }
}

function renderAccountsList(containerId, items) {
    const container = document.getElementById(containerId);
    if (!container) {
        console.error(`Container ${containerId} not found`);
        return;
    }
    
    container.innerHTML = '';
    
    if (!items || items.length === 0) {
        container.innerHTML = '<p class="empty-state">No accounts added</p>';
        return;
    }
    
    items.forEach(item => {
        const div = document.createElement('div');
        div.className = 'account-item';
        div.innerHTML = `
            <span class="account-name">${item.name}</span>
            <span class="account-amount">$${parseFloat(item.amount || 0).toFixed(2)}</span>
            ${item.interestRate ? `<div class="account-meta">${parseFloat(item.interestRate).toFixed(2)}% APY • $${(parseFloat(item.amount || 0) * parseFloat(item.interestRate || 0) / 100 / 12).toFixed(2)}/mo</div>` : ''}
            <div class="account-actions">
                <button class="edit-btn" onclick="handleEditAccount('${containerId}', '${item.id}')" title="Edit">✏️</button>
                <button class="delete-btn" onclick="handleDeleteAccount('${item.id}')" title="Delete">🗑️</button>
            </div>
        `;
        container.appendChild(div);
    });
}

function renderIncomeList() {
    const container = document.getElementById('incomeList');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (data.income.length === 0) {
        container.innerHTML = '<p class="empty-state">No income sources</p>';
        return;
    }
    
    data.income.forEach(item => {
        const div = document.createElement('div');
        div.className = 'income-item';
        let frequencyText = item.frequency === 'monthly' ? 'Monthly' : 
                          item.frequency === 'biweekly' ? 'Bi-Weekly' : 'Weekly';
        
        div.innerHTML = `
            <div class="income-info">
                <span class="income-name">${item.name}</span>
                <span class="income-meta">${frequencyText} - $${parseFloat(item.amount).toFixed(2)}</span>
            </div>
            <div class="account-actions">
                <button class="edit-btn" onclick="handleEditIncome(${item.id})" title="Edit">✏️</button>
                <button class="delete-btn" onclick="handleDeleteIncome(${item.id})" title="Delete">🗑️</button>
            </div>
        `;
        container.appendChild(div);
    });
    
    // Update total income display
    const monthlyIncome = calculateIncome();
    document.getElementById('totalIncome').textContent = `$${monthlyIncome.toFixed(2)}`;
}

function renderDebtsList() {
    const container = document.getElementById('debtsList');
    if (!container) {
        console.error('Debts list container not found');
        return;
    }
    
    container.innerHTML = '';
    
    if (!data.liabilities || data.liabilities.length === 0) {
        container.innerHTML = '<p class="empty-state">No debts added</p>';
        return;
    }
    
    // Calculate total monthly debt payments (only recurring payments count)
    data.liabilities.forEach(debt => {
        const monthlyPayment = data.budgetItems
            .filter(item => item.category.startsWith('debt-') && item.recurring && item.allocationTargetId && normalizeId(item.allocationTargetId) === normalizeId(debt.id))
            .reduce((sum, item) => sum + convertToMonthlyAmount(item), 0);
        const interestRateMonthly = debt.interestRate / 100 / 12;
        const monthlyInterest = debt.amount * interestRateMonthly;
        const payoffMonths = calculatePayoffMonths(debt.amount, monthlyPayment, interestRateMonthly);
        const originalBalance = debt.amount + debt.totalPaymentsMade;
        
        const div = document.createElement('div');
        div.className = 'account-item debt-item';
        div.innerHTML = `
            <div class="debt-info">
                <span class="account-name">${debt.name}</span>
                <span class="account-amount">$${parseFloat(debt.amount).toFixed(2)}</span>
                <div class="debt-details">
                    <span class="debt-start">Original: $${originalBalance.toFixed(2)}</span>
                    <span class="debt-paid">Paid: $${debt.totalPaymentsMade.toFixed(2)}</span>
                    <span class="debt-rate">${debt.interestRate.toFixed(2)}% APR</span>
                    <span class="debt-interest">Monthly interest: $${monthlyInterest.toFixed(2)}</span>
                    ${payoffMonths ? `<span class="debt-payoff">${payoffMonths} months to pay off</span>` : ''}
                </div>
            </div>
            <div class="account-actions">
                <button class="edit-btn" onclick="handleEditAccount('debtsList', '${debt.id}')" title="Edit">✏️</button>
                <button class="delete-btn" onclick="handleDeleteAccount('${debt.id}')" title="Delete">🗑️</button>
            </div>
        `;
        container.appendChild(div);
    });
}

function calculatePayoffMonths(principal, monthlyPayment, monthlyRate) {
    if (monthlyPayment <= 0 || principal <= 0) return null;
    if (monthlyRate <= 0) {
        // No interest, simple division
        return Math.ceil(principal / monthlyPayment);
    }
    
    // Check if payment covers interest
    const monthlyInterest = principal * monthlyRate;
    if (monthlyPayment <= monthlyInterest) {
        return null; // Will never pay off
    }
    
    // Amortization formula: n = log(P / (P - PV * r)) / log(1 + r)
    const numerator = Math.log(monthlyPayment / (monthlyPayment - principal * monthlyRate));
    const denominator = Math.log(1 + monthlyRate);
    const months = numerator / denominator;
    
    return Math.ceil(months);
}

function addMonths(date, count) {
    const result = new Date(date);
    result.setMonth(result.getMonth() + count);
    return result;
}

function processSavingsInterest(now) {
    let interestApplied = false;
    data.assets.savings.forEach(account => {
        if (!account.interestRate || account.amount <= 0) return;
        const lastDate = account.lastInterestApplied ? new Date(account.lastInterestApplied) : new Date();
        let nextDue = addMonths(lastDate, 1);

        while (now >= nextDue) {
            const monthlyRate = account.interestRate / 100 / 12;
            const interestAmount = validateFinancialValue(account.amount * monthlyRate);
            if (interestAmount > 0) {
                account.amount = validateFinancialValue(account.amount + interestAmount);
                const adjustment = {
                    id: Date.now(),
                    timestamp: new Date().toISOString(),
                    type: 'savings-interest',
                    reason: `Monthly interest for ${account.name}`,
                    action: '+'
                };
                data.adjustments.unshift(adjustment);
                saveHistory();
                interestApplied = true;
            }
            account.lastInterestApplied = nextDue.toISOString();
            nextDue = addMonths(nextDue, 1);
        }
    });
    return interestApplied;
}

function convertToMonthlyAmount(item) {
    if (!item.recurring) return item.amount || 0;
    switch (item.frequency) {
        case 'weekly':
            return (item.amount || 0) * 52 / 12;
        case 'biweekly':
            return (item.amount || 0) * 26 / 12;
        default:
            return item.amount || 0;
    }
}

function calculateTotalInterestCost(principal, monthlyPayment, monthlyRate) {
    const months = calculatePayoffMonths(principal, monthlyPayment, monthlyRate);
    if (!months || monthlyPayment <= 0 || principal <= 0) return 0;
    
    if (monthlyRate <= 0) {
        // No interest
        return 0;
    }
    
    // Total paid = months * monthlyPayment
    // Total interest = Total paid - principal
    const totalPaid = months * monthlyPayment;
    const totalInterest = totalPaid - principal;
    
    return Math.max(0, totalInterest); // Ensure non-negative
}

function updateAllocationTargetOptions() {
    const budgetCategory = document.getElementById('budgetCategory');
    const allocationTarget = document.getElementById('allocationTarget');
    if (!budgetCategory || !allocationTarget) return;

    allocationTarget.innerHTML = '<option value="">-- Select target --</option>';
    if (!budgetCategory.value) {
        allocationTarget.style.display = 'none';
        allocationTarget.disabled = true;
        allocationTarget.value = '';
        return;
    }

    if (budgetCategory.value.startsWith('debt-')) {
        data.liabilities.forEach(debt => {
            const option = document.createElement('option');
            option.value = debt.id;
            option.textContent = debt.name;
            allocationTarget.appendChild(option);
        });
        allocationTarget.style.display = 'inline-block';
        allocationTarget.disabled = false;
    } else if (budgetCategory.value.startsWith('savings-')) {
        data.assets.savings.forEach(account => {
            const option = document.createElement('option');
            option.value = account.id;
            option.textContent = account.name;
            allocationTarget.appendChild(option);
        });
        allocationTarget.style.display = 'inline-block';
        allocationTarget.disabled = false;
    } else if (budgetCategory.value.startsWith('investing-')) {
        data.assets.investments.forEach(account => {
            const option = document.createElement('option');
            option.value = account.id;
            option.textContent = account.name;
            allocationTarget.appendChild(option);
        });
        allocationTarget.style.display = 'inline-block';
        allocationTarget.disabled = false;
    } else {
        allocationTarget.style.display = 'none';
        allocationTarget.disabled = true;
        allocationTarget.value = '';
    }
}

function renderBudgetList() {
    const container = document.getElementById('budgetList');
    if (!container) {
        console.error('Budget list container not found');
        return;
    }
    
    container.innerHTML = '';
    
    if (data.budgetItems.length === 0) {
        container.innerHTML = '<p class="empty-state">No budget items</p>';
    } else {
        data.budgetItems.forEach(item => {
            const div = document.createElement('div');
            div.className = 'budget-item';
            
            let frequencyText = item.recurring ? 
                (item.frequency === 'weekly' ? 'Weekly' : item.frequency === 'biweekly' ? 'Bi-Weekly' : `Monthly (Day ${item.dayOfMonth})`) : 'One-time';
            
            // Get debt name if allocated
            let debtLabel = '';
            let targetLabel = '';
            if (item.allocationTargetId) {
                let targetAccount = null;
                if (item.target === 'liabilities') {
                    targetAccount = data.liabilities.find(d => normalizeId(d.id) === normalizeId(item.allocationTargetId));
                } else if (item.target === 'assets.savings') {
                    targetAccount = data.assets.savings.find(a => normalizeId(a.id) === normalizeId(item.allocationTargetId));
                } else if (item.target === 'assets.investments') {
                    targetAccount = data.assets.investments.find(a => normalizeId(a.id) === normalizeId(item.allocationTargetId));
                }
                if (targetAccount) {
                    targetLabel = ` → ${targetAccount.name}`;
                }
            }
            
            div.innerHTML = `
                <div class="budget-info">
                    <span class="budget-category">${item.category}</span>
                    <div class="budget-details">
                        <span class="budget-name">${item.name || item.category}</span>
                        <span class="budget-meta">${frequencyText} - $${parseFloat(item.amount).toFixed(2)}${targetLabel}</span>
                    </div>
                </div>
                <div class="account-actions">
                    <button class="edit-btn" onclick="handleEditBudgetItem('${item.id}')" title="Edit">✏️</button>
                    <button class="delete-btn" onclick="handleDeleteBudgetItem('${item.id}')" title="Delete">🗑️</button>
                </div>
            `;
            container.appendChild(div);
        });
    }
    
    const budgeted = calculateBudgeted();
    document.getElementById('totalBudgeted').textContent = `$${budgeted.toFixed(2)}`;
    
    // Update progress bar
    const income = calculateIncome();
    const percentage = income > 0 ? Math.min((budgeted / income) * 100, 100) : 0;
    document.getElementById('budgetProgress').style.width = `${percentage}%`;
    document.getElementById('budgetPercentage').textContent = `${Math.round(percentage)}%`;
}

function renderMetrics() {
    const savingsRate = calculateSavingsRate();
    const estimatedSavingsInterest = calculateTotalSavingsInterest();
    const dti = calculateDTI();
    const budgeted = calculateBudgeted();
    const income = calculateIncome();
    
    document.getElementById('savingsRate').textContent = `${savingsRate}%`;
    document.getElementById('totalSavingsInterest').textContent = `$${estimatedSavingsInterest.toFixed(2)}/mo`;
    document.getElementById('dtiRatio').textContent = `${dti}%`;
    
    if (income > 0) {
        const utilization = Math.min((budgeted / income) * 100, 100);
        document.getElementById('budgetUtilization').textContent = `${Math.round(utilization)}%`;
        
        // Color coding for DTI health
        const dtiElement = document.getElementById('dtiRatio');
        if (dti <= 20) {
            dtiElement.style.color = 'var(--success-color)';
        } else if (dti <= 36) {
            dtiElement.style.color = 'var(--warning-color)';
        } else {
            dtiElement.style.color = 'var(--error-color)';
        }
    }
}

function renderWelcomeMessage() {
    const welcome = document.getElementById('welcomeMessage');
    if (welcome && data.assets.savings.length === 0 && 
        data.assets.investments.length === 0 && data.liabilities.length === 0) {
        welcome.style.display = 'block';
    } else {
        welcome.style.display = 'none';
    }
}
    
    // Render budget breakdown
    const breakdown = getBudgetBreakdown();
    renderBudgetBreakdown(breakdown);

/**
 * Render detailed budget breakdown list showing where money is allocated
 */
function renderBudgetBreakdown(breakdown) {
    const container = document.getElementById('budgetBreakdownList');
    if (!container) return;

    container.innerHTML = '';

    if (!breakdown || breakdown.length === 0) {
        container.innerHTML = '<p class="empty-state">No budget allocations</p>';
        return;
    }

    breakdown.forEach(item => {
        const div = document.createElement('div');
        div.className = 'budget-breakdown-item';
        div.innerHTML = `
            <span class="breakdown-name">${item.name}</span>
            <span class="breakdown-amount">$${item.amount.toFixed(2)}</span>
            <small>${item.percentageOfIncome.toFixed(1)}% of income</small>
        `;
        container.appendChild(div);
    });
}



// ==================== EVENT HANDLERS ====================

function handleSavingsSubmit(e) {
    e.preventDefault();
    
    const nameInput = document.getElementById('savingsName');
    const amountInput = document.getElementById('savingsAmount');
    const interestRateInput = document.getElementById('savingsInterestRate');
    
    if (!nameInput.value || !amountInput.value) {
        console.error('Savings form submitted without values');
        return;
    }
    
    const name = nameInput.value.trim();
    const amount = parseFloat(amountInput.value) || 0;
    const interestRate = parseFloat(interestRateInput.value) || 0;
    
    data.assets.savings.push({
        id: Date.now(),
        name,
        amount,
        interestRate,
        lastInterestApplied: new Date().toISOString()
    });
    
    saveData();
    renderAccountsList('savingsList', data.assets.savings);
    renderNetWorthDisplay();
    renderMetrics();
    renderWelcomeMessage();
    updateAllocationTargetOptions();
    
    nameInput.value = '';
    amountInput.value = '';
    interestRateInput.value = '';
    showToast(`Added ${name}: $${amount.toFixed(2)}`);
}

function handleInvestmentSubmit(e) {
    e.preventDefault();
    
    const nameInput = document.getElementById('investmentName');
    const amountInput = document.getElementById('investmentAmount');
    
    if (!nameInput.value || !amountInput.value) return;
    
    const name = nameInput.value.trim();
    const amount = parseFloat(amountInput.value) || 0;
    
    data.assets.investments.push({
        id: Date.now(),
        name,
        amount
    });
    
    saveData();
    renderAccountsList('savingsList', data.assets.savings);
    renderAccountsList('investmentsList', data.assets.investments);
    renderNetWorthDisplay();
    renderMetrics();
    renderWelcomeMessage();
    updateAllocationTargetOptions();
    
    nameInput.value = '';
    amountInput.value = '';
    showToast(`Added ${name}: $${amount.toFixed(2)}`);
}

function handleDebtSubmit(e) {
    e.preventDefault();
    
    const nameInput = document.getElementById('debtName');
    const amountInput = document.getElementById('debtAmount');
    const interestRateInput = document.getElementById('debtInterestRate');
    
    if (!nameInput.value || !amountInput.value || !interestRateInput.value) {
        console.error('Debt form submitted without values');
        return;
    }
    
    const name = nameInput.value.trim();
    const amount = parseFloat(amountInput.value) || 0;
    const interestRate = parseFloat(interestRateInput.value) || 0;
    
    data.liabilities.push({
        id: Date.now(),
        name,
        amount,
        interestRate,
        totalPaymentsMade: 0
    });
    
    saveData();
    renderAccountsList('savingsList', data.assets.savings);
    renderAccountsList('investmentsList', data.assets.investments);
    renderDebtsList();
    renderNetWorthDisplay();
    renderMetrics();
    renderWelcomeMessage();
    updateAllocationTargetOptions();
    
    nameInput.value = '';
    amountInput.value = '';
    interestRateInput.value = '';
    showToast(`Added ${name}: $${amount.toFixed(2)}`);
}

function handleIncomeSubmit(e) {
    e.preventDefault();
    
    const sourceInput = document.getElementById('incomeSource');
    const amountInput = document.getElementById('incomeAmount');
    const frequencySelect = document.getElementById('incomeFrequency');
    
    if (!sourceInput.value || !amountInput.value) return;
    
    const name = sourceInput.value.trim();
    const amount = parseFloat(amountInput.value) || 0;
    const frequency = frequencySelect.value;
    
    data.income.push({
        id: Date.now(),
        name,
        amount,
        frequency
    });
    
    saveData();
    renderIncomeList();
    renderMetrics();
    renderWelcomeMessage();
    
    sourceInput.value = '';
    amountInput.value = '';
    showToast(`Added ${name}`);
}

function handleBudgetSubmit(e) {
    e.preventDefault();
    
    const categorySelect = document.getElementById('budgetCategory');
    const amountInput = document.getElementById('budgetAmount');
    const isRecurringCheck = document.getElementById('isRecurring');
    const frequencySelect = document.getElementById('paymentFrequency');
    const dayOfMonthInput = document.getElementById('dayOfMonth');
    const allocationTargetSelect = document.getElementById('allocationTarget');
    
    if (!categorySelect.value || !amountInput.value) return;
    
    // Require target selection for asset/debt allocations
    if ((categorySelect.value.startsWith('debt-') || categorySelect.value.startsWith('savings-') || categorySelect.value.startsWith('investing-')) && !allocationTargetSelect.value) {
        showToast('Please select the target account or debt for this allocation', 'warning');
        return;
    }
    
    const amount = parseFloat(amountInput.value) || 0;
    const isRecurring = isRecurringCheck.checked;
    const frequency = isRecurring ? (frequencySelect.value || 'monthly') : '';
    const dayOfMonth = (isRecurring && frequency === 'monthly') ? parseInt(dayOfMonthInput.value) || 1 : null;
    
    let suggestion = '';
    switch(categorySelect.value) {
        case 'housing': suggestion = 'Rent/Mortgage'; break;
        case 'food': suggestion = 'Groceries'; break;
        case 'debt-minimum': suggestion = 'Minimum Payment'; break;
        case 'investing-401k': suggestion = '401k Contribution'; break;
    }
    
    if (suggestion) {
        document.getElementById('autoFillHint').textContent = `Suggested name: "${suggestion}"`;
        document.getElementById('autoFillHint').style.display = 'block';
    } else {
        document.getElementById('autoFillHint').style.display = 'none';
    }
    
    // Determine target and type for balance-affecting categories
    let target = null;
    let type = null;
    if (categorySelect.value.startsWith('savings-')) {
        target = 'assets.savings';
        type = 'addition';
    } else if (categorySelect.value.startsWith('investing-')) {
        target = 'assets.investments';
        type = 'addition';
    } else if (categorySelect.value.startsWith('debt-')) {
        target = 'liabilities';
        type = 'subtraction';
    }
    
    data.budgetItems.push({
        id: Date.now(),
        category: categorySelect.value,
        name: suggestion || categorySelect.value.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()),
        amount,
        recurring: isRecurring,
        frequency,
        dayOfMonth,
        target,
        type,
        lastApplied: null,
        allocationTargetId: allocationTargetSelect.value || null
    });
    
    // Apply one-time allocations immediately for savings, investments, and debt
    if (target && !isRecurring) {
        const applied = applyAllocation(data.budgetItems[data.budgetItems.length - 1]);
        if (!applied) {
            showToast('Allocation target was not found. Please choose a valid target.', 'warning');
        }
    }

    saveData();
    renderAccountsList('savingsList', data.assets.savings);
    renderAccountsList('investmentsList', data.assets.investments);
    renderDebtsList();
    renderNetWorthDisplay();
    renderBudgetList();
    renderMetrics();
    renderWelcomeMessage();
    
    categorySelect.value = '';
    amountInput.value = '';
    dayOfMonthInput.value = '';
    allocationTargetSelect.value = '';
    allocationTargetSelect.style.display = 'none';
}

function handleAdjustmentSubmit(e) {
    e.preventDefault();
    
    const typeSelect = document.getElementById('adjustmentType');
    const reasonInput = document.getElementById('adjustmentReason');
    
    if (!typeSelect.value) return;
    
    // Parse adjustment type
    let category, action;
    if (typeSelect.value.startsWith('savings-')) {
        category = 'assets.savings';
        action = typeSelect.value === 'savings-decrease' ? '-' : '+';
    } else if (typeSelect.value.startsWith('investing-')) {
        category = 'assets.investments';
        action = typeSelect.value === 'investing-decrease' ? '-' : '+';
    } else if (typeSelect.value.startsWith('debt-')) {
        category = 'liabilities';
        action = typeSelect.value === 'debt-decrease' ? '-' : '+';
    }
    
    // For this MVP, we'll track adjustments in history for undo functionality
    const adjustment = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        type: typeSelect.value,
        reason: reasonInput.value.trim() || 'No reason provided',
        action: action
    };
    
    data.adjustments.unshift(adjustment);
    saveHistory();
    
    // Show in history
    const historyDiv = document.getElementById('adjustmentHistory');
    if (historyDiv) {
        historyDiv.innerHTML += `<div class="history-item">
            <span>${new Date(adjustment.timestamp).toLocaleString()}</span>
            <span>${typeSelect.value.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}</span>
        </div>`;
    }
    
    showToast('Adjustment recorded');
}

function handleUndoLast() {
    if (data.adjustments.length === 0) {
        showToast('No adjustments to undo', 'warning');
        return;
    }
    
    const lastAdjustment = data.adjustments[0];
    // In a full implementation, we would reverse the financial impact
    // For now, we just remove from history
    data.adjustments.shift();
    saveHistory();
    
    showToast('Undo action recorded');
}

function handleResetAll() {
    if (!confirm('Are you sure you want to reset all values? This cannot be undone.')) return;
    
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(HISTORY_KEY);
    
    // Reset data structure
    data = {
        assets: { savings: [], investments: [] },
        liabilities: [],
        income: [],
        budgetItems: [],
        adjustments: []
    };
    
    location.reload();
}

// ==================== INITIALIZATION ====================


// ==================== EDIT & DELETE HANDLERS ====================

function handleEditAccount(containerId, accountId) {
    accountId = normalizeId(accountId);
    let accountToEdit = null;

    if (containerId === 'savingsList') {
        accountToEdit = data.assets.savings.find(a => normalizeId(a.id) === accountId);
    } else if (containerId === 'investmentsList') {
        accountToEdit = data.assets.investments.find(a => normalizeId(a.id) === accountId);
    } else if (containerId === 'debtsList') {
        accountToEdit = data.liabilities.find(a => normalizeId(a.id) === accountId);
    }

    if (!accountToEdit) {
        showToast('Account not found', 'error');
        return;
    }

    const modal = document.getElementById('editModal');
    document.getElementById('editType').value = 'account';
    document.getElementById('editContainerId').value = containerId;
    document.getElementById('editId').value = accountId;
    document.getElementById('editModalTitle').textContent = containerId === 'debtsList' ? 'Edit Debt' : containerId === 'savingsList' ? 'Edit Savings Account' : 'Edit Investment Account';
    document.getElementById('editName').value = accountToEdit.name;
    document.getElementById('editAmount').value = accountToEdit.amount;
    document.getElementById('editInterestRateLabel').style.display = 'block';
    document.getElementById('editInterestRate').value = accountToEdit.interestRate || '';
    modal.classList.remove('hidden');
}

function handleDeleteAccount(accountId) {
    accountId = normalizeId(accountId);
    if (!confirm('Are you sure you want to delete this account? This cannot be undone.')) return;
    
    let deleted = false;
    let containerId = null;
    
    if (data.assets.savings.some(a => normalizeId(a.id) === accountId)) {
        data.assets.savings = data.assets.savings.filter(a => normalizeId(a.id) !== accountId);
        containerId = 'savingsList';
        deleted = true;
    } else if (data.assets.investments.some(a => normalizeId(a.id) === accountId)) {
        data.assets.investments = data.assets.investments.filter(a => normalizeId(a.id) !== accountId);
        containerId = 'investmentsList';
        deleted = true;
    } else if (data.liabilities.some(a => normalizeId(a.id) === accountId)) {
        data.liabilities = data.liabilities.filter(a => normalizeId(a.id) !== accountId);
        containerId = 'debtsList';
        deleted = true;
    }
    
    if (deleted) {
        saveData();
        showToast(`Deleted ${containerId.replace('List', '').toLowerCase()} account`, 'success');
        
        // Re-render all lists for consistency
        renderAccountsList('savingsList', data.assets.savings);
        renderAccountsList('investmentsList', data.assets.investments);
        renderDebtsList();
        renderNetWorthDisplay();
    } else {
        showToast('Account not found', 'error');
    }
}

// ==================== INCOME EDIT & DELETE HANDLERS ====================

function handleEditIncome(incomeId) {
    incomeId = normalizeId(incomeId);
    const income = data.income.find(i => normalizeId(i.id) === incomeId);
    if (!income) {
        showToast('Income source not found', 'error');
        return;
    }

    const modal = document.getElementById('editModal');
    document.getElementById('editType').value = 'income';
    document.getElementById('editContainerId').value = '';
    document.getElementById('editId').value = incomeId;
    document.getElementById('editModalTitle').textContent = 'Edit Income Source';
    document.getElementById('editName').value = income.name;
    document.getElementById('editAmount').value = income.amount;
    document.getElementById('editInterestRateLabel').style.display = 'none';
    modal.classList.remove('hidden');
}

function handleDeleteIncome(incomeId) {
    incomeId = normalizeId(incomeId);
    if (!confirm('Are you sure you want to delete this income source?')) return;
    
    const index = data.income.findIndex(i => normalizeId(i.id) === incomeId);
    if (index !== -1) {
        data.income.splice(index, 1);
        saveData();
        showToast('Deleted income source', 'success');
        renderIncomeList();
        renderMetrics(); // Recalculate metrics
    }
}

// ==================== BUDGET ITEM EDIT & DELETE HANDLERS ====================

function handleEditBudgetItem(budgetId) {
    budgetId = normalizeId(budgetId);
    const budgetItem = data.budgetItems.find(b => normalizeId(b.id) === budgetId);
    if (!budgetItem) {
        showToast('Budget item not found', 'error');
        return;
    }

    const modal = document.getElementById('editModal');
    document.getElementById('editType').value = 'budget';
    document.getElementById('editContainerId').value = '';
    document.getElementById('editId').value = budgetId;
    document.getElementById('editModalTitle').textContent = 'Edit Budget Item';
    document.getElementById('editName').value = budgetItem.name;
    document.getElementById('editAmount').value = budgetItem.amount;
    document.getElementById('editInterestRateLabel').style.display = 'none';
    modal.classList.remove('hidden');
}

function handleDeleteBudgetItem(budgetId) {
    budgetId = normalizeId(budgetId);
    if (!confirm('Are you sure you want to delete this budget item?')) return;
    
    const index = data.budgetItems.findIndex(b => normalizeId(b.id) === budgetId);
    if (index !== -1) {
        data.budgetItems.splice(index, 1);
        saveData();
        showToast('Deleted budget item', 'success');
        renderBudgetList();
        renderMetrics(); // Recalculate metrics
    }
}

function saveEditModal(e) {
    e.preventDefault();

    const type = document.getElementById('editType').value;
    const id = normalizeId(document.getElementById('editId').value);
    const containerId = document.getElementById('editContainerId').value;
    const name = document.getElementById('editName').value.trim();
    const amount = validateFinancialValue(document.getElementById('editAmount').value);
    const interestRate = parseFloat(document.getElementById('editInterestRate').value) || 0;

    if (!name) {
        showToast('Name is required', 'warning');
        return;
    }

    let updated = false;
    if (type === 'account') {
        let collection = null;
        if (containerId === 'savingsList') collection = data.assets.savings;
        else if (containerId === 'investmentsList') collection = data.assets.investments;
        else if (containerId === 'debtsList') collection = data.liabilities;

        if (collection) {
            const index = collection.findIndex(item => normalizeId(item.id) === id);
            if (index !== -1) {
                collection[index].name = name;
                collection[index].amount = amount;
                collection[index].interestRate = interestRate;
                updated = true;
            }
        }
    } else if (type === 'income') {
        const index = data.income.findIndex(item => normalizeId(item.id) === id);
        if (index !== -1) {
            data.income[index].name = name;
            data.income[index].amount = amount;
            updated = true;
        }
    } else if (type === 'budget') {
        const index = data.budgetItems.findIndex(item => normalizeId(item.id) === id);
        if (index !== -1) {
            data.budgetItems[index].name = name;
            data.budgetItems[index].amount = amount;
            updated = true;
        }
    }

    if (updated) {
        saveData();
        showToast('Changes saved', 'success');
        if (type === 'account') {
            if (containerId === 'debtsList') {
                renderDebtsList();
            } else {
                renderAccountsList(containerId, containerId === 'savingsList' ? data.assets.savings : data.assets.investments);
            }
            updateAllocationTargetOptions();
            renderNetWorthDisplay();
            renderMetrics();
            renderWelcomeMessage();
        } else if (type === 'income') {
            renderIncomeList();
            renderMetrics();
        } else if (type === 'budget') {
            renderBudgetList();
            renderMetrics();
        }
    }

    closeEditModal();
}

// ==================== RECURRING ALLOCATIONS PROCESSING ====================

function processRecurringAllocations() {
    const now = new Date();
    const currentDay = now.getDate();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    processSavingsInterest(now);
    
    data.budgetItems.forEach(item => {
        if (!item.recurring || !item.target || !item.type) return;
        
        const lastApplied = item.lastApplied ? new Date(item.lastApplied) : null;
        const daysSinceLast = lastApplied ? Math.floor((now - lastApplied) / (1000 * 60 * 60 * 24)) : Infinity;
        let shouldApply = false;
        
        if (item.frequency === 'monthly' && item.dayOfMonth) {
            const isNewMonth = !lastApplied || lastApplied.getMonth() !== currentMonth || lastApplied.getFullYear() !== currentYear;
            shouldApply = isNewMonth && currentDay === item.dayOfMonth;
        } else if (item.frequency === 'weekly') {
            shouldApply = !lastApplied || daysSinceLast >= 7;
        } else if (item.frequency === 'biweekly') {
            shouldApply = !lastApplied || daysSinceLast >= 14;
        }
        
        if (shouldApply) {
            applyAllocation(item);
            item.lastApplied = now.toISOString();
            showToast(`Applied recurring ${item.name}: ${item.type === 'addition' ? '+' : '-'}$${item.amount.toFixed(2)}`, 'success');
        }
    });
    
    saveData();
}

function applyAllocation(item) {
    const amount = item.amount;
    let applied = false;

    if (item.target === 'assets.savings' && item.type === 'addition') {
        if (item.allocationTargetId) {
            const targetAccount = data.assets.savings.find(a => normalizeId(a.id) === normalizeId(item.allocationTargetId));
            if (targetAccount) {
                targetAccount.amount = validateFinancialValue(targetAccount.amount + amount);
                applied = true;
            }
        }
    } else if (item.target === 'assets.investments' && item.type === 'addition') {
        if (item.allocationTargetId) {
            const targetAccount = data.assets.investments.find(a => normalizeId(a.id) === normalizeId(item.allocationTargetId));
            if (targetAccount) {
                targetAccount.amount = validateFinancialValue(targetAccount.amount + amount);
                applied = true;
            }
        }
    } else if (item.target === 'liabilities' && item.type === 'subtraction') {
        if (item.allocationTargetId) {
            const targetDebt = data.liabilities.find(d => normalizeId(d.id) === normalizeId(item.allocationTargetId));
            if (targetDebt) {
                targetDebt.amount = validateFinancialValue(targetDebt.amount - amount);
                targetDebt.totalPaymentsMade = validateFinancialValue(targetDebt.totalPaymentsMade + amount);
                if (targetDebt.amount < 0) targetDebt.amount = 0;
                applied = true;
            }
        }
    }

    if (applied) {
        const adjustment = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            type: item.type === 'addition' ? (item.target === 'assets.savings' ? 'savings-increase' : 'investing-increase') : 'debt-decrease',
            reason: `${item.recurring ? 'Recurring' : 'One-time'} ${item.name} allocation`,
            action: item.type === 'addition' ? '+' : '-'
        };
        data.adjustments.unshift(adjustment);
        saveHistory();
    }
}

function init() {
    loadData();
    loadHistory();
    processRecurringAllocations(); // Process any pending recurring allocations
    
    // Render all components
    renderNetWorthDisplay();
    renderAccountsList('savingsList', data.assets.savings);
    renderAccountsList('investmentsList', data.assets.investments);
    renderDebtsList();
    renderIncomeList();
    renderBudgetList();
    renderMetrics();
    renderWelcomeMessage();
    
    // Setup event listeners
    document.getElementById('addSavingsForm')?.addEventListener('submit', handleSavingsSubmit);
    document.getElementById('addInvestmentForm')?.addEventListener('submit', handleInvestmentSubmit);
    document.getElementById('addDebtForm')?.addEventListener('submit', handleDebtSubmit);
    document.getElementById('incomeForm')?.addEventListener('submit', handleIncomeSubmit);
    document.getElementById('budgetForm')?.addEventListener('submit', handleBudgetSubmit);
    document.getElementById('adjustmentForm')?.addEventListener('submit', handleAdjustmentSubmit);

    const recurringCheckbox = document.getElementById('isRecurring');
    const paymentFrequency = document.getElementById('paymentFrequency');
    const dayOfMonthInput = document.getElementById('dayOfMonth');
    if (recurringCheckbox && paymentFrequency) {
        paymentFrequency.disabled = !recurringCheckbox.checked;
        if (recurringCheckbox.checked && !paymentFrequency.value) {
            paymentFrequency.value = 'monthly';
        }
        recurringCheckbox.addEventListener('change', () => {
            paymentFrequency.disabled = !recurringCheckbox.checked;
            if (recurringCheckbox.checked && !paymentFrequency.value) {
                paymentFrequency.value = 'monthly';
            }
            // Show/hide dayOfMonth based on frequency
            if (paymentFrequency.value === 'monthly' && recurringCheckbox.checked) {
                dayOfMonthInput.style.display = 'inline-block';
                dayOfMonthInput.disabled = false;
            } else {
                dayOfMonthInput.style.display = 'none';
                dayOfMonthInput.disabled = true;
            }
        });
        
        paymentFrequency.addEventListener('change', () => {
            if (paymentFrequency.value === 'monthly' && recurringCheckbox.checked) {
                dayOfMonthInput.style.display = 'inline-block';
                dayOfMonthInput.disabled = false;
            } else {
                dayOfMonthInput.style.display = 'none';
                dayOfMonthInput.disabled = true;
            }
        });
        
        // Initialize display
        if (paymentFrequency.value === 'monthly' && recurringCheckbox.checked) {
            dayOfMonthInput.style.display = 'inline-block';
            dayOfMonthInput.disabled = false;
        } else {
            dayOfMonthInput.style.display = 'none';
            dayOfMonthInput.disabled = true;
        }
    }
    
    // Setup debt target dropdown for budget category
    const budgetCategory = document.getElementById('budgetCategory');
    const allocationTarget = document.getElementById('allocationTarget');

    if (budgetCategory && allocationTarget) {
        budgetCategory.addEventListener('change', updateAllocationTargetOptions);
        updateAllocationTargetOptions();
        setInterval(processRecurringAllocations, 60 * 60 * 1000); // Check recurring allocations hourly
    }
    
    document.getElementById('undoLast')?.addEventListener('click', handleUndoLast);
    document.getElementById('resetAll')?.addEventListener('click', handleResetAll);
    document.getElementById('editModalForm')?.addEventListener('submit', saveEditModal);
    document.getElementById('getStartedBtn')?.addEventListener('click', () => {
        document.getElementById('welcomeMessage').style.display = 'none';
    });
}

// Run when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
