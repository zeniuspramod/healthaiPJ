# Component Refactoring Priority List

**Generated**: January 30, 2026
**Purpose**: Prioritized action plan for refactoring tenant portal components to template compliance

---

## Executive Summary

**Total Components**: 156 files
**Immediate Cleanup**: 5 files
**High Priority**: 20 components
**Medium Priority**: 30 components
**Low Priority**: 101 components

**Estimated Timeline**: 6-9 weeks (1 developer) or 3-5 weeks (2 developers)

---

## Phase 0: Immediate Cleanup (1-2 days)

### Priority: CRITICAL

**Goal**: Remove problematic files and obvious code quality issues

### Tasks

#### 0.1 Remove Backup and Example Files

**Files to Remove**:

1. `apps/tenant/components/appointments/ai-scheduler-dialog.tsx.backup`
2. `apps/tenant/components/database-connection-example.tsx`

**Action**: Delete these files
**Time**: 5 minutes

#### 0.2 Move Misplaced Files

**Files to Move**:

1. `apps/tenant/components/records/page.tsx` → `apps/tenant/app/dashboard/records/page.tsx`

**Action**: Move to correct location
**Time**: 10 minutes

#### 0.3 Investigate Duplicate Files

**Files to Review**:

1. `apps/tenant/components/treatment-plans/treatment-plan-detail-dialog.tsx`
2. `apps/tenant/components/treatment-plans/treatment-plan-details-dialog.tsx`

**Action**: Compare files, consolidate if duplicate, remove one
**Time**: 30 minutes

#### 0.4 Review Generic Files

**Files to Review**:

1. `apps/tenant/components/records/loading.tsx`

**Action**: Determine if needed, move to shared location or remove
**Time**: 15 minutes

#### 0.5 Global Code Quality Fixes

**Actions**:

1. Remove ALL console.log statements (search: `grep -r "console.log" apps/tenant/components/`)
2. Remove ALL console.error statements (search: `grep -r "console.error" apps/tenant/components/`)
3. Remove ALL @ts-ignore comments (search: `grep -r "@ts-ignore" apps/tenant/components/`)
4. Fix ALL `any` types (search: `grep -r ": any" apps/tenant/components/`)

**Time**: 4-6 hours

**Total Phase 0 Time**: 1-2 days

---

## Phase 1: High Priority - Core Features (Week 1-2)

### Priority: HIGH

**Goal**: Refactor most-used components that users interact with daily

### 1.1 Root Level Shared Components (11 files)

#### 1.1.1 Critical Shared Components (5 files)

**Priority**: CRITICAL - Used across entire application

| #   | File                       | Issues                    | Est. Time |
| --- | -------------------------- | ------------------------- | --------- |
| 1   | `create-record-dialog.tsx` | No types, mixed structure | 2h        |
| 2   | `edit-record-dialog.tsx`   | No types, mixed structure | 2h        |
| 3   | `feature-guard.tsx`        | No types, missing docs    | 1.5h      |
| 4   | `patient-combobox.tsx`     | No types, mixed structure | 2h        |
| 5   | `protected-route.tsx`      | No types, missing docs    | 1.5h      |

**Subtotal**: 9 hours

#### 1.1.2 Already Compliant (2 files)

**Status**: ✅ Recently updated, no changes needed

| #   | File                 | Status       |
| --- | -------------------- | ------------ |
| 6   | `error-boundary.tsx` | ✅ Compliant |
| 7   | `error-fallback.tsx` | ✅ Compliant |

#### 1.1.3 Framework Components (4 files)

**Priority**: MEDIUM - Review for consistency

| #   | File                   | Issues           | Est. Time |
| --- | ---------------------- | ---------------- | --------- |
| 8   | `dashboard-layout.tsx` | Review structure | 1h        |
| 9   | `providers.tsx`        | Review structure | 1h        |
| 10  | `theme-provider.tsx`   | Review structure | 0.5h      |

