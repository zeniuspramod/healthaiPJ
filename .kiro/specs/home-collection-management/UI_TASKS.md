# UI Implementation Tasks - Home Collection Management

## Overview

This document contains all UI component implementation tasks. These can be worked on independently from API development, with API endpoints being integrated as they become available.

**Dependencies:**

- ✅ Shared UI components from `@healthai/ui`
- ✅ Existing component patterns in `apps/diagnostic-center/components`
- 🔄 API endpoints (can mock initially, integrate when ready)

**Shared Packages:**

- `@healthai/ui` - Button, Card, Input, Badge, Dialog, etc.
- `@healthai/services` - For direct service calls if needed

## UI Component Tasks

### Task 9.1: Front Desk Operations Dashboard

**Location:** `apps/diagnostic-center/app/dashboard/home-collection/operations/page.tsx`

**Purpose:** Main dashboard for front desk staff to view and manage home collection appointments

**Features:**

- Date range picker component
- Area code filter dropdown (fetch from `/api/serviceable-areas`)
- Status filter dropdown
- Phlebotomist filter dropdown (fetch active phlebotomists from User table)
- Patient search input
- Appointments table/card layout
- Bulk selection checkboxes
- "Assign Phlebotomist" button
- "Create Route" button
- Link to booking page
- Real-time status updates (polling every 30s)

**API Dependencies:**

- GET `/api/home-collection/appointments` ✅ Available
- GET `/api/serviceable-areas` ✅ Available
- GET `/api/users?role=phlebotomist` (or similar)

**Component Structure:**

```
operations/
├── page.tsx (main page)
└── components/
    ├── filters-bar.tsx
    ├── appointments-table.tsx
    └── bulk-actions-bar.tsx
```

_Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 11.1_

---

### Task 9.2: Route Management Modal

**Location:** `apps/diagnostic-center/components/home-collection/route-management-modal.tsx`

**Purpose:** Modal for creating routes from selected appointments

**Features:**

- Display selected appointments list
- Phlebotomist selector dropdown
- Geographic grouping display (group by area code)
- Estimated route time calculation
- Navigation URLs generation (Google Maps)
- Route optimization suggestions (optional)
- "Create Route" confirmation button

**API Dependencies:**

- POST `/api/home-collection/routes` 🔄 To be implemented

**Mock Strategy:**

```typescript
// Use mock until API ready
const mockCreateRoute = async (data) => {
  return {
    routeId: "ROUTE-MOCK-123",
    appointments: data.appointmentIds.map((id, idx) => ({
      id,
      sequenceNumber: idx + 1,
      estimatedArrival: new Date().toISOString(),
    })),
  };
};
```

_Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

---

### Task 10.1: Phlebotomist Route View (Mobile-First)

**Location:** `apps/diagnostic-center/app/dashboard/phlebotomist/route/page.tsx`

**Purpose:** Mobile-optimized interface for phlebotomists to view and manage their daily routes

**Features:**

- Mobile-responsive layout (320px minimum width)
- Today's assigned appointments display
- Route status indicator (pending, in_progress, completed)
- Appointments in sequence order
- Patient details (name, address, phone, time window, tests)
- Large touch-friendly status update buttons (min 44x44px)
- Barcode entry field with camera scan support
- Navigation links (Google Maps/Apple Maps)
- Offline support with sync queue (LocalStorage)

**API Dependencies:**

- GET `/api/home-collection/appointments?phlebotomistId={userId}&date={today}` ✅ Available
- PATCH `/api/home-collection/status` 🔄 To be implemented

**Mobile Considerations:**

- Use CSS media queries for responsive design
- Large touch targets (44x44px minimum)
- Readable fonts (16px minimum)
- Works on 3G/4G networks
- Offline queue using LocalStorage

**Component Structure:**

