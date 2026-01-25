# Task 8: Unified Orders Table - Implementation Plan

## Overview

Merge Lab Orders and Lab Results tables into a single "Orders" tab that shows both Lab and Imaging orders with their result/report status.

## User Requirements (Confirmed)

1. **Tab Name:** "Orders" (not "Lab Orders" - includes both Lab and Imaging)
2. **Action Icons:**
   - 👁️ View Order → Order details page
   - 🧾 View Report/Result → Result/Report details page (if available)
   - 📥 Download PDF → Direct PDF download (if available)
   - 🖨️ Print Receipt → Print order receipt

## Current State

### Existing APIs

✅ `/api/results/[id]` - Get lab result details
✅ `/api/lab-orders/[id]` - Get lab order details  
✅ `/api/imaging-orders/[id]` - Get imaging order details
✅ `/api/patients/[id]` - Get patient with orders

### Schema Structure

**LabOrder:**

- Has `items` (LabOrderItem[]) with test names
- Has `results` (LabResult[]) - one-to-many relationship
- Status: pending, collected, processing, completed, cancelled
- Has `netAmount` for billing

**LabResult:**

- Belongs to one LabOrder
- Has `pdfUrl` for report download
- Status: draft, verified, released
- Has `reportNumber` and `reportDate`

**ImagingOrder:**

- Has `items` (ImagingOrderItem[]) with service names
- Has embedded report fields (findings, impression, reportPdfUrl)
- Status: scheduled, in_progress, completed, cancelled
- Has `amount` for billing

## Implementation Plan

### Step 1: Update Service Layer

**File:** `packages/services/src/diagnostic/patient-service.ts`

**Method:** `getPatientById()`

**Changes:**

```typescript
// Include order items and latest result for lab orders
labOrders: {
  take: 20,
  orderBy: { createdAt: "desc" },
  include: {
    items: {
      select: {
        name: true,
        itemType: true,
      },
    },
    results: {
      select: {
        id: true,
        reportNumber: true,
        status: true,
        pdfUrl: true,
        reportDate: true,
      },
      orderBy: { reportDate: 'desc' },
      take: 1, // Get latest result only
    },
  },
},

// Include order items for imaging orders
imagingOrders: {
  take: 20,
  orderBy: { createdAt: "desc" },
  include: {
    items: {
      select: {
        serviceName: true,
      },
    },
  },
},

// REMOVE labResults include (no longer needed separately)
```

### Step 2: Create Unified Orders Component

**File:** `apps/diagnostic-center/components/patients/unified-orders-table.tsx`

**Features:**

- Combines lab orders and imaging orders
- Shows order type (Lab/Imaging)
- Shows test/service names
- Shows order status
- Shows result/report status
- Shows amount
- Action buttons based on availability

**Table Columns:**
| Type | Order # | Date | Tests/Services | Order Status | Result Status | Amount | Actions |
|------|---------|------|----------------|--------------|---------------|--------|---------|
| Lab | LAB-001 | Jan 20 | CBC, Lipid (2) | Completed | Verified ✓ | ₹1,200 | 👁️ 🧾 📥 🖨️ |
| Lab | LAB-002 | Jan 19 | Thyroid (1) | Processing | - | ₹800 | 👁️ 🖨️ |
| Imaging | IMG-001 | Jan 18 | Chest X-Ray | Completed | Reported ✓ | ₹500 | 👁️ 🧾 📥 🖨️ |

**Action Button Logic:**

```typescript
// View Order (always available)
<Link href={`/dashboard/orders/${order.id}`}>
  <Eye className="h-4 w-4" />
</Link>

// View Result/Report (if available)
{order.type === 'lab' && order.latestResult && (
  <Link href={`/dashboard/results/${order.latestResult.id}`}>
    <FileText className="h-4 w-4" />
  </Link>
)}
{order.type === 'imaging' && order.reportedAt && (
  <Link href={`/dashboard/imaging-orders/${order.id}`}>
    <FileText className="h-4 w-4" />
  </Link>
)}

// Download PDF (if available)
{order.type === 'lab' && order.latestResult?.pdfUrl && (
  <a href={order.latestResult.pdfUrl} target="_blank">
    <Download className="h-4 w-4" />
  </a>
)}
{order.type === 'imaging' && order.reportPdfUrl && (
  <a href={order.reportPdfUrl} target="_blank">
    <Download className="h-4 w-4" />
  </a>
)}

// Print Receipt (always available)
<Button onClick={() => printReceipt(order.id)}>
  <Printer className="h-4 w-4" />
</Button>
```

### Step 3: Update Patient Details Page

**File:** `apps/diagnostic-center/app/dashboard/patients/[id]/page.tsx`

**Changes:**

```typescript
// BEFORE: 3 tabs
<TabsList>
  <TabsTrigger value="orders">Lab Orders</TabsTrigger>
  <TabsTrigger value="results">Results & Reports</TabsTrigger>
  <TabsTrigger value="appointments">Appointments</TabsTrigger>
</TabsList>

// AFTER: 2 tabs
<TabsList>
  <TabsTrigger value="orders">Orders</TabsTrigger>
  <TabsTrigger value="appointments">Appointments</TabsTrigger>
</TabsList>

// Replace content
<TabsContent value="orders" className="mt-6">
  <UnifiedOrdersTable
    labOrders={patient.labOrders || []}
    imagingOrders={patient.imagingOrders || []}
    patientId={patient.id}
  />
</TabsContent>
```