**Subtotal**: 2.5 hours

**Total 1.1**: 11.5 hours

---

### 1.2 Patient Management Components (3 files)

**Priority**: CRITICAL - Core patient workflows

| #   | File                                        | Issues                         | Est. Time |
| --- | ------------------------------------------- | ------------------------------ | --------- |
| 1   | `patients/add-patient-dialog.tsx`           | No types, `as any`, large form | 3h        |
| 2   | `patients/edit-patient-dialog.tsx`          | No types, similar to add       | 3h        |
| 3   | `patients/fast-track-registration-form.tsx` | No types, mixed structure      | 2h        |

**Total 1.2**: 8 hours

---

### 1.3 Staff Management Components (3 files)

**Priority**: CRITICAL - Core staff workflows

| #   | File                      | Issues                                | Est. Time |
| --- | ------------------------- | ------------------------------------- | --------- |
| 1   | `staff/staff-form.tsx`    | 10+ console.logs, @ts-ignore, complex | 4h        |
| 2   | `staff/staff-list.tsx`    | No types, mixed structure             | 2h        |
| 3   | `staff/staff-filters.tsx` | No types, simple fix                  | 1h        |

**Total 1.3**: 7 hours

---

### 1.4 Appointment Management Components (9 files)

**Priority**: HIGH - Frequently used feature

| #   | File                                           | Issues                           | Est. Time |
| --- | ---------------------------------------------- | -------------------------------- | --------- |
| 1   | `appointments/new-appointment-dialog.tsx`      | @ts-ignore, `any` type, no types | 2h        |
| 2   | `appointments/edit-appointment-dialog.tsx`     | Similar to new                   | 2h        |
| 3   | `appointments/appointment-calendar.tsx`        | Complex, no types                | 3h        |
| 4   | `appointments/appointment-details-dialog.tsx`  | No types                         | 2h        |
| 5   | `appointments/appointment-filters.tsx`         | No types                         | 1h        |
| 6   | `appointments/appointments-table.tsx`          | No types                         | 2h        |
| 7   | `appointments/enhanced-appointment-dialog.tsx` | Complex, no types                | 3h        |
| 8   | `appointments/payment-step.tsx`                | No types                         | 1.5h      |
| 9   | `appointments/slot-selection-step.tsx`         | No types                         | 1.5h      |

**Total 1.4**: 18 hours

---

### Phase 1 Summary

| Section      | Files  | Hours          |
| ------------ | ------ | -------------- |
| Root Level   | 11     | 11.5           |
| Patients     | 3      | 8              |
| Staff        | 3      | 7              |
| Appointments | 9      | 18             |
| **TOTAL**    | **26** | **44.5 hours** |

**Timeline**: 2 weeks (1 developer) or 1 week (2 developers)

---

## Phase 2: Medium Priority - Secondary Features (Week 3-4)

### Priority: MEDIUM

**Goal**: Refactor clinical and operational workflows

### 2.1 Clinical Components (14 files)

**Priority**: MEDIUM-HIGH - Clinical workflows

| #   | File                                  | Issues                              | Est. Time |
| --- | ------------------------------------- | ----------------------------------- | --------- |
| 1   | `clinical/consultation-view.tsx`      | `any` type, console.errors, complex | 4h        |
| 2   | `clinical/assessment-form.tsx`        | No types, mixed structure           | 2.5h      |
| 3   | `clinical/prescription-manager.tsx`   | No types, complex                   | 3h        |
| 4   | `clinical/lab-order-manager.tsx`      | No types, complex                   | 3h        |
| 5   | `clinical/patient-banner.tsx`         | No types                            | 2h        |
| 6   | `clinical/patient-history.tsx`        | No types                            | 2.5h      |
| 7   | `clinical/treatment-plan-manager.tsx` | No types, complex                   | 3h        |
| 8   | `clinical/treatment-plan-details.tsx` | No types                            | 2h        |
| 9   | `clinical/record-viewer.tsx`          | No types                            | 2h        |
| 10  | `clinical/create-visit-dialog.tsx`    | No types                            | 2h        |
| 11  | `clinical/all-visits-table.tsx`       | No types                            | 2h        |
| 12  | `clinical/outpatient-queue.tsx`       | No types                            | 2h        |
| 13  | `clinical/triage-queue.tsx`           | No types                            | 2h        |
| 14  | `clinical/ward-manager.tsx`           | No types                            | 2h        |

