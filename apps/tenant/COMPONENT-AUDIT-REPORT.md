# Tenant Portal Component Audit Report

**Generated**: January 30, 2026
**Purpose**: Audit all component files for template compliance and identify refactoring priorities

---

## Executive Summary

**Total Component Files**: 156 files
**Component Directories**: 21 directories

### Component Distribution by Feature Area

| Feature Area    | File Count | Priority |
| --------------- | ---------- | -------- |
| Patients        | 47         | HIGH     |
| Appointments    | 15         | HIGH     |
| Clinical        | 14         | HIGH     |
| Laboratory      | 8          | MEDIUM   |
| Pharmacy        | 9          | MEDIUM   |
| Inpatients      | 8          | MEDIUM   |
| Staff           | 3          | HIGH     |
| Surgery         | 7          | LOW      |
| Outpatient      | 4          | MEDIUM   |
| Communications  | 4          | MEDIUM   |
| Treatment Plans | 6          | MEDIUM   |
| Referrals       | 2          | LOW      |
| Records         | 4          | LOW      |
| Telehealth      | 2          | LOW      |
| Integrations    | 3          | LOW      |
| Payments        | 2          | LOW      |
| Queue           | 1          | LOW      |
| Schedules       | 5          | MEDIUM   |
| Reminders       | 1          | LOW      |
| Diagnostic      | 2          | LOW      |
| AI              | 4          | LOW      |
| Root Level      | 11         | HIGH     |

---

## Complete Component Inventory

### Root Level Components (11 files)

**Priority**: HIGH - These are shared across the application

1. `create-record-dialog.tsx`
2. `dashboard-layout.tsx`
3. `database-connection-example.tsx` ⚠️ (Likely unused/example)
4. `edit-record-dialog.tsx`
5. `error-boundary.tsx` ✅ (Recently updated)
6. `error-fallback.tsx` ✅ (Recently updated)
7. `feature-guard.tsx`
8. `patient-combobox.tsx`
9. `protected-route.tsx`
10. `providers.tsx`
11. `theme-provider.tsx`

### AI Components (4 files)

**Priority**: LOW - Specialized feature

1. `ai/bed-management-card.tsx`
2. `ai/defer-modal.tsx`
3. `ai/discharge-plan-card.tsx`
4. `ai/ed-triage-card.tsx`

### Appointments Components (15 files)

**Priority**: HIGH - Core feature with recent updates

1. `appointments/ai-scheduler-dialog.tsx`
2. `appointments/ai-scheduler-dialog.tsx.backup` ⚠️ (Backup file - should be removed)
3. `appointments/appointment-calendar.tsx`
4. `appointments/appointment-details-dialog.tsx`
5. `appointments/appointment-filters.tsx`
6. `appointments/appointment-quick-view.tsx`
7. `appointments/appointments-table.tsx`
8. `appointments/calendar-day-view.tsx`
9. `appointments/calendar-week-view.tsx`
10. `appointments/edit-appointment-dialog.tsx`
11. `appointments/enhanced-appointment-dialog.tsx`
12. `appointments/enhanced-calendar.tsx`
13. `appointments/new-appointment-dialog.tsx`
14. `appointments/payment-step.tsx`
15. `appointments/slot-selection-step.tsx`

### Clinical Components (14 files)

**Priority**: HIGH - Core clinical workflows

1. `clinical/all-visits-table.tsx`
2. `clinical/assessment-form.tsx`
3. `clinical/consultation-view.tsx`
4. `clinical/create-visit-dialog.tsx`
5. `clinical/lab-order-manager.tsx`
6. `clinical/outpatient-queue.tsx`
7. `clinical/patient-banner.tsx`
8. `clinical/patient-history.tsx`
9. `clinical/prescription-manager.tsx`
10. `clinical/record-viewer.tsx`
11. `clinical/treatment-plan-details.tsx`
12. `clinical/treatment-plan-manager.tsx`
13. `clinical/triage-queue.tsx`
14. `clinical/ward-manager.tsx`