```
phlebotomist/
├── route/
│   ├── page.tsx
│   └── components/
│       ├── route-header.tsx
│       ├── appointment-card.tsx
│       └── status-update-dialog.tsx
└── submit-samples/
    └── page.tsx
```

_Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 13.1, 13.2, 13.3, 13.4, 13.5, 13.6_

---

### Task 10.2: Status Update Functionality

**Location:** Within phlebotomist route view components

**Purpose:** Allow phlebotomists to update collection status in real-time

**Features:**

- "Start Route" button (updates route status to "in_progress")
- "En Route" button per appointment
- "Collected" button with barcode input requirement
- "Cancel" button with reason input
- Confirmation dialogs for status changes
- Success/error toasts
- Offline queue with sync when online

**Offline Strategy:**

```typescript
// Queue updates when offline
const queueStatusUpdate = (update) => {
  const queue = JSON.parse(localStorage.getItem("statusQueue") || "[]");
  queue.push({ ...update, timestamp: Date.now() });
  localStorage.setItem("statusQueue", JSON.stringify(queue));
};

// Sync when online
const syncQueue = async () => {
  const queue = JSON.parse(localStorage.getItem("statusQueue") || "[]");
  for (const update of queue) {
    await fetch("/api/home-collection/status", {
      method: "PATCH",
      body: JSON.stringify(update),
    });
  }
  localStorage.setItem("statusQueue", "[]");
};
```

_Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

---

### Task 11.1: Sample Submission View

**Location:** `apps/diagnostic-center/app/dashboard/phlebotomist/submit-samples/page.tsx`

**Purpose:** Interface for phlebotomists to submit collected samples to the lab

**Features:**

- List of collected samples (status="collected", not yet submitted)
- Patient name, tests, barcode display
- Bulk selection checkboxes
- "Submit Samples" button
- Submission receipt generation
- Confirmation with sample count

**API Dependencies:**

- GET `/api/home-collection/appointments?status=collected` ✅ Available
- POST `/api/home-collection/samples/submit` 🔄 To be implemented

**Component Structure:**

```
submit-samples/
├── page.tsx
└── components/
    ├── sample-list.tsx
    ├── sample-card.tsx
    └── submission-receipt.tsx
```

_Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

---

### Task 12.1: Lab Sample Reception View

**Location:** `apps/diagnostic-center/app/dashboard/lab/sample-reception/page.tsx`

**Purpose:** Interface for lab staff to receive and verify home collection samples

**Features:**

- Pending samples list (submitted but not received)
- Barcode scanner input (camera and manual entry)
- Barcode validation on scan
- Sample details display (patient, tests, order number)
- "Receive Sample" confirmation button
- "Reject Sample" button with reason input
- Reception confirmation with timestamp
- Duplicate prevention

**API Dependencies:**

- GET `/api/home-collection/appointments?status=collected` ✅ Available (for pending samples)
- POST `/api/home-collection/samples/receive` 🔄 To be implemented

**Barcode Scanning:**

```typescript
// Use browser's camera API or a library like html5-qrcode
import { Html5Qrcode } from "html5-qrcode";

const scanner = new Html5Qrcode("reader");
scanner.start(
  { facingMode: "environment" },
  { fps: 10, qrbox: 250 },
  (decodedText) => {
    // Handle scanned barcode
    handleBarcodeScanned(decodedText);
  },
);
```

**Component Structure:**

```
lab/
└── sample-reception/
    ├── page.tsx
    └── components/
        ├── barcode-scanner.tsx
        ├── pending-samples-list.tsx
        ├── sample-details.tsx
        └── reception-confirmation.tsx
```

_Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 14.2, 14.3, 14.4, 14.5, 14.6_

---

### Task 14.1: Metrics Dashboard

**Location:** `apps/diagnostic-center/app/dashboard/home-collection/metrics/page.tsx`

**Purpose:** Dashboard for managers to view collection efficiency metrics

**Features:**

