// ═══════════════════════════════════════════════
//  Student Loan Payment Tracker — Full Version
//  Features: Extra Payments · What-If Calculator ·
//  Snowball/Avalanche · Milestones · Export/Backup ·
//  Variable Rates · Loan Notes · Multiple Frequencies
// ═══════════════════════════════════════════════

const STORAGE_KEY = 'slt_data_v4';

// ── Data Model ──
function getDefaultData() {
    return {
        loans: [],
        history: [],
        lastPaymentDate: null,
        created: Date.now(),
        version: 4,
        milestones: [
            { name: 'Pay off 1st loan', type: 'first', hit: false },
            { name: '50% debt reduction', type: 'percent', target: 50, hit: false },
            { name: '75% debt reduction', type: 'percent', target: 75, hit: false },
            { name: 'Debt-free!', type: 'all', hit: false },
        ],
        customMilestones: []
    };
}

let data = getDefaultData();

// ── Local Storage ──
function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
function load() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        data = JSON.parse(stored);
        if (!data.history) data.history = [];
        if (!data.lastPaymentDate) data.lastPaymentDate = null;
        if (!data.milestones) data.milestones = getDefaultData().milestones;
        if (!data.customMilestones) data.customMilestones = [];
        migrateVersions();
    }
}

function migrateVersions() {
    if (!data.version || data.version < 2) {
        if (Array.isArray(data.loans) && !data.history) data.history = [];
    }
    if (data.version < 3) {
        data.loans.forEach(l => {
            if (!l.originalBalance) l.originalBalance = l.balance;
            if (!l.paymentFrequency) l.paymentFrequency = 'monthly';
            if (!l.lender) l.lender = '';
            if (!l.loanType) l.loanType = '';
            if (!l.notes) l.notes = '';
            if (!l.variableRate) l.variableRate = false;
            if (!l.rates) l.rates = [{ date: new Date().toISOString(), rate: l.rate }];
        });
    }
    if (data.version < 4) {
        if (!data.customMilestones) data.customMilestones = [];
        if (!data.milestones) data.milestones = getDefaultData().milestones;
    }
    data.version = 4;
    save();
}

// ── Frequency Helpers ──
function getAnnualPayments(freq) {
    switch (freq) {
        case 'biweekly': return 26;
        case 'twice-monthly': return 24;
        default: return 12;
    }
}

function getPaymentPerCycle(freq) {
    // For biweekly: payment is half the monthly
    // For twice-monthly: payment is split into two
    return 1;
}

function effectiveMonthlyPayment(loan) {
    const freq = loan.paymentFrequency || 'monthly';
    const annual = getAnnualPayments(freq);
    // Convert: if biweekly $130, that's $130*26/12 per month
    return loan.payment * annual / 12;
}

// ── Calculations ──
function calcMonthlyInterest(balance, annualRate) {
    return balance * (annualRate / 100 / 12);
}

function getCurrentRate(loan) {
    if (!loan.variableRate || !loan.rates || loan.rates.length === 0) return loan.rate;
    // Find the most recent rate that is <= now
    const sorted = [...loan.rates].sort((a, b) => new Date(b.date) - new Date(a.date));
    for (const r of sorted) {
        if (new Date(r.date) <= new Date()) return r.rate;
    }
    return sorted[0].rate;
}

function calcPayoffMonths(balance, annualRate, monthlyPayment) {
    if (monthlyPayment <= 0) return Infinity;
    const mr = annualRate / 100 / 12;
    if (mr <= 0) return Math.ceil(balance / monthlyPayment);
    if (monthlyPayment <= balance * mr) return Infinity;
    return Math.ceil(Math.log(monthlyPayment / (monthlyPayment - balance * mr)) / Math.log(1 + mr));
}

function calcTotalInterestOverLife(balance, annualRate, monthlyPayment) {
    const months = calcPayoffMonths(balance, annualRate, monthlyPayment);
    if (months === Infinity) return Infinity;
    return months * monthlyPayment - balance;
}

function simulatePayoff(loan, extraMonthly = 0, extraMultiplier = 1) {
    const currentRate = getCurrentRate(loan);
    const monthlyPayment = loan.payment * extraMultiplier + extraMonthly;
    let balance = loan.balance;
    let totalInterest = 0;
    let months = 0;

    while (balance > 0.01 && months < 720) {
        const interest = balance * (currentRate / 100 / 12);
        const payment = Math.min(monthlyPayment, balance + interest);
        const principal = payment - interest;
        totalInterest += interest;
        balance = Math.max(0, balance + interest - payment);
        months++;
    }

    return { months, totalInterest, balance: Math.max(0, balance) };
}