### Communications Components (4 files)

**Priority**: MEDIUM - Patient communication

1. `communications/compose-message.tsx`
2. `communications/message-templates-dialog.tsx`
3. `communications/message-thread.tsx`
4. `communications/send-message-dialog.tsx`

### Diagnostic Components (2 files)

**Priority**: LOW - Specialized feature

1. `diagnostic/check-in-wizard.tsx`
2. `diagnostic/referring-provider-dialog.tsx`

### Inpatients Components (8 files)

**Priority**: MEDIUM - Hospital management

1. `inpatients/admission-details-dialog.tsx`
2. `inpatients/discharge-dialog.tsx`
3. `inpatients/edit-bed-dialog.tsx`
4. `inpatients/edit-ward-dialog.tsx`
5. `inpatients/new-admission-dialog.tsx`
6. `inpatients/new-ward-dialog.tsx`
7. `inpatients/transfer-dialog.tsx`
8. `inpatients/update-admission-status-dialog.tsx`

### Integrations Components (3 files)

**Priority**: LOW - Third-party integrations

1. `integrations/assignment-notification-banner.tsx`
2. `integrations/integration-dialog.tsx`
3. `integrations/integration-list.tsx`

### Laboratory Components (8 files)

**Priority**: MEDIUM - Lab workflows

1. `laboratory/file-upload-zone.tsx`
2. `laboratory/imaging-findings-form.tsx`
3. `laboratory/lab-package-form.tsx`
4. `laboratory/lab-test-form.tsx`
5. `laboratory/order-manager.tsx`
6. `laboratory/report-viewer-dialog.tsx`
7. `laboratory/result-entry-form.tsx`
8. `laboratory/sample-status-dialog.tsx`

### Outpatient Components (4 files)

**Priority**: MEDIUM - Outpatient workflows

1. `outpatient/complete-consultation-dialog.tsx`
2. `outpatient/register-walkin-dialog.tsx`
3. `outpatient/start-consultation-dialog.tsx`
4. `outpatient/visit-details-dialog.tsx`

### Patients Components (47 files)

**Priority**: HIGH - Largest feature area

#### Main Patient Components (3 files)

1. `patients/add-patient-dialog.tsx`
2. `patients/edit-patient-dialog.tsx`
3. `patients/fast-track-registration-form.tsx`

#### Charts Subcomponents (4 files)

4. `patients/charts/lab-results-chart.tsx`
5. `patients/charts/medication-adherence-chart.tsx`
6. `patients/charts/symptom-analysis-chart.tsx`
7. `patients/charts/vital-signs-chart.tsx`

#### Communication Subcomponents (6 files)

8. `patients/communication/ai-suggestions.tsx`
9. `patients/communication/communication-hub-enhanced.tsx`
10. `patients/communication/email-editor.tsx`
11. `patients/communication/message-inbox.tsx`
12. `patients/communication/sms-editor.tsx`
13. `patients/communication/whatsapp-editor.tsx`

#### Dialogs Subcomponents (4 files)

14. `patients/dialogs/edit-symptom-dialog.tsx`
15. `patients/dialogs/log-symptom-dialog.tsx`
16. `patients/dialogs/new-prescription-dialog.tsx`
17. `patients/dialogs/view-survey-dialog.tsx`

#### Patient Forms Subcomponents (12 files)

18. `patients/patient-forms/consent-form.tsx`
19. `patients/patient-forms/documents-form.tsx`
20. `patients/patient-forms/edit-communication-dialog.tsx`
21. `patients/patient-forms/edit-family-history-dialog.tsx`
22. `patients/patient-forms/edit-insurance-dialog.tsx`
23. `patients/patient-forms/edit-lifestyle-dialog.tsx`
24. `patients/patient-forms/edit-sdoh-dialog.tsx`
25. `patients/patient-forms/insurance-form.tsx`
26. `patients/patient-forms/lifestyle-form.tsx`
27. `patients/patient-forms/medical-history-form.tsx`
28. `patients/patient-forms/personal-info-form.tsx`

