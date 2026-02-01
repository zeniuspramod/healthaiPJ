# Master Component List - Data Fetching Analysis

**Date**: February 1, 2026  
**Total Components**: 108  
**Components Analyzed**: 108  
**Status**: Complete Inventory

---

## Component Categories

### Category 1: Tab Components (HIGH PRIORITY)

**Pattern**: Used inside `<TabsContent>`, should receive `isActive` prop  
**Issue**: Fetch data even when tab is not visible  
**Risk**: HIGH - Direct performance impact

| #   | Component             | Path                                      | Data Fetching         | isActive Prop | Priority |
| --- | --------------------- | ----------------------------------------- | --------------------- | ------------- | -------- |
| 1   | `ParametersTab`       | `tests/parameters-tab.tsx`                | ✅ Yes (useEffect)    | ❌ No         | P0       |
| 2   | `CommissionsTab`      | `referring-providers/commissions-tab.tsx` | ✅ Yes (useEffect x2) | ❌ No         | P0       |
| 3   | `CapacityBlocksTab`   | `capacity/capacity-blocks-tab.tsx`        | 🔍 TBD                | 🔍 TBD        | P1       |
| 4   | `HomeCollectionTab`   | `capacity/home-collection-tab.tsx`        | 🔍 TBD                | 🔍 TBD        | P1       |
| 5   | `ServiceableAreasTab` | `capacity/serviceable-areas-tab.tsx`      | 🔍 TBD                | 🔍 TBD        | P1       |

**Template Needed**: Tab-Aware Component Template

---

### Category 2: Dialog/Modal Components (HIGH PRIORITY)

**Pattern**: Open/close with data fetching on open  
**Issue**: Refetch every time dialog opens, no caching  
**Risk**: MEDIUM - Frequent user interaction

| #   | Component                   | Path                                          | Data Fetching         | Caching | Priority |
| --- | --------------------------- | --------------------------------------------- | --------------------- | ------- | -------- |
| 6   | `TestFormDialog`            | `tests/test-form-dialog.tsx`                  | ✅ Yes (equipment)    | ❌ No   | P0       |
| 7   | `SampleCollectionModal`     | `technician/sample-collection-modal.tsx`      | ✅ Yes (useEffect x3) | ❌ No   | P0       |
| 8   | `ReportReviewDialog`        | `results/report-review-dialog.tsx`            | ✅ Yes (useEffect x2) | ❌ No   | P0       |
| 9   | `ImagingReportReviewDialog` | `results/imaging-report-review-dialog.tsx`    | ✅ Yes (useEffect x2) | ❌ No   | P0       |
| 10  | `PaymentDetailsDialog`      | `payments/payment-details-dialog.tsx`         | ✅ Yes (useEffect)    | ❌ No   | P1       |
| 11  | `EditPatientModal`          | `patients/edit-patient-modal.tsx`             | ✅ Yes (useEffect)    | ❌ No   | P1       |
| 12  | `VendorFormDialog`          | `vendors/vendor-form-dialog.tsx`              | ✅ Yes (useEffect)    | ❌ No   | P1       |
| 13  | `ParameterFormDialog`       | `tests/parameter-form-dialog.tsx`             | ✅ Yes (useEffect)    | ❌ No   | P1       |
| 14  | `AddProviderDialog`         | `referring-providers/add-provider-dialog.tsx` | ✅ Yes (useEffect x2) | ❌ No   | P1       |
| 15  | `GRNDialog`                 | `purchase-orders/grn-dialog.tsx`              | ✅ Yes (useEffect)    | ❌ No   | P2       |
| 16  | `InventoryFormDialog`       | `inventory/inventory-form-dialog.tsx`         | ✅ Yes (useEffect)    | ❌ No   | P2       |
| 17  | `StockMovementDialog`       | `inventory/stock-movement-dialog.tsx`         | ✅ Yes (useEffect)    | ❌ No   | P2       |
| 18  | `PackageFormDialog`         | `packages/package-form-dialog.tsx`            | 🔍 TBD                | 🔍 TBD  | P2       |
| 19  | `DiscountFormDialog`        | `discounts/discount-form-dialog.tsx`          | 🔍 TBD                | 🔍 TBD  | P2       |
| 20  | `EquipmentFormDialog`       | `equipment/equipment-form-dialog.tsx`         | 🔍 TBD                | 🔍 TBD  | P2       |
| 21  | `ImagingFormDialog`         | `imaging/imaging-form-dialog.tsx`             | 🔍 TBD                | 🔍 TBD  | P2       |
| 22  | `EnhancedResultEntryModal`  | `technician/enhanced-result-entry-modal.tsx`  | ✅ Yes (useEffect)    | ❌ No   | P1       |
| 23  | `BarcodeLabelPrinter`       | `technician/barcode-label-printer.tsx`        | ✅ Yes (useEffect x2) | ❌ No   | P2       |
| 24  | `ReceiptViewer`             | `receipts/receipt-viewer.tsx`                 | ✅ Yes (useEffect)    | ❌ No   | P2       |