// ── Snowball Strategy Simulation ──
function simulateSnowball() {
    const activeLoans = data.loans.filter(l => l.balance > 0.01);
    if (activeLoans.length === 0) return null;

    const totalMonthlyPayment = activeLoans.reduce((s, l) => s + l.payment, 0);
    let balance = activeLoans.map(l => ({ name: l.name, balance: l.balance, rate: getCurrentRate(l), minPayment: l.payment }));
    let totalInterest = 0;
    let months = 0;

    while (balance.some(l => l.balance > 0.01) && months < 720) {
        // Sort by balance (smallest first) for snowball
        balance.sort((a, b) => a.balance - b.balance);

        let extraBudget = 0;
        // Pay minimums on all except the target
        const target = balance[0];
        for (let i = 1; i < balance.length; i++) {
            const interest = balance[i].balance * (balance[i].rate / 100 / 12);
            const minPay = Math.min(balance[i].minPayment, balance[i].balance + interest);
            const principal = minPay - interest;
            totalInterest += interest;
            balance[i].balance = Math.max(0, balance[i].balance + interest - minPay);
            if (balance[i].balance <= 0.01) {
                extraBudget += balance[i].minPayment; // Roll over the freed payment
            }
        }

        // Apply total budget to target
        if (target.balance > 0.01) {
            const interest = target.balance * (target.rate / 100 / 12);
            const targetPayment = Math.min(totalMonthlyPayment + extraBudget, target.balance + interest);
            const principal = targetPayment - interest;
            totalInterest += interest;
            target.balance = Math.max(0, target.balance + interest - targetPayment);
            months++;
        }
    }

    return { months, totalInterest };
}

// ── Avalanche Strategy Simulation ──
function simulateAvalanche() {
    const activeLoans = data.loans.filter(l => l.balance > 0.01);
    if (activeLoans.length === 0) return null;

    const totalMonthlyPayment = activeLoans.reduce((s, l) => s + l.payment, 0);
    let balance = activeLoans.map(l => ({ name: l.name, balance: l.balance, rate: getCurrentRate(l), minPayment: l.payment }));
    let totalInterest = 0;
    let months = 0;

    while (balance.some(l => l.balance > 0.01) && months < 720) {
        // Sort by rate (highest first) for avalanche
        balance.sort((a, b) => b.rate - a.rate);

        let extraBudget = 0;
        const target = balance[0];
        for (let i = 1; i < balance.length; i++) {
            const interest = balance[i].balance * (balance[i].rate / 100 / 12);
            const minPay = Math.min(balance[i].minPayment, balance[i].balance + interest);
            const principal = minPay - interest;
            totalInterest += interest;
            balance[i].balance = Math.max(0, balance[i].balance + interest - minPay);
            if (balance[i].balance <= 0.01) {
                extraBudget += balance[i].minPayment;
            }
        }

        if (target.balance > 0.01) {
            const interest = target.balance * (target.rate / 100 / 12);
            const targetPayment = Math.min(totalMonthlyPayment + extraBudget, target.balance + interest);
            const principal = targetPayment - interest;
            totalInterest += interest;
            target.balance = Math.max(0, target.balance + interest - targetPayment);
            months++;
        }
    }

    return { months, totalInterest };
}

// ── Date Helpers ──
function daysSince(dateStr) {
    if (!dateStr) return Infinity;
    return (Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24);
}

function daysUntilPayment() {
    if (!data.lastPaymentDate) return 30;
    const last = new Date(data.lastPaymentDate);
    const next = new Date(last);
    next.setDate(next.getDate() + 30);
    return Math.max(0, Math.ceil((next - Date.now()) / (1000 * 60 * 60 * 24)));
}

function formatCurrency(val) {
    if (val === Infinity) return '∞';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(val);
}