#### Profile Subcomponents (30 files)

29. `patients/profile/admissions-table.tsx`
30. `patients/profile/ai-insight-card.tsx`
31. `patients/profile/appointments-table.tsx`
32. `patients/profile/care-gaps-card.tsx`
33. `patients/profile/clinical-timeline.tsx`
34. `patients/profile/communication-hub.tsx`
35. `patients/profile/communication-preferences-card.tsx`
36. `patients/profile/consents-list.tsx`
37. `patients/profile/family-history-card.tsx`
38. `patients/profile/journey-map.tsx`
39. `patients/profile/lab-orders-table.tsx`
40. `patients/profile/lab-results-list.tsx`
41. `patients/profile/lab-results-table.tsx`
42. `patients/profile/lifestyle-card.tsx`
43. `patients/profile/lifestyle-manager.tsx`
44. `patients/profile/lifestyle-trends-card.tsx`
45. `patients/profile/medical-records-table.tsx`
46. `patients/profile/outcomes-list.tsx`
47. `patients/profile/outpatient-visits-table.tsx`
48. `patients/profile/prescriptions-list.tsx`
49. `patients/profile/profile-header.tsx`
50. `patients/profile/social-determinants-card.tsx`
51. `patients/profile/surgeries-table.tsx`
52. `patients/profile/symptom-tracker.tsx`
53. `patients/profile/symptoms-list.tsx`
54. `patients/profile/telehealth-recordings-card.tsx`
55. `patients/profile/treatment-plans-table.tsx`
56. `patients/profile/upcoming-appointments-card.tsx`
57. `patients/profile/vital-signs-card.tsx`
58. `patients/profile/vital-signs-input.tsx`

### Payments Components (2 files)

**Priority**: LOW - Payment processing

1. `payments/index.ts`
2. `payments/payment-dialog.tsx`

### Pharmacy Components (9 files)

**Priority**: MEDIUM - Pharmacy workflows

1. `pharmacy/dispense-dialog.tsx`
2. `pharmacy/dispensing-queue.tsx`
3. `pharmacy/inventory-list.tsx`
4. `pharmacy/new-sale-dialog.tsx`
5. `pharmacy/pos-dialog.tsx`
6. `pharmacy/pos-interface-advanced.tsx`
7. `pharmacy/pos-interface.tsx`
8. `pharmacy/prescription-details-dialog.tsx`
9. `pharmacy/stock-manager.tsx`

### Queue Components (1 file)

**Priority**: LOW - Queue management

1. `queue/queue-monitor.tsx`

### Records Components (4 files)

**Priority**: LOW - Medical records

1. `records/add-medical-record-dialog.tsx`
2. `records/loading.tsx` ⚠️ (Generic name - may be misplaced)
3. `records/page.tsx` ⚠️ (Page file in components - should be in app/)
4. `records/view-medical-record-dialog.tsx`

### Referrals Components (2 files)

**Priority**: LOW - Referral management

1. `referrals/new-referral-dialog.tsx`
2. `referrals/view-referral-dialog.tsx`

### Reminders Components (1 file)

**Priority**: LOW - Reminder system

1. `reminders/reminder-list.tsx`

### Schedules Components (5 files)

**Priority**: MEDIUM - Scheduling system

1. `schedules/doctor-leave-manager.tsx`
2. `schedules/doctor-schedule-manager.tsx`
3. `schedules/slot-generator.tsx`
4. `schedules/slot-manager.tsx`
5. `schedules/slots-management.tsx`

### Staff Components (3 files)

**Priority**: HIGH - Staff management

1. `staff/staff-filters.tsx`
2. `staff/staff-form.tsx`
3. `staff/staff-list.tsx`

### Surgery Components (7 files)

**Priority**: LOW - Surgery management

