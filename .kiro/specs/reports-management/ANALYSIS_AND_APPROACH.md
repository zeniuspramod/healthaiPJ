# Reports Management Feature - Analysis & Approach

**Date**: February 1, 2026  
**Feature**: Released Reports Management & Resend Functionality  
**Type**: UI-focused feature with existing API integration

---

## 1. Requirements Analysis

### User Story

As a lab administrator/staff member, I want to:

- View all released reports (Lab Tests + Imaging) in one place
- See patient details (Name, MRN, DOB) and test/scan information
- Filter reports by date, date range, and report type
- View individual reports
- Resend reports via WhatsApp, SMS, or Email
- Navigate through paginated results (10 records per page by default)

### Current State

- **Verification Queue**: Exists for draft/verified reports awaiting release
- **Released Reports View**: Missing - no way to see/manage released reports
- **APIs**: All necessary endpoints exist
- **Services**: ResultService and ImagingService already implemented

---

## 2. Technical Analysis

### Existing APIs (Already Available)

#### Lab Results APIs

```
GET  /api/results/verification-queue     - Draft/verified reports
GET  /api/results/[id]                   - Single report details
POST /api/results/[id]/release           - Release report (supports deliveryMode)
GET  /api/results/[id]/history           - Report history
```

#### Imaging Results APIs

```
GET  /api/imaging-orders/verification-queue  - Draft/verified imaging
GET  /api/imaging-orders/[id]                - Single imaging order details
POST /api/imaging-orders/[id]/release        - Release imaging report
GET  /api/imaging-orders/[id]/history        - Imaging history
```

### Missing API (Need to Create)

```
GET  /api/reports/released                   - Get all released reports (Lab + Imaging)
POST /api/reports/[id]/resend                - Resend report with delivery options
```

### Data Structure (Based on Existing Code)

#### Lab Result Item

```typescript
interface LabReportItem {
  id: string;
  reportNumber: string;
  reportDate: string;
  status: "released";
  type: "lab";

  // Patient info
  patient: {
    id: string;
    firstName: string;
    lastName: string;
    mrn: string;
    dateOfBirth: string;
    phone: string;
    email: string;
  };

  // Test info
  tests: string[]; // Array of test names

  // Metadata
  releasedAt: string;
  releasedBy: string;
  deliveryMode: string; // 'whatsapp' | 'sms' | 'email' | 'portal'

  // Critical flags
  hasCriticalValues: boolean;
}
```

#### Imaging Report Item

```typescript
interface ImagingReportItem {
  id: string;
  orderNumber: string;
  reportDate: string;
  status: "released";
  type: "imaging";

  // Patient info
  patient: {
    id: string;
    firstName: string;
    lastName: string;
    mrn: string;
    dateOfBirth: string;
    phone: string;
    email: string;
  };

  // Scan info
  scans: string[]; // Array of scan types (X-Ray, CT, MRI, etc.)

  // Metadata
  releasedAt: string;
  releasedBy: string;
  deliveryMode: string;

  // Report details
  reportUrl?: string;
  findings?: string;
}
```

#### Unified Report Item

```typescript
type ReportItem = LabReportItem | ImagingReportItem;

interface ReportsResponse {
  reports: ReportItem[];
  total: number;
  page: number;
  pageSize: number;
}
```

---

## 3. Implementation Approach

### Phase 1: Backend API (New Endpoints)

#### 1.1 Create Released Reports API

**File**: `apps/diagnostic-center/app/api/reports/released/route.ts`

**Features**:

- Fetch both lab results and imaging orders with status='released'
- Support filtering by:
  - Date range (startDate, endDate)
  - Report type (lab, imaging, all)
  - Patient search (name, MRN)
- Support pagination (page, pageSize)
- Sort by releasedAt DESC (newest first)
- Return unified data structure

**Query Parameters**:

```typescript
{
  page?: number          // Default: 1
  pageSize?: number      // Default: 10
  type?: 'lab' | 'imaging' | 'all'  // Default: 'all'
  startDate?: string     // ISO date
  endDate?: string       // ISO date
  search?: string        // Patient name or MRN
}
```