function formatDate(dateStr) {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatPayoffTime(months) {
    if (months === Infinity) return 'Never ⚠️';
    if (months < 12) return months + ' mo';
    const y = Math.floor(months / 12);
    const m = months % 12;
    return m === 0 ? `${y} yr${y > 1 ? 's' : ''}` : `${y}y ${m}m`;
}

// ── Apply Payment ──
function applyPaymentToLoan(loan) {
    const now = new Date().toISOString();
    const currentRate = getCurrentRate(loan);
    let balance = loan.balance;
    const monthlyInterest = balance * (currentRate / 100 / 12);
    let payment = Math.min(loan.payment, balance + monthlyInterest);
    let principalApplied = payment - monthlyInterest;
    if (principalApplied < 0) { principalApplied = 0; payment = monthlyInterest; }
    balance = Math.max(0, balance + monthlyInterest - payment);

    data.history.unshift({
        date: now, loanName: loan.name, type: 'monthly',
        payment: Math.round(payment * 100) / 100,
        interest: Math.round(monthlyInterest * 100) / 100,
        principal: Math.round(principalApplied * 100) / 100,
        balance: Math.round(balance * 100) / 100
    });

    loan.balance = balance;
    return { interest: monthlyInterest, principal: principalApplied, payment, newBalance: balance };
}

function applyAllPayments() {
    if (data.loans.length === 0) return [];
    const payments = [];
    data.loans.forEach(loan => {
        if (loan.balance > 0.01 && loan.payment > 0) {
            payments.push({ name: loan.name, ...applyPaymentToLoan(loan) });
        }
    });
    data.lastPaymentDate = new Date().toISOString();
    checkMilestones();
    save();
    return payments;
}

// ── Extra Payment ──
function applyExtraPayment(loanIndex, amount) {
    const loan = data.loans[loanIndex];
    if (!loan || loan.balance <= 0.01) return;

    const actualPayment = Math.min(amount, loan.balance);
    const now = new Date().toISOString();
    const currentRate = getCurrentRate(loan);
    const interest = loan.balance * (currentRate / 100 / 12);

    data.history.unshift({
        date: now, loanName: loan.name, type: 'extra',
        payment: Math.round(actualPayment * 100) / 100,
        interest: Math.round(interest * 100) / 100,
        principal: Math.round((actualPayment - interest) * 100) / 100,
        balance: Math.round(Math.max(0, loan.balance + interest - actualPayment) * 100) / 100
    });

    loan.balance = Math.max(0, loan.balance - actualPayment);
    data.lastPaymentDate = new Date().toISOString();
    checkMilestones();
    save();
    renderAll();
}

// ── Rate Change ──
function updateLoanRate(loanIndex, newRate) {
    const loan = data.loans[loanIndex];
    if (!loan) return;
    loan.rate = newRate;
    if (!loan.rates) loan.rates = [];
    loan.rates.push({ date: new Date().toISOString(), rate: newRate });
    save();
    renderAll();
}

// ── Milestones ──
function checkMilestones() {
    if (data.loans.length === 0) return;

    const totalOriginal = data.loans.reduce((s, l) => s + (l.originalBalance || l.balance), 0);
    const totalRemaining = data.loans.reduce((s, l) => s + l.balance, 0);
    const totalPaid = totalOriginal - totalRemaining;
    const percentPaid = totalOriginal > 0 ? (totalPaid / totalOriginal) * 100 : 0;
    const paidOffCount = data.loans.filter(l => l.balance <= 0.01).length;
    const allPaid = paidOffCount === data.loans.length && data.loans.length > 0;

    // Check milestone types
    data.milestones = data.milestones.filter(m => m.type !== 'first' && m.type !== 'percent' && m.type !== 'all');
    if (paidOffCount === 1 && !data.milestones.find(m => m.type === 'first')) {
        data.milestones.push({ name: 'Pay off 1st loan', type: 'first', hit: false });
    }
    if (!data.milestones.find(m => m.type === 'percent' && m.target === 50)) {
        data.milestones.push({ name: '50% debt reduction', type: 'percent', target: 50, hit: false });
    }
    if (!data.milestones.find(m => m.type === 'percent' && m.target === 75)) {
        data.milestones.push({ name: '75% debt reduction', type: 'percent', target: 75, hit: false });
    }
    if (!data.milestones.find(m => m.type === 'all')) {
        data.milestones.push({ name: 'Debt-free!', type: 'all', hit: false });
    }

    data.milestones.forEach(m => {
        if (m.hit) return;
        if (m.type === 'first' && paidOffCount >= 1) m.hit = true;
        if (m.type === 'percent' && percentPaid >= m.target) m.hit = true;
        if (m.type === 'all' && allPaid) m.hit = true;
    });

    data.customMilestones.forEach(m => {
        if (m.hit) return;
        if (m.type === 'percent' && percentPaid >= m.value) m.hit = true;
    });

    save();
}

function addCustomMilestone() {
    const name = document.getElementById('milestone-name').value.trim();
    if (!name) return;
    data.customMilestones.push({ name, type: 'custom', value: 0, hit: false });
    save();
    renderMilestones();
    document.getElementById('milestone-name').value = '';
}

// ── Modals ──
function showConfirmModal(title, message, extraContent, onConfirm) {
    const overlay = document.getElementById('confirm-modal');
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-message').textContent = message;

    const extraDiv = document.getElementById('modal-extra-content');
    extraDiv.innerHTML = extraContent || '';

    const confirmBtn = document.getElementById('modal-confirm');
    const newConfirm = onConfirm;
    confirmBtn.onclick = () => {
        overlay.classList.remove('active');
        newConfirm();
    };
    document.getElementById('modal-cancel').onclick = () => overlay.classList.remove('active');
    overlay.onclick = (e) => { if (e.target === overlay) overlay.classList.remove('active'); };
    overlay.classList.add('active');
}

function showPaymentResultModal(payments, auto = false) {
    let overlay = document.getElementById('result-modal');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'result-modal';
        overlay.className = 'modal-overlay';
        overlay.innerHTML = `
            <div class="modal">
                <h3 id="result-title"></h3>
                <p id="result-subtitle" style="color:var(--text-muted);margin-bottom:1rem;font-size:0.88rem;"></p>
                <div id="result-content"></div>
                <div class="modal-actions"><button class="btn btn-primary" onclick="document.getElementById('result-modal').classList.remove('active')">Done</button></div>
            </div>`;
        document.body.appendChild(overlay);
        overlay.onclick = (e) => { if (e.target === overlay) overlay.classList.remove('active'); };
    }
    const title = document.getElementById('result-title');
    const subtitle = document.getElementById('result-subtitle');
    const content = document.getElementById('result-content');

    title.textContent = auto ? '✅ Auto-Payments Applied' : '✅ Monthly Payments Applied';
    subtitle.textContent = `Applied on ${formatDate(new Date().toISOString())}`;

    let html = '<div class="payment-summary" style="background:var(--bg);border-radius:8px;padding:1rem;margin-bottom:1rem;">';
    payments.forEach(p => {
        html += `<div style="margin-bottom:0.5rem;"><strong>${p.name}</strong><br>
            <span style="color:var(--text-dim);font-size:0.82rem;">Interest: ${formatCurrency(p.interest)} · Principal: ${formatCurrency(p.principal)}</span><br>
            <span style="color:var(--text-muted);font-size:0.82rem;">New balance: <strong style="color:var(--text)">${formatCurrency(p.newBalance)}</strong></span></div>`;
    });
    const total = payments.reduce((s, p) => s + p.payment, 0);
    const totalInt = payments.reduce((s, p) => s + p.interest, 0);
    const totalPrin = payments.reduce((s, p) => s + p.principal, 0);
    html += `<div style="border-top:1px solid var(--border);padding-top:0.5rem;margin-top:0.5rem;font-weight:700;">
        Total: ${formatCurrency(total)} <span style="color:var(--text-dim);font-weight:400;">(Interest: ${formatCurrency(totalInt)} · Principal: ${formatCurrency(totalPrin)})</span></div>`;
    html += '</div>';
    content.innerHTML = html;
    overlay.classList.add('active');
}