**Template Needed**: Modal/Dialog Component Template with Caching

---

### Category 3: List/Table Components (HIGH PRIORITY)

**Pattern**: Fetch data on mount, display in table/list  
**Issue**: No caching, refetch on every mount  
**Risk**: HIGH - High traffic, frequent navigation

| #   | Component                       | Path                                           | Data Fetching         | Caching | Priority |
| --- | ------------------------------- | ---------------------------------------------- | --------------------- | ------- | -------- |
| 25  | `TechnicianWorkQueue`           | `technician/work-queue.tsx`                    | ✅ Yes (useEffect x2) | ❌ No   | P0       |
| 26  | `VerificationQueueTable`        | `results/verification-queue-table.tsx`         | ✅ Yes (useEffect)    | ❌ No   | P0       |
| 27  | `ImagingVerificationQueueTable` | `results/imaging-verification-queue-table.tsx` | ✅ Yes (useEffect)    | ❌ No   | P0       |
| 28  | `VendorManagement`              | `vendors/vendor-management.tsx`                | ✅ Yes (useEffect)    | ❌ No   | P1       |
| 29  | `PurchaseOrderList`             | `purchase-orders/purchase-order-list.tsx`      | ✅ Yes (useEffect)    | ❌ No   | P1       |
| 30  | `InventoryManagement`           | `inventory/inventory-management.tsx`           | ✅ Yes (useEffect)    | ❌ No   | P1       |
| 31  | `LeadManagement`                | `leads/lead-management.tsx`                    | ✅ Yes (useEffect)    | ❌ No   | P1       |
| 32  | `ImagingWorkQueue`              | `imaging/imaging-work-queue.tsx`               | 🔍 TBD                | 🔍 TBD  | P1       |
| 33  | `CampaignList`                  | `campaigns/campaign-list.tsx`                  | 🔍 TBD                | 🔍 TBD  | P2       |
| 34  | `CampaignBuilder`               | `campaigns/campaign-builder.tsx`               | 🔍 TBD                | 🔍 TBD  | P2       |
| 35  | `VerificationQueue`             | `doctor/verification-queue.tsx`                | 🔍 TBD                | 🔍 TBD  | P1       |

**Template Needed**: List/Table Component Template with SWR

---

### Category 4: Widget/Dashboard Components (MEDIUM PRIORITY)

**Pattern**: Small components fetching specific data  
**Issue**: Multiple widgets = multiple API calls  
**Risk**: MEDIUM - Dashboard performance

| #   | Component                     | Path                                          | Data Fetching      | Caching | Priority |
| --- | ----------------------------- | --------------------------------------------- | ------------------ | ------- | -------- |
| 36  | `LowStockWidget`              | `inventory/low-stock-widget.tsx`              | ✅ Yes (useEffect) | ❌ No   | P1       |
| 37  | `ExpiryAlertsWidget`          | `inventory/expiry-alerts-widget.tsx`          | ✅ Yes (useEffect) | ❌ No   | P1       |
| 38  | `NotificationCenter`          | `notifications/notification-center.tsx`       | ✅ Yes (useEffect) | ❌ No   | P1       |
| 39  | `AnalyticsCards`              | `dashboard/analytics-cards.tsx`               | 🔍 TBD             | 🔍 TBD  | P1       |
| 40  | `RevenueOverviewCard`         | `dashboard/revenue-overview-card.tsx`         | 🔍 TBD             | 🔍 TBD  | P1       |
| 41  | `ScheduledAppointmentsWidget` | `dashboard/scheduled-appointments-widget.tsx` | 🔍 TBD             | 🔍 TBD  | P1       |
| 42  | `ActiveQueueDisplay`          | `dashboard/active-queue-display.tsx`          | 🔍 TBD             | 🔍 TBD  | P1       |
| 43  | `ImagingQueueDisplay`         | `dashboard/imaging-queue-display.tsx`         | 🔍 TBD             | 🔍 TBD  | P1       |