### Step 4: Component Implementation Details

**Type Definitions:**

```typescript
type UnifiedOrder = {
  id: string;
  type: "lab" | "imaging";
  orderNumber: string;
  date: Date;
  tests: string[]; // Test/service names
  orderStatus: string;
  resultStatus?: string;
  amount: number;
  latestResult?: {
    id: string;
    reportNumber: string;
    status: string;
    pdfUrl?: string;
    reportDate: Date;
  };
  reportPdfUrl?: string; // For imaging
  reportedAt?: Date; // For imaging
};
```

**Data Transformation:**

```typescript
const unifiedOrders = useMemo(() => {
  const labOrdersData = labOrders.map((order) => ({
    id: order.id,
    type: "lab" as const,
    orderNumber: order.orderNumber,
    date: order.createdAt,
    tests: order.items?.map((item) => item.name) || [],
    orderStatus: order.status,
    resultStatus: order.results?.[0]?.status,
    amount: order.netAmount,
    latestResult: order.results?.[0],
  }));

  const imagingOrdersData = imagingOrders.map((order) => ({
    id: order.id,
    type: "imaging" as const,
    orderNumber: order.orderNumber,
    date: order.createdAt,
    tests: order.items?.map((item) => item.serviceName) || [order.serviceName],
    orderStatus: order.status,
    resultStatus: order.reportedAt ? "reported" : undefined,
    amount: order.amount,
    reportPdfUrl: order.reportPdfUrl,
    reportedAt: order.reportedAt,
  }));

  // Combine and sort by date
  return [...labOrdersData, ...imagingOrdersData].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
}, [labOrders, imagingOrders]);
```

**Status Badge Logic:**

```typescript
const getOrderStatusBadge = (status: string) => {
  switch (status.toLowerCase()) {
    case 'completed':
      return <Badge variant="default">Completed</Badge>
    case 'processing':
    case 'in_progress':
      return <Badge variant="secondary">In Progress</Badge>
    case 'pending':
    case 'scheduled':
      return <Badge variant="outline">Pending</Badge>
    case 'cancelled':
      return <Badge variant="destructive">Cancelled</Badge>
    default:
      return <Badge variant="outline">{status}</Badge>
  }
}

const getResultStatusBadge = (status?: string) => {
  if (!status) return <span className="text-muted-foreground">-</span>

  switch (status.toLowerCase()) {
    case 'verified':
    case 'released':
    case 'reported':
      return <Badge variant="default">{status} ✓</Badge>
    case 'draft':
      return <Badge variant="secondary">Draft</Badge>
    default:
      return <Badge variant="outline">{status}</Badge>
  }
}
```

### Step 5: Print Receipt Functionality

**Implementation:**

```typescript
const printReceipt = async (orderId: string, orderType: "lab" | "imaging") => {
  // Open print-friendly page in new window
  const printUrl =
    orderType === "lab"
      ? `/dashboard/orders/${orderId}/receipt`
      : `/dashboard/imaging-orders/${orderId}/receipt`;

  window.open(printUrl, "_blank");
};
```

**Note:** Receipt pages may need to be created if they don't exist.

### Step 6: Filtering & Sorting

**Filter Options:**

- Order Type: All / Lab / Imaging
- Order Status: All / Pending / Processing / Completed / Cancelled
- Result Status: All / No Result / Draft / Verified / Released
- Date Range: Start Date - End Date

**Sort Options:**

- Date (newest first) - default
- Date (oldest first)
- Amount (high to low)
- Amount (low to high)

## Files to Modify

1. ✅ `packages/services/src/diagnostic/patient-service.ts` - Update getPatientById()
2. ✅ `apps/diagnostic-center/components/patients/unified-orders-table.tsx` - NEW FILE
3. ✅ `apps/diagnostic-center/app/dashboard/patients/[id]/page.tsx` - Update tabs
4. ❌ `apps/diagnostic-center/components/patients/lab-orders-table.tsx` - DELETE (no longer needed)
5. ❌ `apps/diagnostic-center/components/patients/lab-results-table.tsx` - DELETE (no longer needed)

## Files to Check (May Need Creation)

1. `/dashboard/orders/[id]/receipt` - Lab order receipt page
2. `/dashboard/imaging-orders/[id]/receipt` - Imaging order receipt page
3. `/dashboard/results/[id]` - Lab result details page (check if exists)

## Testing Checklist

- [ ] Lab orders display correctly with test names
- [ ] Imaging orders display correctly with service names
- [ ] Orders are sorted by date (newest first)
- [ ] Order status badges show correct colors
- [ ] Result status shows correctly for lab orders with results
- [ ] Result status shows correctly for imaging orders with reports
- [ ] View Order button links to correct page
- [ ] View Result button only shows when result exists
- [ ] Download PDF button only shows when PDF exists
- [ ] Print Receipt button works for both order types
- [ ] Date filters work correctly
- [ ] Order type filter works
- [ ] Status filters work
- [ ] Pagination works
- [ ] Empty state shows when no orders
- [ ] Amount displays correctly with currency

## Next Steps

1. Should I proceed with implementing this plan?
2. Do the receipt pages exist? If not, should I create them?
3. Does the result details page (`/dashboard/results/[id]`) exist?
4. Any other action buttons you want to add?