function showExtraPaymentModal(loanIndex) {
    const loan = data.loans[loanIndex];
    document.getElementById('extra-payment-loan').textContent = `${loan.name} — Balance: ${formatCurrency(loan.balance)} · Payment: ${formatCurrency(loan.payment)}`;
    document.getElementById('extra-payment-amount').value = '';
    document.getElementById('extra-payment-amount').dataset.loanIndex = loanIndex;
    document.getElementById('extra-payment-modal').classList.add('active');
    document.getElementById('extra-payment-amount').focus();
}

function showRateChangeModal(loanIndex) {
    const loan = data.loans[loanIndex];
    document.getElementById('rate-change-loan').textContent = `${loan.name} — Current rate: ${loan.rate}%`;
    document.getElementById('rate-change-new').value = loan.rate;
    document.getElementById('rate-change-new').dataset.loanIndex = loanIndex;
    document.getElementById('rate-change-modal').classList.add('active');
}

// ── Render ──
function renderAll() {
    renderLoans();
    renderSummary();
    renderHistory();
    renderWhatIf();
    renderStrategies();
    renderMilestones();
    toggleVisibility();
    updateHeader();
}

function renderLoans() {
    const container = document.getElementById('loan-cards');
    container.innerHTML = '';

    const gradients = [
        'linear-gradient(135deg,#6366f1,#8b5cf6)','linear-gradient(135deg,#0ea5e9,#06b6d4)',
        'linear-gradient(135deg,#f59e0b,#ef4444)','linear-gradient(135deg,#10b981,#059669)',
        'linear-gradient(135deg,#ec4899,#d946ef)','linear-gradient(135deg,#06b6d4,#3b82f6)'
    ];
    const freqLabels = { monthly: 'Monthly', biweekly: 'Bi-Weekly', 'twice-monthly': '2×/Month' };

    data.loans.forEach((loan, i) => {
        const orig = loan.originalBalance || loan.balance;
        const totalPaid = orig - loan.balance;
        const currentRate = getCurrentRate(loan);
        const interestThisMonth = calcMonthlyInterest(loan.balance, currentRate);
        const effMonthly = effectiveMonthlyPayment(loan);
        const payoffMonths = calcPayoffMonths(loan.balance, currentRate, effMonthly);
        const totalInterestLife = calcTotalInterestOverLife(loan.balance, currentRate, effMonthly);
        const progressPct = orig > 0 ? Math.min(100, (totalPaid / orig) * 100) : 100;
        const gradient = gradients[i % gradients.length];
        const daysSincePay = daysSince(data.lastPaymentDate);
        const daysLeft = daysUntilPayment();
        const showCountdown = document.getElementById('countdown-toggle')?.checked;

        const card = document.createElement('div');
        card.className = 'loan-card';
        card.innerHTML = `
            <div class="loan-card-header" style="background:${gradient}">
                <h3>${escapeHtml(loan.name)}</h3>
                <span class="loan-rate">${currentRate}% APR</span>
            </div>
            <div class="loan-card-body">
                <div class="loan-stats">
                    <div class="loan-stat"><span class="loan-stat-label">Balance</span><span class="loan-stat-value balance">${formatCurrency(loan.balance)}</span></div>
                    <div class="loan-stat"><span class="loan-stat-label">Monthly Payment</span><span class="loan-stat-value payment">${formatCurrency(effMonthly)}</span></div>
                    <div class="loan-stat"><span class="loan-stat-label">Monthly Interest</span><span class="loan-stat-value interest">${formatCurrency(interestThisMonth)}</span></div>
                    <div class="loan-stat"><span class="loan-stat-label">Est. Payoff</span><span class="loan-stat-value months">${formatPayoffTime(payoffMonths)}</span></div>
                    <div class="loan-stat"><span class="loan-stat-label">Total Paid</span><span class="loan-stat-value paid-total">${formatCurrency(totalPaid)}</span></div>
                    <div class="loan-stat"><span class="loan-stat-label">Total Interest (life)</span><span class="loan-stat-value interest">${totalInterestLife === Infinity ? '∞' : formatCurrency(totalInterestLife)}</span></div>
                </div>
                <div class="loan-progress-section">
                    <div class="loan-progress-header"><span>Payoff Progress</span><span>${progressPct.toFixed(1)}%</span></div>
                    <div class="loan-progress-bar-bg"><div class="loan-progress-bar-fill" style="width:${progressPct}%;background:${gradient}"></div></div>
                </div>
                <div class="loan-tags">
                    ${loan.lender ? `<span class="loan-tag">🏦 ${escapeHtml(loan.lender)}</span>` : ''}
                    <span class="loan-tag">📅 ${freqLabels[loan.paymentFrequency] || 'Monthly'}</span>
                    ${loan.loanType ? `<span class="loan-tag">${loan.loanType === 'subsidized' ? '✅' : loan.loanType === 'unsubsidized' ? '📝' : loan.loanType === 'parent-plus' ? '👨‍👧' : '🔒'} ${loan.loanType.replace('-', ' ')}</span>` : ''}
                    ${loan.variableRate ? '<span class="loan-tag">📊 Variable</span>' : ''}
                    ${loan.notes ? `<span class="loan-tag" title="${escapeHtml(loan.notes)}">📌</span>` : ''}
                </div>
            </div>
            <div class="loan-card-footer">
                ${showCountdown ? `<span class="countdown-text">${daysSincePay < 1 || daysSincePay > 30 ? '⏰ Next: <strong>' + daysLeft + 'd</strong>' : '✅ Last: <strong>' + Math.round(daysSincePay) + 'd ago</strong>'}</span>` : ''}
                <div class="loan-actions">
                    ${loan.balance > 0.01 ? `
                        <button class="btn btn-small btn-success" onclick="showExtraPaymentModal(${i})" title="Make an extra lump-sum payment">💳 Extra</button>
                        <button class="btn btn-small btn-primary" onclick="manualApplyPayment(${i})" title="Apply your regular monthly payment">🔄 Pay</button>
                        ${loan.variableRate ? `<button class="btn btn-small" style="background:var(--card-bg-alt);color:var(--text);" onclick="showRateChangeModal(${i})" title="Update interest rate">📊</button>` : ''}
                        <button class="btn btn-small btn-danger" onclick="removeLoan(${i})" title="Remove this loan">🗑️</button>
                    ` : '<span style="font-size:0.82rem;color:var(--success);font-weight:600;">✅ PAID OFF! 🎉</span>'}
                </div>
            </div>`;
        container.appendChild(card);
    });
}