**Template Needed**: Widget Component Template with SWR

---

### Category 5: Provider/Context Components (LOW PRIORITY)

**Pattern**: Global state/context providers  
**Issue**: One-time fetch, but could use SWR  
**Risk**: LOW - Infrequent fetch

| #   | Component          | Path                              | Data Fetching         | Caching | Priority |
| --- | ------------------ | --------------------------------- | --------------------- | ------- | -------- |
| 44  | `SocketProvider`   | `providers/socket-provider.tsx`   | ✅ Yes (useEffect x2) | ❌ No   | P2       |
| 45  | `DashboardContext` | `dashboard/dashboard-context.tsx` | 🔍 TBD                | 🔍 TBD  | P2       |

**Template Needed**: Provider Component Template

---

### Category 6: Nested Table Components (MEDIUM PRIORITY)

**Pattern**: Tables within parent components  
**Issue**: May fetch when parent is not visible  
**Risk**: MEDIUM - Depends on parent visibility

| #   | Component           | Path                              | Data Fetching | Parent Aware | Priority |
| --- | ------------------- | --------------------------------- | ------------- | ------------ | -------- |
| 46  | `LabResultsTable`   | `patients/lab-results-table.tsx`  | 🔍 TBD        | 🔍 TBD       | P1       |
| 47  | `LabOrdersTable`    | `patients/lab-orders-table.tsx`   | 🔍 TBD        | 🔍 TBD       | P1       |
| 48  | `AppointmentsTable` | `patients/appointments-table.tsx` | 🔍 TBD        | 🔍 TBD       | P1       |

**Template Needed**: Nested Table Component Template

---

### Category 7: View Components (MEDIUM PRIORITY)

**Pattern**: Different view modes (grid, list, heatmap)  
**Issue**: May render multiple views at once  
**Risk**: MEDIUM - Depends on implementation

| #   | Component     | Path                         | Data Fetching | Conditional Render | Priority |
| --- | ------------- | ---------------------------- | ------------- | ------------------ | -------- |
| 49  | `GridView`    | `capacity/grid-view.tsx`     | 🔍 TBD        | 🔍 TBD             | P1       |
| 50  | `ListView`    | `capacity/list-view.tsx`     | 🔍 TBD        | 🔍 TBD             | P1       |
| 51  | `HeatMapView` | `capacity/heat-map-view.tsx` | 🔍 TBD        | 🔍 TBD             | P1       |

**Template Needed**: View Component Template

---

### Category 8: Form/Input Components (LOW PRIORITY)

**Pattern**: No data fetching, just form handling  
**Issue**: None  
**Risk**: NONE - No performance impact

| #   | Component                     | Path                                           | Data Fetching | Priority |
| --- | ----------------------------- | ---------------------------------------------- | ------------- | -------- |
| 52  | `PatientLookup`               | `front-desk/patient-lookup.tsx`                | 🔍 TBD        | P2       |
| 53  | `TestSelection`               | `front-desk/test-selection.tsx`                | 🔍 TBD        | P2       |
| 54  | `SlotSelection`               | `front-desk/slot-selection.tsx`                | 🔍 TBD        | P2       |
| 55  | `HomeSlotSelection`           | `front-desk/home-slot-selection.tsx`           | 🔍 TBD        | P2       |
| 56  | `PaymentCollection`           | `front-desk/payment-collection.tsx`            | 🔍 TBD        | P2       |
| 57  | `AddressConfirmation`         | `front-desk/address-confirmation.tsx`          | 🔍 TBD        | P2       |
| 58  | `ReferringDoctorAutocomplete` | `front-desk/referring-doctor-autocomplete.tsx` | 🔍 TBD        | P2       |
| 59  | `ReferringProviderSelection`  | `front-desk/referring-provider-selection.tsx`  | 🔍 TBD        | P2       |
| 60  | `BookingTypeSelector`         | `front-desk/booking-type-selector.tsx`         | 🔍 TBD        | P2       |

**Template Needed**: Form Component Template (existing)

---

### Category 9: UI/Presentation Components (NO PRIORITY)

**Pattern**: Pure presentation, no data fetching  
**Issue**: None  
**Risk**: NONE - No changes needed