- Date range selector
- Area filter dropdown
- Phlebotomist filter dropdown
- KPI cards (total, completed, cancelled, avg per route)
- Status breakdown chart (pie or bar chart)
- Phlebotomist performance table
- Area-wise collection breakdown
- Export to CSV button (optional)

**API Dependencies:**

- GET `/api/home-collection/metrics` 🔄 To be implemented

**Charting Library:**
Use Recharts (already in project):

```typescript
import { PieChart, Pie, BarChart, Bar, XAxis, YAxis } from "recharts";
```

**Component Structure:**

```
metrics/
├── page.tsx
└── components/
    ├── metrics-filters.tsx
    ├── kpi-cards.tsx
    ├── status-chart.tsx
    ├── phlebotomist-table.tsx
    └── area-breakdown.tsx
```

_Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7_

---

## Shared Component Patterns

### Using Existing UI Components

```typescript
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Badge,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
```

### Date Picker Pattern

```typescript
import { format } from "date-fns";
import { Calendar } from "@healthai/ui";

const [date, setDate] = useState<Date>();
```

### Toast Notifications

```typescript
import { toast } from "sonner";

toast.success("Operation successful");
toast.error("Operation failed");
```

### Loading States

```typescript
import { Loader2 } from "lucide-react"

{loading && <Loader2 className="animate-spin" />}
```

---

## Mock API Strategy

Until API endpoints are ready, use mock data:

```typescript
// lib/mock-api.ts
export const mockAPI = {
  async createRoute(data: any) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    return {
      routeId: `ROUTE-${Date.now()}`,
      appointments: data.appointmentIds.map((id: string, idx: number) => ({
        id,
        sequenceNumber: idx + 1,
        estimatedArrival: new Date().toISOString(),
      })),
    };
  },

  async updateStatus(data: any) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    return { success: true, appointment: { ...data } };
  },

  async submitSamples(data: any) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    return {
      submissionId: `SUB-${Date.now()}`,
      count: data.labOrderIds.length,
      samples: [],
    };
  },
};
```

---

## Testing Strategy

### Component Tests

Use Vitest + React Testing Library:

```typescript
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect } from 'vitest'

describe('AppointmentsTable', () => {
  it('renders appointments correctly', () => {
    render(<AppointmentsTable appointments={mockAppointments} />)
    expect(screen.getByText('Patient Name')).toBeInTheDocument()
  })

  it('handles bulk selection', () => {
    render(<AppointmentsTable appointments={mockAppointments} />)
    const checkbox = screen.getByRole('checkbox')
    fireEvent.click(checkbox)
    expect(checkbox).toBeChecked()
  })
})
```

---

## Mobile Testing Checklist

- [ ] Test on iOS Safari (iPhone 12+)
- [ ] Test on Android Chrome (Samsung/Pixel)
- [ ] Test on 320px width (iPhone SE)
- [ ] Test touch targets (minimum 44x44px)
- [ ] Test offline mode
- [ ] Test camera barcode scanning
- [ ] Test navigation links
- [ ] Test on 3G network speed

---

## Completion Checklist

- [ ] Task 9.1: Front Desk Operations Dashboard
- [ ] Task 9.2: Route Management Modal
- [ ] Task 10.1: Phlebotomist Route View
- [ ] Task 10.2: Status Update Functionality
- [ ] Task 11.1: Sample Submission View
- [ ] Task 12.1: Lab Sample Reception View
- [ ] Task 14.1: Metrics Dashboard
- [ ] Component tests written
- [ ] Mobile testing complete
- [ ] Integration with real APIs
- [ ] Accessibility testing (WCAG 2.1 AA)

---

## Notes

- Start with mock APIs, integrate real endpoints as they become available
- Follow existing component patterns from the codebase
- Use shared UI components from `@healthai/ui`
- Prioritize mobile-first design for phlebotomist interface
- Test offline functionality thoroughly
- Ensure accessibility compliance (keyboard navigation, screen readers)