function renderSummary() {
    if (data.loans.length === 0) return;

    let totalDebt = 0, totalPayment = 0, originalTotal = 0;
    data.loans.forEach(loan => {
        totalDebt += loan.balance;
        totalPayment += effectiveMonthlyPayment(loan);
        originalTotal += (loan.originalBalance || loan.balance);
    });

    const histInterest = data.history.filter(h => h.type === 'monthly').reduce((s, h) => s + h.interest, 0);
    const histPrincipal = data.history.filter(h => h.type === 'monthly' || h.type === 'extra').reduce((s, h) => s + h.principal, 0);

    const reduction = originalTotal - totalDebt;
    const progressPct = originalTotal > 0 ? Math.min(100, (reduction / originalTotal) * 100) : 0;

    document.getElementById('total-debt').textContent = formatCurrency(totalDebt);
    document.getElementById('total-payment').textContent = formatCurrency(totalPayment);
    document.getElementById('total-paid').textContent = formatCurrency(histPrincipal);
    document.getElementById('principal-reduction').textContent = formatCurrency(reduction);
    document.getElementById('total-interest-paid').textContent = formatCurrency(histInterest);
    document.getElementById('progress-percent').textContent = progressPct.toFixed(1) + '%';
    document.getElementById('progress-fill').style.width = progressPct + '%';
}

function renderHistory() {
    const body = document.getElementById('history-body');
    body.innerHTML = '';
    const recent = data.history.slice(0, 100);

    recent.forEach(h => {
        const tr = document.createElement('tr');
        const typeIcon = h.type === 'extra' ? '💳' : h.type === 'rate' ? '📊' : '🔄';
        const typeLabel = h.type === 'extra' ? 'Extra' : h.type === 'rate' ? 'Rate Change' : 'Monthly';
        tr.innerHTML = `
            <td>${formatDate(h.date)}</td>
            <td>${typeIcon} ${typeLabel}</td>
            <td>${escapeHtml(h.loanName)}</td>
            <td style="color:var(--success)">${formatCurrency(h.payment)}</td>
            <td style="color:#f87171">${formatCurrency(h.interest)}</td>
            <td style="color:#818cf8">${formatCurrency(h.principal)}</td>
            <td style="font-weight:600">${formatCurrency(h.balance)}</td>`;
        body.appendChild(tr);
    });
}