#### 1.2 Create Resend Report API

**File**: `apps/diagnostic-center/app/api/reports/[id]/resend/route.ts`

**Features**:

- Resend released report via selected delivery mode
- Support multiple delivery modes: whatsapp, sms, email
- Log resend action in history
- Emit socket event for real-time updates

**Request Body**:

```typescript
{
  deliveryModes: ('whatsapp' | 'sms' | 'email')[]  // Can send to multiple
  type: 'lab' | 'imaging'  // Report type
}
```

### Phase 2: Service Layer Updates

#### 2.1 Update ResultService

**File**: `packages/services/src/diagnostic/results/result-service.ts`

Add methods:

```typescript
// Get released lab results with filters
async getReleasedResults(
  tenantId: string,
  filters: {
    startDate?: Date
    endDate?: Date
    search?: string
    page: number
    pageSize: number
  }
): Promise<{ results: LabResult[], total: number }>

// Resend lab result
async resendResult(
  tenantId: string,
  resultId: string,
  deliveryModes: string[]
): Promise<void>
```

#### 2.2 Update ImagingService

**File**: `packages/services/src/diagnostic/imaging/imaging-service.ts`

Add methods:

```typescript
// Get released imaging reports with filters
async getReleasedImagingReports(
  tenantId: string,
  filters: {
    startDate?: Date
    endDate?: Date
    search?: string
    page: number
    pageSize: number
  }
): Promise<{ reports: ImagingOrder[], total: number }>

// Resend imaging report
async resendImagingReport(
  tenantId: string,
  orderId: string,
  deliveryModes: string[]
): Promise<void>
```

### Phase 3: UI Components (Following Template)

#### 3.1 Main Reports Management Page

**File**: `apps/diagnostic-center/app/dashboard/reports/page.tsx`

**Structure**:

```tsx
- Page Container
  - Header (Title + Actions)
  - Filters Section
    - Date Range Picker
    - Report Type Selector (All, Lab, Imaging)
    - Search Input (Patient Name/MRN)
    - Clear Filters Button
  - Reports Table
    - Columns: Patient, MRN, DOB, Report #, Type, Tests/Scans, Released Date, Actions
    - Actions: View, Resend
  - Pagination Component
```

#### 3.2 Reports Table Component

**File**: `apps/diagnostic-center/components/reports/released-reports-table.tsx`

**Features**:

- SWR for data fetching with auto-refresh
- Dynamic URL building based on filters
- Pagination state management
- Loading/error states
- Empty state
- Row actions (View, Resend)

**Following Template**:

- ✅ Use @healthai/ui components
- ✅ TypeScript strict mode
- ✅ Proper error handling
- ✅ Loading states
- ✅ SWR for data fetching

#### 3.3 Resend Report Dialog

**File**: `apps/diagnostic-center/components/reports/resend-report-dialog.tsx`

**Features**:

- Multi-select delivery modes (WhatsApp, SMS, Email)
- Patient contact info display
- Confirmation before sending
- Success/error feedback
- Loading state during send

**UI Elements**:

```tsx
- Dialog
  - Header: "Resend Report"
  - Patient Info Display
    - Name, MRN, Phone, Email
  - Delivery Mode Selection
    - Checkbox: WhatsApp (if phone available)
    - Checkbox: SMS (if phone available)
    - Checkbox: Email (if email available)
  - Actions
    - Cancel Button
    - Send Button (disabled if no mode selected)
```

#### 3.4 Report View Dialog

**File**: Reuse existing dialogs

- Lab: `apps/diagnostic-center/components/results/report-review-dialog.tsx`
- Imaging: `apps/diagnostic-center/components/results/imaging-report-review-dialog.tsx`

**Modifications**:

- Add read-only mode (no verify/reject actions)
- Show "Released" badge
- Show delivery history

#### 3.5 Date Range Filter Component

**File**: `apps/diagnostic-center/components/reports/date-range-filter.tsx`