1. `surgery/create-ot-dialog.tsx`
2. `surgery/manage-theaters-dialog.tsx`
3. `surgery/ot-status-board.tsx`
4. `surgery/schedule-surgery-dialog.tsx`
5. `surgery/surgery-calendar.tsx`
6. `surgery/surgery-details-card.tsx`
7. `surgery/update-surgery-status-dialog.tsx`

### Telehealth Components (2 files)

**Priority**: LOW - Telehealth features

1. `telehealth/daily-video-call.tsx`
2. `telehealth/video-room.tsx`

### Treatment Plans Components (6 files)

**Priority**: MEDIUM - Treatment planning

1. `treatment-plans/add-treatment-plan-dialog.tsx`
2. `treatment-plans/new-clinical-pathway-dialog.tsx`
3. `treatment-plans/new-treatment-plan-dialog.tsx`
4. `treatment-plans/treatment-plan-detail-dialog.tsx`
5. `treatment-plans/treatment-plan-details-dialog.tsx` ⚠️ (Duplicate naming)
6. `treatment-plans/view-treatment-plan-dialog.tsx`

---

## Files Requiring Immediate Attention

### 🔴 Critical Issues

1. **Backup Files**
   - `appointments/ai-scheduler-dialog.tsx.backup` - Should be removed or moved to version control

2. **Misplaced Files**
   - `records/page.tsx` - Page component in components directory (should be in app/)
   - `records/loading.tsx` - Generic loading component (should be shared or removed)

3. **Example/Test Files**
   - `database-connection-example.tsx` - Example file that should be removed from production

4. **Duplicate Naming**
   - `treatment-plans/treatment-plan-detail-dialog.tsx`
   - `treatment-plans/treatment-plan-details-dialog.tsx`
   - These appear to be duplicates and should be consolidated

---

## Template Compliance Analysis

### Components Likely Non-Compliant

Based on the template requirements (8-section structure), the following components are likely non-compliant and require refactoring:

#### HIGH Priority (Core Features - 20 components)

**Root Level (5 components)**

1. `create-record-dialog.tsx`
2. `edit-record-dialog.tsx`
3. `feature-guard.tsx`
4. `patient-combobox.tsx`
5. `protected-route.tsx`

**Patients (3 components)** 6. `patients/add-patient-dialog.tsx` 7. `patients/edit-patient-dialog.tsx` 8. `patients/fast-track-registration-form.tsx`

**Staff (3 components)** 9. `staff/staff-filters.tsx` 10. `staff/staff-form.tsx` 11. `staff/staff-list.tsx`

**Appointments (9 components)** 12. `appointments/appointment-calendar.tsx` 13. `appointments/appointment-details-dialog.tsx` 14. `appointments/appointment-filters.tsx` 15. `appointments/appointments-table.tsx` 16. `appointments/edit-appointment-dialog.tsx` 17. `appointments/enhanced-appointment-dialog.tsx` 18. `appointments/new-appointment-dialog.tsx` 19. `appointments/payment-step.tsx` 20. `appointments/slot-selection-step.tsx`

#### MEDIUM Priority (Secondary Features - 30 components)

**Clinical (14 components)** 21. `clinical/all-visits-table.tsx` 22. `clinical/assessment-form.tsx` 23. `clinical/consultation-view.tsx` 24. `clinical/create-visit-dialog.tsx` 25. `clinical/lab-order-manager.tsx` 26. `clinical/outpatient-queue.tsx` 27. `clinical/patient-banner.tsx` 28. `clinical/patient-history.tsx` 29. `clinical/prescription-manager.tsx` 30. `clinical/record-viewer.tsx` 31. `clinical/treatment-plan-details.tsx` 32. `clinical/treatment-plan-manager.tsx` 33. `clinical/triage-queue.tsx` 34. `clinical/ward-manager.tsx`