function renderWhatIf() {
    if (data.loans.length === 0) return;

    const mult = parseFloat(document.getElementById('what-if-multiplier').value) || 1;
    const extraFixed = parseFloat(document.getElementById('what-if-extra').value) || 0;
    const extraMonthly = parseFloat(document.getElementById('what-if-extra-monthly').value) || 0;

    document.getElementById('multiplier-display').textContent = mult.toFixed(1) + 'x';

    // Current totals
    let currentMonths = 0, currentInterest = 0;
    let scenarioMonths = 0, scenarioInterest = 0;

    data.loans.forEach(loan => {
        if (loan.balance <= 0.01) return;
        const current = simulatePayoff(loan);
        const scenario = simulatePayoff(loan, extraMonthly, mult);
        currentMonths = Math.max(currentMonths, current.months);
        currentInterest += current.totalInterest;
        scenarioMonths = Math.max(scenarioMonths, scenario.months);
        scenarioInterest += scenario.totalInterest;
    });

    document.getElementById('wif-current-payment').textContent = formatCurrency(data.loans.reduce((s, l) => s + effectiveMonthlyPayment(l), 0));
    document.getElementById('wif-current-time').textContent = formatPayoffTime(currentMonths);
    document.getElementById('wif-current-interest').textContent = formatCurrency(currentInterest);

    const totalMonthlyPayment = data.loans.reduce((s, l) => s + effectiveMonthlyPayment(l), 0);
    const newPayment = totalMonthlyPayment * mult + extraMonthly;

    document.getElementById('wif-scenario-payment').textContent = formatCurrency(Math.max(0, newPayment));
    document.getElementById('wif-scenario-time').textContent = formatPayoffTime(scenarioMonths);
    document.getElementById('wif-scenario-interest').textContent = formatCurrency(scenarioInterest);

    const timeSaved = Math.max(0, currentMonths - scenarioMonths);
    const interestSaved = Math.max(0, currentInterest - scenarioInterest);

    document.getElementById('wif-scenario-time-saved').textContent = timeSaved > 0 ? formatPayoffTime(timeSaved) : '—';
    document.getElementById('wif-scenario-interest-saved').textContent = interestSaved > 0 ? formatCurrency(interestSaved) : '—';

    // Color the scenario card
    const card = document.getElementById('wif-scenario-card');
    if (timeSaved > 0 || interestSaved > 0) {
        card.style.borderColor = 'var(--success)';
    } else {
        card.style.borderColor = '#64748b44';
    }
}

function updateWhatIf() { renderWhatIf(); }

function renderStrategies() {
    if (data.loans.length < 2) {
        document.getElementById('strategy-recommendation').innerHTML = '<p style="color:var(--text-dim);">Add at least 2 loans to compare strategies.</p>';
        return;
    }

    const av = simulateAvalanche();
    const sb = simulateSnowball();

    if (!av || !sb) {
        document.getElementById('strategy-recommendation').innerHTML = '<p style="color:var(--text-dim);">Unable to simulate — check your payment amounts.</p>';
        return;
    }

    document.getElementById('av-time').textContent = formatPayoffTime(av.months);
    document.getElementById('av-interest').textContent = formatCurrency(av.totalInterest);
    document.getElementById('sb-time').textContent = formatPayoffTime(sb.months);
    document.getElementById('sb-interest').textContent = formatCurrency(sb.totalInterest);

    const interestDiff = Math.abs(av.totalInterest - sb.totalInterest);
    const timeDiff = Math.abs(av.months - sb.months);

    if (av.totalInterest < sb.totalInterest) {
        document.getElementById('strategy-avalanche').style.border = '2px solid var(--success)';
        document.getElementById('strategy-snowball').style.border = '1px solid var(--border)';
        document.getElementById('strategy-recommendation').innerHTML =
            `🏆 <strong>Avalanche saves ${formatCurrency(interestDiff)} in interest</strong> — and pays you off ${formatPayoffTime(timeDiff)} faster. But if quick wins motivate you, Snowball could be worth the extra cost.`;
    } else if (sb.totalInterest < av.totalInterest) {
        document.getElementById('strategy-snowball').style.border = '2px solid var(--success)';
        document.getElementById('strategy-avalanche').style.border = '1px solid var(--border)';
        document.getElementById('strategy-recommendation').innerHTML =
            `🏆 <strong>Snowball saves ${formatCurrency(interestDiff)} in interest</strong> in this case — unusual but possible if smaller loans have high rates!`;
    } else {
        document.getElementById('strategy-recommendation').innerHTML =
            `Both strategies cost the same! Choose whichever motivates you most.`;
    }
}