**Features**:

- Start date picker
- End date picker
- Quick filters (Today, Last 7 days, Last 30 days, This Month)
- Clear button

---

## 4. Navigation Integration

### Option 1: Add Tab to Results Page (Recommended)

**File**: `apps/diagnostic-center/app/dashboard/results/page.tsx`

**Changes**:

```tsx
<TabsList className="grid w-full max-w-2xl grid-cols-3">
  <TabsTrigger value="lab">Lab Results</TabsTrigger>
  <TabsTrigger value="imaging">Imaging Results</TabsTrigger>
  <TabsTrigger value="released">Released Reports</TabsTrigger>  // NEW
</TabsList>

<TabsContent value="released">
  <ReleasedReportsTable />
</TabsContent>
```

**Pros**:

- Keeps all results-related features together
- No new navigation item needed
- Logical grouping

### Option 2: Create Separate Page

**File**: `apps/diagnostic-center/app/dashboard/reports/page.tsx`

**Navigation**: Add new menu item "Reports" in sidebar

**Pros**:

- Dedicated space for reports management
- Can expand with more report features later
- Clearer separation of concerns

**Recommendation**: Start with Option 1 (tab), can move to Option 2 later if needed.

---

## 5. Implementation Plan

### Step 1: Backend APIs (2-3 hours)

1. Create `/api/reports/released/route.ts`
   - Implement query parameter handling
   - Fetch lab results with filters
   - Fetch imaging orders with filters
   - Merge and sort results
   - Return paginated response

2. Create `/api/reports/[id]/resend/route.ts`
   - Validate delivery modes
   - Determine report type
   - Call appropriate service method
   - Log resend action
   - Emit socket event

### Step 2: Service Layer (1-2 hours)

1. Update `ResultService`
   - Add `getReleasedResults()` method
   - Add `resendResult()` method
   - Integrate with communication services

2. Update `ImagingService`
   - Add `getReleasedImagingReports()` method
   - Add `resendImagingReport()` method
   - Integrate with communication services

### Step 3: UI Components (3-4 hours)

1. Create `ReleasedReportsTable` component
   - Implement filters
   - Implement table with SWR
   - Add pagination
   - Add action buttons

2. Create `ResendReportDialog` component
   - Implement delivery mode selection
   - Add validation
   - Handle API calls
   - Show success/error states

3. Create `DateRangeFilter` component
   - Implement date pickers
   - Add quick filters
   - Handle state management

4. Update Results page
   - Add "Released Reports" tab
   - Integrate new components

### Step 4: Testing (1-2 hours)

1. Test API endpoints
   - Verify filtering works
   - Test pagination
   - Test resend functionality

2. Test UI components
   - Verify data fetching
   - Test filters
   - Test resend dialog
   - Test error states

3. Integration testing
   - End-to-end flow
   - Socket events
   - Real-time updates

---

## 6. File Structure

```
apps/diagnostic-center/
├── app/
│   ├── api/
│   │   └── reports/
│   │       ├── released/
│   │       │   └── route.ts          # NEW: Get released reports
│   │       └── [id]/
│   │           └── resend/
│   │               └── route.ts      # NEW: Resend report
│   └── dashboard/
│       ├── results/
│       │   └── page.tsx              # MODIFY: Add released tab
│       └── reports/                  # OPTIONAL: Separate page
│           └── page.tsx
│
├── components/
│   └── reports/                      # NEW: Reports components
│       ├── released-reports-table.tsx
│       ├── resend-report-dialog.tsx
│       ├── date-range-filter.tsx
│       └── report-type-filter.tsx
│
packages/services/
└── src/
    └── diagnostic/
        ├── results/
        │   └── result-service.ts     # MODIFY: Add methods
        └── imaging/
            └── imaging-service.ts    # MODIFY: Add methods
```

---

## 7. Key Design Decisions

### 7.1 Unified vs Separate Tables

**Decision**: Unified table showing both lab and imaging reports

**Rationale**:

- Simpler UX - one place to find all reports
- Easier filtering and searching
- Type column distinguishes report types
- Can still filter by type if needed

### 7.2 Resend vs Re-release

**Decision**: "Resend" terminology and functionality

**Rationale**:

- Report is already released (status won't change)
- Just sending notification again
- Clearer user intent
- Logs as separate action in history

### 7.3 Tab vs Separate Page

**Decision**: Start with tab, migrate to page if needed

**Rationale**:

- Faster to implement
- Keeps related features together
- Can easily move later
- Less navigation complexity

### 7.4 Real-time Updates

**Decision**: Use SWR with 30s refresh interval

**Rationale**:

- Consistent with other tables
- Good balance of freshness and performance
- Can add socket events later if needed

---

## 8. Success Criteria

### Functional Requirements

- ✅ View all released reports (lab + imaging)
- ✅ Filter by date range
- ✅ Filter by report type
- ✅ Search by patient name/MRN
- ✅ View individual reports
- ✅ Resend reports via WhatsApp/SMS/Email
- ✅ Pagination (10 records default)

### Non-Functional Requirements

- ✅ Follows component template structure
- ✅ Uses @healthai/ui components
- ✅ TypeScript strict mode
- ✅ Proper error handling
- ✅ Loading states
- ✅ Responsive design
- ✅ Accessibility compliant

### Performance

- ✅ API response < 500ms
- ✅ Table renders < 100ms
- ✅ Smooth pagination
- ✅ Efficient filtering

---

## 9. Future Enhancements

### Phase 2 Features (Not in Scope)

1. **Bulk Resend**: Select multiple reports and resend
2. **Delivery Status**: Track if WhatsApp/SMS/Email was delivered
3. **Report Analytics**: View counts, delivery success rates
4. **Export**: Download reports list as CSV/Excel
5. **Advanced Filters**: By doctor, test type, critical values
6. **Report Templates**: Customize report format per test
7. **Scheduled Resend**: Auto-resend if not viewed within X days

---

## 10. Risks & Mitigation

### Risk 1: Performance with Large Datasets

**Impact**: Slow loading with thousands of reports

**Mitigation**:

- Implement proper pagination
- Add database indexes on releasedAt, status
- Consider caching for common queries
- Limit date range to 90 days by default

### Risk 2: Delivery Failures

**Impact**: Resend fails but user not notified

**Mitigation**:

- Proper error handling in API
- Show clear error messages
- Log all delivery attempts
- Add retry mechanism

### Risk 3: Duplicate Sends

**Impact**: Patient receives same report multiple times

**Mitigation**:

- Show confirmation dialog before resend
- Display last sent timestamp
- Add cooldown period (e.g., 5 minutes)
- Log all resend actions

---

## 11. Estimated Effort

| Task          | Estimated Time |
| ------------- | -------------- |
| Backend APIs  | 2-3 hours      |
| Service Layer | 1-2 hours      |
| UI Components | 3-4 hours      |
| Testing       | 1-2 hours      |
| Documentation | 1 hour         |
| **Total**     | **8-12 hours** |

---

## 12. Next Steps

1. **Review & Approval**: Get stakeholder approval on approach
2. **Create Spec**: Create formal spec with requirements/design/tasks
3. **Backend First**: Implement APIs and services
4. **UI Development**: Build components following template
5. **Integration**: Connect UI to APIs
6. **Testing**: Comprehensive testing
7. **Documentation**: Update user guides
8. **Deployment**: Deploy to staging → production

---

## Conclusion

This is a **UI-focused feature** that leverages existing APIs and services. The implementation follows the established component template and patterns used throughout the application. The main work involves:

1. Creating 2 new API endpoints (released reports list, resend)
2. Adding 2 service methods per service (4 total)
3. Building 3-4 new UI components
4. Integrating into existing Results page

The feature provides significant value by allowing staff to manage released reports and resend them as needed, improving patient communication and reducing support burden.

**Recommendation**: Proceed with implementation using the tab approach (Option 1) for faster delivery and easier integration.
