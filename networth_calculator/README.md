# Net Worth Calculator

A personal finance tracking application that helps you monitor your assets, liabilities, income, and budgeting in real-time.

## Features

### Core Tracking
- **Assets**: Track multiple savings accounts and investment accounts (IRA, 401k, brokerage)
- **Liabilities**: Monitor all debts including mortgages, loans, and credit cards
- **Income**: Record multiple income sources with frequency tracking (weekly, bi-weekly, monthly)
- **Budgeting**: Allocate your income across categories with recurring payment support

### Financial Metrics
- **Savings Rate**: Percentage of income saved
- **Debt-to-Income Ratio**: Monthly debt obligations vs. monthly income
- **Budget Utilization**: How much of your income is budgeted

### Key Features
- Dark theme UI matching the subscription tracker style
- Real-time calculations and updates
- localStorage persistence - data saves automatically
- Responsive design for mobile and desktop
- Toast notifications for user feedback
- Quick-add forms at bottom of each section

## File Structure

```
networth_calculator/
├── index.html    # Main HTML structure with form elements
├── styles.css    # Dark theme styling
├── script.js     # Application logic and calculations
├── README.md     # This documentation
└── TODO.md       # Feature roadmap
```

## How to Use

1. Open `index.html` in any modern web browser
2. Add your savings, investments, and debts using the quick-add forms
3. Track income sources with their frequency
4. Set up budget allocations for your monthly expenses
5. View real-time metrics showing your financial health

## Data Structure

The application stores data in localStorage with the following structure:

```javascript
{
  assets: {
    savings: [{ id, name, amount }],
    investments: [{ id, name, amount }]
  },
  liabilities: [{ id, name, amount }],
  income: [{ id, name, amount, frequency }],
  budgetItems: [{ id, category, name, amount, recurring, frequency }],
  adjustments: []
}
```

## Technical Details

- **Calculations**: All financial metrics are calculated in real-time using modular functions
- **Rendering**: Separate render functions for each component ensure clean updates
- **Event Handling**: Form submissions trigger handlers that validate input before processing
- **Persistence**: Data is automatically saved to localStorage on every change

## Future Enhancements (from TODO.md)

See `TODO.md` for the complete feature roadmap including:
- Historical net worth tracking with charts
- Goal setting and progress tracking
- Export/import functionality
- Multiple profile support
- Advanced budgeting features
