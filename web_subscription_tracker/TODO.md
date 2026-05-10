# Subscription Tracker - Improvement TODO List

## 🎨 UI/UX Issues

- [x] 1. Add billing cycle indicator in subscription list items (monthly vs yearly)
- [ ] 2. Add edit functionality for existing subscriptions
- [x] 3. Add CSS styles for radio buttons and calculated cost display
- [x] 4. Add visual feedback on form submission (success message)
- [x] 5. Add delete confirmation dialog

## ⚙️ Code Quality Issues

- [x] 6. Fix `renderSubscriptions()` to use `billingType` for proper cost display
- [x] 7. Replace generic alert() with inline validation feedback
- [x] 8. Handle legacy data migration in `loadSubscriptions()` (missing billingType)
- [x] 9. Add error handling for LocalStorage quota exceeded
- [x] 10. Move empty state message styling to CSS classes

## 🚀 Feature Suggestions

### Implemented Features
- [x] 11. Add categories/tags for grouping subscriptions with color-coded badges
- [ ] 12. Add export/import data functionality (JSON/CSV)
- [ ] 13. Add search/filter functionality by name, category, or cost range
- [ ] 14. Add subscription expiry/renewal date tracking with upcoming renewal alerts

### Additional Suggestions

#### 📊 Dashboard & Analytics
- [ ] **Monthly Budget Overview** - Show total monthly spending across all subscriptions
- [ ] **Yearly Savings Calculator** - Display potential savings if switching to yearly plans
- [ ] **Cost Comparison View** - Side-by-side comparison of monthly vs yearly for each subscription

#### 🎯 User Experience Improvements
- [ ] **Bulk Operations** - Select multiple subscriptions to delete or edit categories at once
- [ ] **Quick Add from Keyboard** - Press Enter when focused on the form to submit
- [ ] **Drag-to-Reorder** - Allow users to reorder subscriptions by dragging
- [ ] **Duplicate Detection** - Warn if adding a subscription with the same name

#### 🔔 Notifications & Reminders
- [ ] **Browser Notification Permission** - Request permission for renewal reminders
- [ ] **Upcoming Renewals Widget** - Show next 7 days of renewals prominently
- [ ] **Email Digest** - Weekly/monthly summary of total spending (requires backend)

#### 🎨 Visual Enhancements
- [ ] **Dark Mode Toggle** - System preference detection + manual toggle
- [ ] **Responsive Mobile Layout** - Better mobile view with collapsible categories
- [ ] **Empty State Illustration** - Friendly graphic when no subscriptions exist
- [ ] **Loading States** - Skeleton screens during data operations

#### 🛠️ Developer & Power User Features
- [ ] **Keyboard Shortcuts** - Edit (E), Delete (D), Search (/) shortcuts
- [ ] **Import from CSV/Excel** - Bulk import existing subscription lists
- [ ] **API Endpoint** - For future mobile app or web integration
- [ ] **Data Export with Metadata** - Include creation dates, billing history

#### 🔐 Privacy & Data Management
- [ ] **One-Click Data Export** - Download all data as JSON for backup
- [ ] **Privacy Mode** - Option to not store any data (in-memory only)
- [ ] **Automatic Archive** - Move old subscriptions (>1 year) to archive

#### 📈 Advanced Features
- [ ] **Price History Tracking** - Record price changes over time
- [ ] **Trial Period Management** - Track free trials and their expiry dates
- [ ] **Cancellation Date Planning** - Set planned cancellation dates with reminders
- [ ] **Subscription Health Score** - AI-powered suggestions for unused subscriptions

---

## 📊 Technical Debt & Refactoring

| Priority | Task | Effort |
|----------|------|--------|
| High | Add proper TypeScript types for subscription objects | Medium |
| Medium | Extract form validation into reusable utility functions | Low |
| Medium | Add unit tests for core functions (save, load, render) | High |
| Low | Implement proper error boundaries and graceful degradation | Medium |

---

## 🎯 Roadmap Prioritization Framework

### Q2 2026 (Next Quarter) - Must Haves:
1. Search/filter functionality (#13)
2. Renewal date tracking with alerts (#14)
3. Export/import data feature (#12)

### Q3 2026 - Nice to Haves:
1. Dashboard analytics and budget overview
2. Bulk operations for power users
3. Mobile-responsive improvements

### Q4 2026 - Future Vision:
1. Browser notification integration
2. Price history tracking
3. Advanced subscription health features

---

*Last updated: April 25, 2026*