**Laboratory (8 components)** 35. `laboratory/file-upload-zone.tsx` 36. `laboratory/imaging-findings-form.tsx` 37. `laboratory/lab-package-form.tsx` 38. `laboratory/lab-test-form.tsx` 39. `laboratory/order-manager.tsx` 40. `laboratory/report-viewer-dialog.tsx` 41. `laboratory/result-entry-form.tsx` 42. `laboratory/sample-status-dialog.tsx`

**Pharmacy (8 components)** 43. `pharmacy/dispense-dialog.tsx` 44. `pharmacy/dispensing-queue.tsx` 45. `pharmacy/inventory-list.tsx` 46. `pharmacy/new-sale-dialog.tsx` 47. `pharmacy/pos-interface-advanced.tsx` 48. `pharmacy/pos-interface.tsx` 49. `pharmacy/prescription-details-dialog.tsx` 50. `pharmacy/stock-manager.tsx`

#### LOW Priority (Specialized Features - Can be deferred)

All remaining components in:

- AI (4 components)
- Surgery (7 components)
- Telehealth (2 components)
- Integrations (3 components)
- Diagnostic (2 components)
- And other low-priority areas

---

## Recommended Refactoring Approach

### Phase 1: Cleanup (Immediate)

1. Remove backup file: `appointments/ai-scheduler-dialog.tsx.backup`
2. Remove example file: `database-connection-example.tsx`
3. Move page file: `records/page.tsx` → `app/dashboard/records/page.tsx`
4. Investigate and consolidate duplicate treatment plan dialogs
5. Review `records/loading.tsx` for necessity

### Phase 2: High Priority Components (Week 1-2)

Focus on core features that users interact with most:

1. Patient management components (3 files)
2. Staff management components (3 files)
3. Appointment components (9 files)
4. Root level shared components (5 files)

**Total: 20 components**

### Phase 3: Medium Priority Components (Week 3-4)

1. Clinical workflow components (14 files)
2. Laboratory components (8 files)
3. Pharmacy components (8 files)

**Total: 30 components**

### Phase 4: Patient Profile Components (Week 5-6)

The patient profile has many subcomponents (47 total). These should be refactored as a cohesive unit:

1. Charts (4 files)
2. Communication (6 files)
3. Dialogs (4 files)
4. Forms (12 files)
5. Profile cards and tables (21 files)

### Phase 5: Low Priority Components (As needed)

Defer specialized features until core functionality is complete.

---

## Template Compliance Checklist

For each component, verify:

### ✅ Structure Compliance

- [ ] Follows 8-section structure
- [ ] Type definitions at top
- [ ] State management section
- [ ] Side effects section
- [ ] Event handlers section
- [ ] Helper functions section
- [ ] Render logic section
- [ ] Export section

### ✅ Import Compliance

- [ ] UI components from `@healthai/ui`
- [ ] Icons from `lucide-react`
- [ ] No custom UI component imports
- [ ] No direct third-party imports

### ✅ Code Quality

- [ ] No unused imports
- [ ] No console.log statements
- [ ] No `any` types
- [ ] Proper TypeScript types
- [ ] Error handling implemented
- [ ] Loading states implemented

### ✅ Accessibility

- [ ] Proper ARIA labels
- [ ] Keyboard navigation support
- [ ] Focus management

---

## Next Steps

1. ✅ **Complete this audit** (Task 22.1)
2. ⏭️ **Identify non-compliant components** (Task 22.2)
3. ⏭️ **Create prioritized refactoring list** (Task 22.3)
4. 🔄 **Begin Phase 1: Cleanup**
5. 🔄 **Begin Phase 2: High Priority Refactoring**

---

## Metrics

- **Total Components**: 156 files
- **High Priority**: 20 components
- **Medium Priority**: 30 components
- **Low Priority**: ~100 components
- **Immediate Cleanup**: 4-5 files
- **Estimated Refactoring Time**: 6-8 weeks (with parallel work)

---

**Report Generated**: January 30, 2026
**Next Review**: After Phase 1 completion