function renderMilestones() {
    const container = document.getElementById('milestones-list');
    container.innerHTML = '';

    if (data.loans.length === 0) return;

    const totalOriginal = data.loans.reduce((s, l) => s + (l.originalBalance || l.balance), 0);
    const totalRemaining = data.loans.reduce((s, l) => s + l.balance, 0);
    const totalPaid = totalOriginal - totalRemaining;
    const percentPaid = totalOriginal > 0 ? (totalPaid / totalOriginal) * 100 : 0;
    const paidOffCount = data.loans.filter(l => l.balance <= 0.01).length;

    const allMilestones = [
        ...data.milestones.filter(m => m.type === 'first'),
        ...data.milestones.filter(m => m.type === 'percent' && m.target === 50),
        ...data.milestones.filter(m => m.type === 'percent' && m.target === 75),
        ...data.milestones.filter(m => m.type === 'all'),
        ...data.customMilestones.filter(m => m.type === 'custom')
    ];

    allMilestones.forEach(m => {
        let detail = '';
        let isHit = m.hit;

        if (m.type === 'first') {
            detail = `${paidOffCount} loan${paidOffCount !== 1 ? 's' : ''} paid off`;
        } else if (m.type === 'percent') {
            detail = `${percentPaid.toFixed(1)}% of debt paid`;
        } else if (m.type === 'all') {
            detail = paidOffCount === data.loans.length ? 'All loans paid off!' : `${paidOffCount}/${data.loans.length} loans paid`;
        } else if (m.type === 'custom') {
            detail = `${percentPaid.toFixed(1)}% paid (target: ${m.value}%)`;
        }

        const item = document.createElement('div');
        item.className = 'milestone-item' + (isHit ? ' hit' : '');
        item.innerHTML = `
            <div class="milestone-info">
                <div class="milestone-name">${escapeHtml(m.name)}</div>
                <div class="milestone-detail">${detail}</div>
            </div>
            <span class="milestone-status">${isHit ? '🎉' : '🔒'}</span>`;
        if (isHit) item.classList.add('celebrate');
        container.appendChild(item);
    });
}

function toggleVisibility() {
    const hasLoans = data.loans.length > 0;
    document.getElementById('dashboard').classList.toggle('hidden', !hasLoans);
    document.getElementById('settings-bar').style.display = hasLoans ? 'block' : 'none';
}

function updateHeader() {
    const el = document.getElementById('last-updated');
    if (!data.lastPaymentDate) {
        el.innerHTML = 'Click <strong>🔄 Check Payments</strong> to apply your first payment, or click <strong>💳 Extra</strong> on a loan card for manual entry.';
    } else {
        const days = daysSince(data.lastPaymentDate);
        const daysLeft = daysUntilPayment();
        if (days >= 28) {
            el.innerHTML = `Last payment: <strong>${formatDate(data.lastPaymentDate)}</strong> · <span class="pulse" style="color:var(--success);font-weight:600;">⏰ New payment ready</span>`;
        } else {
            el.innerHTML = `Last updated: <strong>${formatDate(data.lastPaymentDate)}</strong> · Next payment in <strong>${daysLeft} day${daysLeft !== 1 ? 's' : ''}</strong>`;
        }
    }
}

// ── Event Handlers ──
document.getElementById('loan-form').addEventListener('submit', (e) => {
    e.preventDefault();

    const name = document.getElementById('loan-name').value.trim();
    const balance = parseFloat(document.getElementById('loan-balance').value);
    const rate = parseFloat(document.getElementById('loan-rate').value);
    const payment = parseFloat(document.getElementById('loan-payment').value);
    const frequency = document.getElementById('loan-frequency').value;
    const lender = document.getElementById('loan-lender').value.trim();
    const loanType = document.getElementById('loan-type').value;
    const notes = document.getElementById('loan-notes').value.trim();
    const isVariable = document.getElementById('variable-rate-check').checked;

    if (!name || isNaN(balance) || isNaN(rate) || isNaN(payment)) return;
    if (balance < 0 || rate < 0 || payment < 0) {
        alert('All values must be non-negative.');
        return;
    }

    data.loans.push({
        name, balance, originalBalance: balance, rate, payment,
        paymentFrequency: frequency, lender, loanType, notes,
        variableRate: isVariable,
        rates: isVariable ? [{ date: new Date().toISOString(), rate }] : null
    });

    save();
    renderAll();
    checkMilestones();
    e.target.reset();
});

document.getElementById('modal-cancel').onclick = () => {
    document.getElementById('confirm-modal').classList.remove('active');
};

document.getElementById('extra-payment-cancel').onclick = () => {
    document.getElementById('extra-payment-modal').classList.remove('active');
};

document.getElementById('rate-change-cancel').onclick = () => {
    document.getElementById('rate-change-modal').classList.remove('active');
};

document.getElementById('extra-payment-confirm').onclick = () => {
    const idx = parseInt(document.getElementById('extra-payment-amount').dataset.loanIndex);
    const amount = parseFloat(document.getElementById('extra-payment-amount').value);
    if (isNaN(amount) || amount <= 0) { alert('Enter a valid amount.'); return; }
    const loan = data.loans[idx];
    if (amount > loan.balance * 1.01) {
        showConfirmModal('⚠️ Large Payment', `You're about to apply ${formatCurrency(amount)} to "${loan.name}" (balance: ${formatCurrency(loan.balance)}). This will overpay. Proceed?`, '', () => {
            applyExtraPayment(idx, amount);
            document.getElementById('extra-payment-modal').classList.remove('active');
        });
    } else {
        applyExtraPayment(idx, amount);
        document.getElementById('extra-payment-modal').classList.remove('active');
    }
};