**Total 2.1**: 36 hours

---

### 2.2 Laboratory Components (8 files)

**Priority**: MEDIUM - Lab workflows

| #   | File                                   | Issues                   | Est. Time |
| --- | -------------------------------------- | ------------------------ | --------- |
| 1   | `laboratory/order-manager.tsx`         | console.errors, no types | 3h        |
| 2   | `laboratory/result-entry-form.tsx`     | No types, complex        | 2.5h      |
| 3   | `laboratory/report-viewer-dialog.tsx`  | No types                 | 2h        |
| 4   | `laboratory/lab-test-form.tsx`         | No types                 | 2h        |
| 5   | `laboratory/lab-package-form.tsx`      | No types                 | 2h        |
| 6   | `laboratory/imaging-findings-form.tsx` | No types                 | 2h        |
| 7   | `laboratory/sample-status-dialog.tsx`  | No types                 | 1.5h      |
| 8   | `laboratory/file-upload-zone.tsx`      | No types                 | 1.5h      |

**Total 2.2**: 16.5 hours

---

### 2.3 Pharmacy Components (9 files)

**Priority**: MEDIUM - Pharmacy workflows

| #   | File                                       | Issues                  | Est. Time |
| --- | ------------------------------------------ | ----------------------- | --------- |
| 1   | `pharmacy/pos-interface.tsx`               | console.error, no types | 2.5h      |
| 2   | `pharmacy/pos-interface-advanced.tsx`      | Complex, no types       | 3h        |
| 3   | `pharmacy/stock-manager.tsx`               | No types, complex       | 2.5h      |
| 4   | `pharmacy/dispense-dialog.tsx`             | No types                | 2h        |
| 5   | `pharmacy/dispensing-queue.tsx`            | No types                | 2h        |
| 6   | `pharmacy/inventory-list.tsx`              | No types                | 2h        |
| 7   | `pharmacy/new-sale-dialog.tsx`             | No types                | 2h        |
| 8   | `pharmacy/pos-dialog.tsx`                  | No types                | 2h        |
| 9   | `pharmacy/prescription-details-dialog.tsx` | No types                | 2h        |

**Total 2.3**: 20 hours

---

### 2.4 Additional Medium Priority (9 files)

| #   | File                                            | Issues            | Est. Time |
| --- | ----------------------------------------------- | ----------------- | --------- |
| 1   | `inpatients/new-admission-dialog.tsx`           | No types          | 2h        |
| 2   | `inpatients/discharge-dialog.tsx`               | No types          | 2h        |
| 3   | `outpatient/register-walkin-dialog.tsx`         | No types          | 2h        |
| 4   | `outpatient/complete-consultation-dialog.tsx`   | No types          | 2h        |
| 5   | `communications/compose-message.tsx`            | No types          | 2h        |
| 6   | `communications/send-message-dialog.tsx`        | No types          | 2h        |
| 7   | `schedules/doctor-schedule-manager.tsx`         | No types, complex | 3h        |
| 8   | `schedules/slot-manager.tsx`                    | No types          | 2h        |
| 9   | `treatment-plans/new-treatment-plan-dialog.tsx` | No types          | 2h        |

**Total 2.4**: 19 hours

---

### Phase 2 Summary

| Section    | Files  | Hours          |
| ---------- | ------ | -------------- |
| Clinical   | 14     | 36             |
| Laboratory | 8      | 16.5           |
| Pharmacy   | 9      | 20             |
| Additional | 9      | 19             |
| **TOTAL**  | **40** | **91.5 hours** |