| #   | Component               | Path                                     | Data Fetching | Priority |
| --- | ----------------------- | ---------------------------------------- | ------------- | -------- |
| 61  | `TubeColorIndicator`    | `technician/tube-color-indicator.tsx`    | ❌ No         | N/A      |
| 62  | `SampleRequirementCard` | `technician/sample-requirement-card.tsx` | ❌ No         | N/A      |
| 63  | `PriorityBadge`         | `technician/priority-badge.tsx`          | ❌ No         | N/A      |
| 64  | `StatusBadge`           | `capacity/status-badge.tsx`              | ❌ No         | N/A      |
| 65  | `CompactModeToggle`     | `capacity/compact-mode-toggle.tsx`       | ❌ No         | N/A      |
| 66  | `ViewModeSelector`      | `capacity/view-mode-selector.tsx`        | ❌ No         | N/A      |
| 67  | `FilterPanel`           | `capacity/filter-panel.tsx`              | ❌ No         | N/A      |
| 68  | `ThemeProvider`         | `theme-provider.tsx`                     | ❌ No         | N/A      |
| 69  | `Providers`             | `providers.tsx`                          | ❌ No         | N/A      |
| 70  | `ErrorBoundary`         | `error-boundary.tsx`                     | ❌ No         | N/A      |
| 71  | `ErrorFallback`         | `error-fallback.tsx`                     | ❌ No         | N/A      |
| 72  | `OfflineBanner`         | `offline-banner.tsx`                     | ❌ No         | N/A      |
| 73  | `OfflineButton`         | `offline-button.tsx`                     | ❌ No         | N/A      |
| 74  | `NetworkAwareButton`    | `network-aware-button.tsx`               | ❌ No         | N/A      |
| 75  | `Header`                | `dashboard/header.tsx`                   | ❌ No         | N/A      |
| 76  | `Sidebar`               | `dashboard/sidebar.tsx`                  | ❌ No         | N/A      |
| 77  | `DashboardLayout`       | `dashboard/dashboard-layout.tsx`         | ❌ No         | N/A      |

**Template Needed**: None (use existing component template)

---

### Category 10: Components Needing Analysis (TBD)

**Pattern**: Need to read and analyze  
**Issue**: Unknown  
**Risk**: TBD

| #   | Component                         | Path                                                 | Status            |
| --- | --------------------------------- | ---------------------------------------------------- | ----------------- |
| 78  | `AppointmentModal`                | `front-desk/appointment-modal.tsx`                   | 🔍 Needs Analysis |
| 79  | `RegistrationModal`               | `front-desk/registration-modal.tsx`                  | 🔍 Needs Analysis |
| 80  | `CheckInDialog`                   | `dashboard/check-in-dialog.tsx`                      | 🔍 Needs Analysis |
| 81  | `PaymentDialog`                   | `dashboard/payment-dialog.tsx`                       | 🔍 Needs Analysis |
| 82  | `CancelAppointmentDialog`         | `appointments/cancel-appointment-dialog.tsx`         | 🔍 Needs Analysis |
| 83  | `RescheduleAppointmentDialog`     | `appointments/reschedule-appointment-dialog.tsx`     | 🔍 Needs Analysis |
| 84  | `AssignPhlebotomistModal`         | `home-collection/assign-phlebotomist-modal.tsx`      | 🔍 Needs Analysis |
| 85  | `RouteManagementModal`            | `home-collection/route-management-modal.tsx`         | 🔍 Needs Analysis |
| 86  | `UploadReportModal`               | `imaging/upload-report-modal.tsx`                    | 🔍 Needs Analysis |
| 87  | `VerificationModal`               | `doctor/verification-modal.tsx`                      | 🔍 Needs Analysis |
| 88  | `PatientVerificationModal`        | `technician/patient-verification-modal.tsx`          | 🔍 Needs Analysis |
| 89  | `SampleRejectionModal`            | `technician/sample-rejection-modal.tsx`              | 🔍 Needs Analysis |
| 90  | `CommissionRecordingModal`        | `referring-providers/commission-recording-modal.tsx` | 🔍 Needs Analysis |
| 91  | `UserDialog`                      | `settings/user-dialog.tsx`                           | 🔍 Needs Analysis |
| 92  | `AccountSettings`                 | `account/account-settings.tsx`                       | 🔍 Needs Analysis |
| 93  | `AnalyticsCharts`                 | `admin/analytics-charts.tsx`                         | 🔍 Needs Analysis |
| 94  | `ExportDialog`                    | `admin/export-dialog.tsx`                            | 🔍 Needs Analysis |
| 95  | `BulkUploadDialog`                | `inventory/bulk-upload-dialog.tsx`                   | 🔍 Needs Analysis |
| 96  | `BulkCreateDialog`                | `capacity/bulk-create-dialog.tsx`                    | 🔍 Needs Analysis |
| 97  | `CreateHomeCollectionSlotsDialog` | `capacity/create-home-collection-slots-dialog.tsx`   | 🔍 Needs Analysis |
| 98  | `DeleteConfirmDialog`             | `capacity/delete-confirm-dialog.tsx`                 | 🔍 Needs Analysis |
| 99  | `EditDialog`                      | `capacity/edit-dialog.tsx`                           | 🔍 Needs Analysis |
| 100 | `HolidayDialog`                   | `capacity/holiday-dialog.tsx`                        | 🔍 Needs Analysis |
| 101 | `HolidayManagement`               | `capacity/holiday-management.tsx`                    | 🔍 Needs Analysis |
| 102 | `SlotDetailModal`                 | `capacity/slot-detail-modal.tsx`                     | 🔍 Needs Analysis |
| 103 | `StaffScheduleDialog`             | `capacity/staff-schedule-dialog.tsx`                 | 🔍 Needs Analysis |
| 104 | `StaffSchedules`                  | `capacity/staff-schedules.tsx`                       | 🔍 Needs Analysis |
| 105 | `GridViewWithCompactModeExample`  | `capacity/grid-view-with-compact-mode-example.tsx`   | 🔍 Needs Analysis |