document.getElementById('rate-change-confirm').onclick = () => {
    const idx = parseInt(document.getElementById('rate-change-new').dataset.loanIndex);
    const newRate = parseFloat(document.getElementById('rate-change-new').value);
    if (isNaN(newRate) || newRate < 0) { alert('Enter a valid rate.'); return; }
    showConfirmModal('Update Rate', `Change "${data.loans[idx].name}" rate from ${data.loans[idx].rate}% to ${newRate}%?`, '', () => {
        updateLoanRate(idx, newRate);
        data.history.unshift({
            date: new Date().toISOString(), loanName: data.loans[idx].name, type: 'rate',
            payment: 0, interest: 0, principal: 0, balance: data.loans[idx].balance
        });
        save();
        document.getElementById('rate-change-modal').classList.remove('active');
    });
};

function removeLoan(index) {
    const loan = data.loans[index];
    if (confirm(`Remove "${loan.name}"? Payment history will be kept.`)) {
        data.loans.splice(index, 1);
        save();
        renderAll();
    }
}

function manualApplyPayment(loanIndex) {
    const loan = data.loans[loanIndex];
    if (!loan || loan.balance <= 0.01) return;
    showConfirmModal('Apply Monthly Payment',
        `Apply ${formatCurrency(loan.payment)} to "${loan.name}"?`, '',
        () => {
            applyPaymentToLoan(loan);
            checkMilestones();
            save();
            renderAll();
        }
    );
}

function clearHistory() {
    if (confirm('Clear all payment history? (Loans and balances will be kept)')) {
        data.history = [];
        save();
        renderAll();
    }
}

function resetAll() {
    if (confirm('⚠️ This will delete ALL loans, history, and milestones. This cannot be undone!')) {
        data = getDefaultData();
        save();
        renderAll();
    }
}

// ── Export / Import ──
function exportCSV() {
    if (data.history.length === 0) { alert('No history to export.'); return; }

    let csv = 'Date,Type,Loan,Payment,Interest,Principal,Balance\n';
    data.history.forEach(h => {
        csv += `"${formatDate(h.date)}","${h.type}","${h.loanName}",${h.payment.toFixed(2)},${h.interest.toFixed(2)},${h.principal.toFixed(2)},${h.balance.toFixed(2)}\n`;
    });

    downloadFile('loan-payment-history.csv', csv, 'text/csv');
}

function exportJSON() {
    const json = JSON.stringify(data, null, 2);
    downloadFile('student-loan-tracker-backup.json', json, 'application/json');
}

function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function importJSON() {
    document.getElementById('json-import-input').click();
}

function handleImport(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const imported = JSON.parse(e.target.result);
            if (!imported.loans || !Array.isArray(imported.loans)) {
                alert('Invalid backup file — must contain a "loans" array.');
                return;
            }
            showConfirmModal('📥 Import Backup',
                `This will replace your current data with ${imported.loans.length} loan(s) and ${imported.history ? imported.history.length : 0} history entries. Continue?`, '',
                () => {
                    data = imported;
                    if (!data.history) data.history = [];
                    if (!data.lastPaymentDate) data.lastPaymentDate = null;
                    if (!data.milestones) data.milestones = getDefaultData().milestones;
                    if (!data.customMilestones) data.customMilestones = [];
                    migrateVersions();
                    save();
                    renderAll();
                }
            );
        } catch (err) {
            alert('Failed to parse JSON file: ' + err.message);
        }
    };
    reader.readAsText(file);
    event.target.value = '';
}

// ── Utilities ──
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ── Check Time & Payments ──
function checkTimeAndPayments() {
    if (data.loans.length === 0) return;
    if (!data.lastPaymentDate) {
        showConfirmModal('Initialize Tracker',
            'This is your first time checking. Apply your first monthly payments now?',
            '', () => {
                const payments = applyAllPayments();
                showPaymentResultModal(payments);
            }
        );
    } else {
        const days = daysSince(data.lastPaymentDate);
        if (days >= 28) {
            showConfirmModal('⏰ Time for Monthly Payments',
                `It's been ${Math.round(days)} days since your last payment (${formatDate(data.lastPaymentDate)}). Apply now?`,
                '', () => {
                    const payments = applyAllPayments();
                    showPaymentResultModal(payments);
                }
            );
        }
    }
}

function autoApplyOnLoad() {
    if (!document.getElementById('auto-pay-toggle').checked) return;
    if (data.loans.length === 0 || !data.lastPaymentDate) return;
    const days = daysSince(data.lastPaymentDate);
    if (days >= 28) {
        const payments = applyAllPayments();
        showPaymentResultModal(payments, true);
    }
}

// ── Init ──
load();
renderAll();
setTimeout(autoApplyOnLoad, 500);
setInterval(() => { renderLoans(); updateHeader(); }, 60000);
