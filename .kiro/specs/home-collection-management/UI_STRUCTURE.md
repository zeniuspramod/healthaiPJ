# Home Collection UI Structure

## Overview

The Home Collection system has **two separate user interfaces** serving different purposes:

```
Home Collection System
│
├── 1. BOOKING INTERFACE (✅ Already Exists)
│   └── For creating new home collection appointments
│
└── 2. OPERATIONS INTERFACE (🚧 To Be Built)
    └── For managing and tracking scheduled appointments
```

---

## 1. Booking Interface ✅ (Already Exists)

**Location:** `/dashboard/home-collection`  
**File:** `apps/diagnostic-center/app/dashboard/home-collection/page.tsx`

**Purpose:** Front desk staff use this to **book** home collection appointments for patients

**User Flow:**

```
Step 1: Check Availability
  ├── Enter pincode
  ├── Select date
  └── Check if service available

Step 2: Address & Slot Selection
  ├── Enter full address
  ├── Add landmark (optional)
  └── Select time slot

Step 3: Patient Details & Confirmation
  ├── Enter patient phone
  ├── Review booking summary
  └── Confirm booking
```

**Features:**

- ✅ Pincode availability check
- ✅ Date selection
- ✅ Time slot selection with availability
- ✅ Address entry (full address + landmark)
- ✅ Patient phone collection
- ✅ Booking confirmation
- ✅ 3-step wizard interface

**When to Use:**

- Creating a new home collection appointment
- Patient calls to book home collection
- Walk-in patient wants home collection

---

## 2. Operations Interface 🚧 (To Be Built)

**Location:** `/dashboard/home-collection/operations`  
**File:** `apps/diagnostic-center/app/dashboard/home-collection/operations/page.tsx` (NEW)

**Purpose:** Front desk staff and managers use this to **manage** all scheduled home collection appointments

**Layout:**

```
┌─────────────────────────────────────────────────────────────┐
│  Home Collection Operations Dashboard                       │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  [Filters Section]                                          │
│  Date Range: [____] to [____]                              │
│  Area: [All Areas ▼]  Status: [All ▼]  Phlebotomist: [All ▼]│
│  Search: [Search by patient name/phone...]                 │
│                                                              │
│  [Action Buttons]                                           │
│  [+ New Booking]  [Assign Phlebotomist]  [Create Route]   │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│  Appointments List                                          │
│  ┌───────────────────────────────────────────────────────┐ │
│  │ □ Patient Name | Address | Time | Tests | Status     │ │
│  │ □ John Doe     | Sector 62| 9-11 | CBC   | Scheduled │ │
│  │ □ Jane Smith   | Sector 15| 9-11 | LFT   | Assigned  │ │
│  │ □ Bob Johnson  | Sector 62| 11-1 | KFT   | Collected │ │
│  └───────────────────────────────────────────────────────┘ │
│                                                              │
│  [Pagination]  Showing 1-10 of 45 appointments             │
└─────────────────────────────────────────────────────────────┘
```

**Features (To Be Built):**

- 🚧 View all scheduled appointments
- 🚧 Filter by date range, area, status, phlebotomist
- 🚧 Search by patient name/phone
- 🚧 Bulk selection for batch operations
- 🚧 Assign phlebotomist to appointments
- 🚧 Create routes from selected appointments
- 🚧 Real-time status updates
- 🚧 Link to booking page for new appointments

**When to Use:**

- Viewing today's home collection schedule
- Assigning phlebotomists to appointments
- Creating routes for efficient collection
- Tracking collection status
- Managing home collection operations

---

## Navigation Structure

```
Dashboard
│
├── Home Collection
│   ├── Book Appointment (✅ Existing)
│   │   └── /dashboard/home-collection
│   │
│   └── Operations (🚧 To Build)
│       └── /dashboard/home-collection/operations
│
└── Settings
    └── Capacity Management
        ├── Serviceable Areas (✅ Existing)
        └── Home Collection Slots (✅ Existing)
```

---

## Recommended Navigation Implementation

### Option 1: Tabs (Recommended)

When user navigates to `/dashboard/home-collection`, show tabs:

```
┌─────────────────────────────────────────────────────────┐
│  Home Collection                                         │
├─────────────────────────────────────────────────────────┤
│  [Book Appointment] [Operations] [Metrics]              │
│  ─────────────────                                       │
│                                                          │
│  (Content based on selected tab)                        │
└─────────────────────────────────────────────────────────┘
```

### Option 2: Separate Menu Items

```
Sidebar Menu:
├── Dashboard
├── Appointments
├── Home Collection
│   ├── Book Appointment
│   ├── Operations
│   └── Metrics
├── Patients
└── Settings
```

### Option 3: Dashboard Widget + Full Page

```
Main Dashboard:
├── Today's Appointments Widget
├── Lab Queue Widget
├── Home Collections Widget (NEW)
│   └── Shows today's home collections summary
│       └── "View All" button → /dashboard/home-collection/operations
└── Revenue Widget
```

---

## Summary

| Aspect          | Booking Interface            | Operations Interface                    |
| --------------- | ---------------------------- | --------------------------------------- |
| **Status**      | ✅ Already Exists            | 🚧 To Be Built                          |
| **Location**    | `/dashboard/home-collection` | `/dashboard/home-collection/operations` |
| **Purpose**     | Create new bookings          | Manage scheduled appointments           |
| **Users**       | Front desk staff             | Front desk + Managers                   |
| **Key Actions** | Book appointment             | Assign, route, track                    |
| **View**        | Single appointment           | All appointments                        |
| **Workflow**    | 3-step wizard                | List/table with filters                 |

---

## Implementation Priority

1. **Phase 1:** Build Operations Dashboard (Task 9.1)
   - Create `/dashboard/home-collection/operations/page.tsx`
   - Implement appointment list with filters
   - Add bulk actions (assign, route)

2. **Phase 2:** Add Navigation
   - Add tab navigation or menu items
   - Link booking page to operations page

3. **Phase 3:** Optional Dashboard Widget
   - Add "Today's Home Collections" widget to main dashboard
   - Show count and quick actions
   - Link to operations page

---

## Questions?

**Q: Should we replace the existing booking page?**  
A: No! Keep it. It serves a different purpose (booking vs. managing).

**Q: Should we add a widget to the main dashboard?**  
A: Optional. Start with the operations page first, then add a widget if needed.

**Q: How do users navigate between booking and operations?**  
A: Use tabs or separate menu items. Tabs are recommended for better UX.

**Q: Can we combine both into one page?**  
A: Not recommended. They serve different workflows and would be too complex together.
