# Net Worth Calculator TODO

## Current Status
- The main savings/investment allocation path is working.
- One-time and recurring transfers now target the selected account or debt.
- Savings accounts support APY input and render monthly interest estimates.
- Cleaned up account rendering, edit logic, and budget submit flow.
- Removed the incomplete delegated click handler and redundant save/render cycles.

## Cleanup / Improvement Tasks
1. Remove the fallback-to-first-account behavior in `applyAllocation()` and require an explicit `allocationTargetId` for asset allocations. ✅
2. Add a dashboard metric for total estimated savings interest earned from all savings accounts. ✅
3. Replace prompt-based account edits with a proper inline edit form or modal for better UX. ✅
4. Review recurring allocation timing to ensure weekly/biweekly and monthly day-of-month schedules behave as expected. ✅
5. Add regression coverage for target-specific one-time and recurring allocations.

## Suggested Tests
- Add a savings account with APY and verify the balance persists after reload.
- Create a one-time savings transfer to a selected savings account and confirm the destination balance changes.
- Create a recurring allocation to a specific debt and verify it targets the selected debt.
- Reload the page after adding budget items and confirm the selected target and amounts remain intact.