**Timeline**: 2-3 weeks (1 developer) or 1-2 weeks (2 developers)

---

## Phase 3: Patient Profile Components (Week 5-6)

### Priority: MEDIUM

**Goal**: Refactor patient profile subcomponents as cohesive unit

### 3.1 Charts Subcomponents (4 files)

| #   | File                                             | Est. Time |
| --- | ------------------------------------------------ | --------- |
| 1   | `patients/charts/lab-results-chart.tsx`          | 2h        |
| 2   | `patients/charts/medication-adherence-chart.tsx` | 2h        |
| 3   | `patients/charts/symptom-analysis-chart.tsx`     | 2h        |
| 4   | `patients/charts/vital-signs-chart.tsx`          | 2h        |

**Total 3.1**: 8 hours

---

### 3.2 Communication Subcomponents (6 files)

| #   | File                                                    | Est. Time |
| --- | ------------------------------------------------------- | --------- |
| 1   | `patients/communication/communication-hub-enhanced.tsx` | 3h        |
| 2   | `patients/communication/email-editor.tsx`               | 2h        |
| 3   | `patients/communication/sms-editor.tsx`                 | 2h        |
| 4   | `patients/communication/whatsapp-editor.tsx`            | 2h        |
| 5   | `patients/communication/message-inbox.tsx`              | 2h        |
| 6   | `patients/communication/ai-suggestions.tsx`             | 2h        |

**Total 3.2**: 13 hours

---

### 3.3 Dialogs Subcomponents (4 files)

| #   | File                                           | Est. Time |
| --- | ---------------------------------------------- | --------- |
| 1   | `patients/dialogs/log-symptom-dialog.tsx`      | 2h        |
| 2   | `patients/dialogs/edit-symptom-dialog.tsx`     | 2h        |
| 3   | `patients/dialogs/new-prescription-dialog.tsx` | 2h        |
| 4   | `patients/dialogs/view-survey-dialog.tsx`      | 2h        |

**Total 3.3**: 8 hours

---

### 3.4 Patient Forms Subcomponents (12 files)

| #   | File                                                    | Est. Time |
| --- | ------------------------------------------------------- | --------- |
| 1   | `patients/patient-forms/personal-info-form.tsx`         | 2h        |
| 2   | `patients/patient-forms/medical-history-form.tsx`       | 2.5h      |
| 3   | `patients/patient-forms/insurance-form.tsx`             | 2h        |
| 4   | `patients/patient-forms/documents-form.tsx`             | 2h        |
| 5   | `patients/patient-forms/consent-form.tsx`               | 2h        |
| 6   | `patients/patient-forms/lifestyle-form.tsx`             | 2h        |
| 7   | `patients/patient-forms/edit-insurance-dialog.tsx`      | 2h        |
| 8   | `patients/patient-forms/edit-lifestyle-dialog.tsx`      | 2h        |
| 9   | `patients/patient-forms/edit-family-history-dialog.tsx` | 2h        |
| 10  | `patients/patient-forms/edit-communication-dialog.tsx`  | 2h        |
| 11  | `patients/patient-forms/edit-sdoh-dialog.tsx`           | 2h        |

**Total 3.4**: 22.5 hours

---

### 3.5 Profile Cards and Tables (21 files)