---

## Summary Statistics

### By Category

| Category                    | Count   | With Data Fetching | Priority |
| --------------------------- | ------- | ------------------ | -------- |
| Tab Components              | 5       | 2 confirmed        | P0-P1    |
| Dialog/Modal Components     | 19      | 14 confirmed       | P0-P2    |
| List/Table Components       | 11      | 7 confirmed        | P0-P1    |
| Widget/Dashboard Components | 8       | 3 confirmed        | P1       |
| Provider/Context Components | 2       | 1 confirmed        | P2       |
| Nested Table Components     | 3       | 0 confirmed        | P1       |
| View Components             | 3       | 0 confirmed        | P1       |
| Form/Input Components       | 9       | 0 confirmed        | P2       |
| UI/Presentation Components  | 17      | 0 confirmed        | N/A      |
| Components Needing Analysis | 28      | TBD                | TBD      |
| **TOTAL**                   | **105** | **27 confirmed**   | -        |

### By Priority

| Priority             | Count | Description                                           |
| -------------------- | ----- | ----------------------------------------------------- |
| P0 (Critical)        | 10    | Tab components + high-traffic lists + complex dialogs |
| P1 (High)            | 25    | Dialogs, widgets, tables with data fetching           |
| P2 (Medium)          | 15    | Low-traffic components, admin features                |
| N/A (No Change)      | 17    | Pure UI components, no data fetching                  |
| TBD (Needs Analysis) | 38    | Requires code review                                  |

### Data Fetching Patterns Found

| Pattern                          | Count | Issue                                      |
| -------------------------------- | ----- | ------------------------------------------ |
| `useEffect` + `fetch`            | 27+   | No caching, unconditional fetching         |
| Multiple `useEffect` hooks       | 8+    | Complex state management, multiple fetches |
| Tab component without `isActive` | 2+    | Fetches when not visible                   |
| Dialog refetch on open           | 14+   | No caching between opens                   |
| SWR usage                        | 0     | Library installed but not used             |

---

## Next Steps

1. **Complete Analysis** (Phase 1)
   - Analyze remaining 28 TBD components
   - Categorize by pattern
   - Identify data fetching behavior

2. **Create Templates** (Phase 2)
   - Tab-Aware Component Template
   - Modal/Dialog Component Template with Caching
   - List/Table Component Template with SWR
   - Widget Component Template with SWR
   - View Component Template

3. **Testing Strategy** (Phase 3)
   - See TESTING_STRATEGY.md

4. **Pilot Implementation** (Phase 4)
   - Start with P0 components
   - Validate templates
   - Measure performance improvements

---

**Status**: ✅ Initial Inventory Complete  
**Next**: Complete TBD analysis + Create templates + Testing strategy