| #   | File                                                  | Est. Time |
| --- | ----------------------------------------------------- | --------- |
| 1   | `patients/profile/profile-header.tsx`                 | 2h        |
| 2   | `patients/profile/upcoming-appointments-card.tsx`     | 1.5h      |
| 3   | `patients/profile/vital-signs-card.tsx`               | 2h        |
| 4   | `patients/profile/vital-signs-input.tsx`              | 2h        |
| 5   | `patients/profile/ai-insight-card.tsx`                | 2h        |
| 6   | `patients/profile/care-gaps-card.tsx`                 | 2h        |
| 7   | `patients/profile/lifestyle-card.tsx`                 | 1.5h      |
| 8   | `patients/profile/lifestyle-trends-card.tsx`          | 2h        |
| 9   | `patients/profile/family-history-card.tsx`            | 1.5h      |
| 10  | `patients/profile/social-determinants-card.tsx`       | 1.5h      |
| 11  | `patients/profile/communication-preferences-card.tsx` | 1.5h      |
| 12  | `patients/profile/telehealth-recordings-card.tsx`     | 1.5h      |
| 13  | `patients/profile/appointments-table.tsx`             | 2h        |
| 14  | `patients/profile/lab-orders-table.tsx`               | 2h        |
| 15  | `patients/profile/lab-results-table.tsx`              | 2h        |
| 16  | `patients/profile/prescriptions-list.tsx`             | 2h        |
| 17  | `patients/profile/medical-records-table.tsx`          | 2h        |
| 18  | `patients/profile/treatment-plans-table.tsx`          | 2h        |
| 19  | `patients/profile/admissions-table.tsx`               | 2h        |
| 20  | `patients/profile/surgeries-table.tsx`                | 2h        |
| 21  | `patients/profile/outpatient-visits-table.tsx`        | 2h        |

**Total 3.5**: 39 hours

---

### Phase 3 Summary

| Section       | Files  | Hours          |
| ------------- | ------ | -------------- |
| Charts        | 4      | 8              |
| Communication | 6      | 13             |
| Dialogs       | 4      | 8              |
| Forms         | 11     | 22.5           |
| Profile Cards | 21     | 39             |
| **TOTAL**     | **46** | **90.5 hours** |

**Timeline**: 2-3 weeks (1 developer) or 1-2 weeks (2 developers)

---

## Phase 4: Low Priority - Specialized Features (Week 7+)

### Priority: LOW

**Goal**: Refactor specialized and less-used features

### 4.1 Inpatient Components (Remaining 6 files)

| #   | File                                            | Est. Time |
| --- | ----------------------------------------------- | --------- |
| 1   | `inpatients/admission-details-dialog.tsx`       | 2h        |
| 2   | `inpatients/transfer-dialog.tsx`                | 2h        |
| 3   | `inpatients/update-admission-status-dialog.tsx` | 2h        |
| 4   | `inpatients/edit-bed-dialog.tsx`                | 1.5h      |
| 5   | `inpatients/edit-ward-dialog.tsx`               | 1.5h      |
| 6   | `inpatients/new-ward-dialog.tsx`                | 1.5h      |

**Total 4.1**: 10.5 hours

---

### 4.2 Surgery Components (7 files)

| #   | File                                       | Est. Time |
| --- | ------------------------------------------ | --------- |
| 1   | `surgery/schedule-surgery-dialog.tsx`      | 2.5h      |
| 2   | `surgery/surgery-calendar.tsx`             | 3h        |
| 3   | `surgery/surgery-details-card.tsx`         | 2h        |
| 4   | `surgery/ot-status-board.tsx`              | 2.5h      |
| 5   | `surgery/create-ot-dialog.tsx`             | 2h        |
| 6   | `surgery/manage-theaters-dialog.tsx`       | 2h        |
| 7   | `surgery/update-surgery-status-dialog.tsx` | 2h        |

**Total 4.2**: 16 hours

---

### 4.3 Remaining Components (Various)

**AI Components (4 files)**: 8 hours
**Telehealth Components (2 files)**: 4 hours
**Integrations Components (3 files)**: 6 hours
**Diagnostic Components (2 files)**: 4 hours
**Referrals Components (2 files)**: 4 hours
**Records Components (2 files)**: 4 hours
**Reminders Components (1 file)**: 2 hours
**Queue Components (1 file)**: 2 hours
**Payments Components (2 files)**: 4 hours
**Schedules Components (Remaining 3 files)**: 6 hours
**Treatment Plans Components (Remaining 5 files)**: 10 hours
**Outpatient Components (Remaining 2 files)**: 4 hours
**Communications Components (Remaining 2 files)**: 4 hours
**Appointments Components (Remaining 6 files)**: 12 hours

**Total 4.3**: 74 hours

---

### Phase 4 Summary

| Section   | Files   | Hours           |
| --------- | ------- | --------------- |
| Inpatient | 6       | 10.5            |
| Surgery   | 7       | 16              |
| Various   | ~30     | 74              |
| **TOTAL** | **~43** | **100.5 hours** |

**Timeline**: 2-3 weeks (1 developer) or 1-2 weeks (2 developers)

---

## Overall Summary

| Phase     | Priority | Files   | Hours         | Timeline (1 dev) | Timeline (2 devs) |
| --------- | -------- | ------- | ------------- | ---------------- | ----------------- |
| 0         | CRITICAL | 5       | 8             | 1-2 days         | 1 day             |
| 1         | HIGH     | 26      | 44.5          | 2 weeks          | 1 week            |
| 2         | MEDIUM   | 40      | 91.5          | 2-3 weeks        | 1-2 weeks         |
| 3         | MEDIUM   | 46      | 90.5          | 2-3 weeks        | 1-2 weeks         |
| 4         | LOW      | 43      | 100.5         | 2-3 weeks        | 1-2 weeks         |
| **TOTAL** |          | **160** | **335 hours** | **8-11 weeks**   | **4-6 weeks**     |

---

## Recommended Execution Strategy

### Option 1: Sequential (1 Developer)

- **Timeline**: 8-11 weeks
- **Approach**: Complete phases in order
- **Pros**: Consistent quality, single point of ownership
- **Cons**: Longer timeline

### Option 2: Parallel (2 Developers)

- **Timeline**: 4-6 weeks
- **Approach**: Split phases between developers
- **Developer 1**: Phases 0, 1, 3
- **Developer 2**: Phases 2, 4
- **Pros**: Faster completion
- **Cons**: Requires coordination

### Option 3: Hybrid (2-3 Developers)

- **Timeline**: 3-4 weeks
- **Approach**: All developers on Phase 0, then split
- **Week 1**: All on Phase 0 + start Phase 1
- **Week 2-3**: Split remaining phases
- **Week 4**: Final review and cleanup
- **Pros**: Fastest completion, shared knowledge
- **Cons**: Requires strong coordination

---

## Success Metrics

### Code Quality Metrics

- [ ] 0 console.log statements
- [ ] 0 @ts-ignore comments
- [ ] 0 `any` types
- [ ] 100% components follow 8-section structure
- [ ] 100% components have proper type definitions
- [ ] 100% components have JSDoc comments
- [ ] 100% imports organized consistently

### Testing Metrics

- [ ] All refactored components pass TypeScript compilation
- [ ] All refactored components pass ESLint
- [ ] No visual regressions
- [ ] No functional regressions

### Documentation Metrics

- [ ] All components documented
- [ ] Refactoring guide created
- [ ] Template compliance guide updated

---

## Risk Mitigation

### Risk 1: Breaking Changes

**Mitigation**:

- Test each component after refactoring
- Use feature flags for major changes
- Maintain backward compatibility

### Risk 2: Timeline Slippage

**Mitigation**:

- Buffer time in estimates (20%)
- Weekly progress reviews
- Adjust priorities as needed

### Risk 3: Scope Creep

**Mitigation**:

- Strict adherence to template compliance only
- No feature additions during refactoring
- Document future improvements separately

---

## Next Actions

1. ✅ Review and approve this priority list
2. ⏭️ Assign developers to phases
3. ⏭️ Set up tracking board (Jira/GitHub Projects)
4. ⏭️ Create refactoring branch strategy
5. ⏭️ Begin Phase 0: Immediate Cleanup

---

**Document Generated**: January 30, 2026
**Next Review**: After Phase 0 completion
**Owner**: Development Team Lead
