# User Roles & Phlebotomist Identification

## Overview

The Home Collection Management System uses the existing **User** model with **role-based filtering** to identify and manage phlebotomists. There is NO separate "Phlebotomist" model or table.

---

## User Model Structure

**Location:** `packages/database/prisma/diagnostic/schema.prisma`

```prisma
model User {
  id       String @id @default(cuid())
  tenantId String

  // Authentication
  email String @unique

  // Personal Information
  firstName String
  lastName  String
  phone     String
  avatar    String?

  // Role & Status
  role     String  // Key field for identifying phlebotomists
  isActive Boolean @default(true)

  // Professional Details
  staffType      String?
  specialty      String?
  qualification  String?
  registrationNo String?

  // Relations
  schedules     UserSchedule[]
  assignedSlots AppointmentSlot[]
  sessions      UserSession[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([tenantId])
  @@index([email])
  @@index([role])  // Indexed for efficient filtering
}
```

---

## Role Values

The `role` field is a **string** with the following possible values:

| Role             | Description             | Home Collection Access |
| ---------------- | ----------------------- | ---------------------- |
| `"admin"`        | System administrators   | Full access            |
| `"doctor"`       | Medical doctors         | View only              |
| `"radiologist"`  | Radiology specialists   | No access              |
| `"technician"`   | Lab technicians         | Lab reception only     |
| `"phlebotomist"` | Sample collection staff | **Mobile route view**  |
| `"receptionist"` | Front desk staff        | Booking & operations   |

---

## Phlebotomist Identification

### Query: Get All Active Phlebotomists

```typescript
const phlebotomists = await db.user.findMany({
  where: {
    tenantId,
    role: "phlebotomist",
    isActive: true,
  },
  select: {
    id: true,
    firstName: true,
    lastName: true,
    phone: true,
    email: true,
  },
  orderBy: {
    firstName: "asc",
  },
});
```

**Result:**

```json
[
  {
    "id": "clx123abc",
    "firstName": "Rajesh",
    "lastName": "Kumar",
    "phone": "+919876543210",
    "email": "rajesh.kumar@example.com"
  },
  {
    "id": "clx456def",
    "firstName": "Priya",
    "lastName": "Sharma",
    "phone": "+918765432109",
    "email": "priya.sharma@example.com"
  }
]
```

### Query: Check if User is Phlebotomist

```typescript
const user = await db.user.findUnique({
  where: { id: userId },
});

const isPhlebotomist = user?.role === "phlebotomist" && user?.isActive;
```

### Query: Get Phlebotomist by ID

```typescript
const phlebotomist = await db.user.findFirst({
  where: {
    id: phlebotomistId,
    tenantId,
    role: "phlebotomist",
    isActive: true,
  },
});

if (!phlebotomist) {
  throw new Error("Phlebotomist not found or inactive");
}
```

---

## Assignment Flow

### 1. Front Desk Assigns Phlebotomist

**UI Component:** Operations Dashboard

```typescript
// Get list of phlebotomists for dropdown
const phlebotomists = await fetch("/api/users/phlebotomists");

// Assign to appointments
await fetch("/api/home-collection/assign-phlebotomist", {
  method: "POST",
  body: JSON.stringify({
    appointmentIds: ["apt1", "apt2"],
    phlebotomistId: "clx123abc",
  }),
});
```

### 2. System Updates Records

**Service Layer:**

```typescript
static async assignPhlebotomist(
  tenantId: string,
  appointmentIds: string[],
  phlebotomistId: string
): Promise<void> {
  const { db } = await getDiagnosticTenantContext(tenantId)

  // Verify phlebotomist exists and is active
  const phlebotomist = await db.user.findFirst({
    where: {
      id: phlebotomistId,
      tenantId,
      role: 'phlebotomist',
      isActive: true
    }
  })

  if (!phlebotomist) {
    throw new Error('Invalid phlebotomist')
  }

  // Update appointments
  await db.appointment.updateMany({
    where: {
      id: { in: appointmentIds },
      tenantId
    },
    data: {
      // Update via homeCollectionSlot relation
    }
  })

  // Update lab orders
  await db.labOrder.updateMany({
    where: {
      appointmentId: { in: appointmentIds },
      tenantId
    },
    data: {
      phlebotomistId
    }
  })
}
```

### 3. Phlebotomist Views Assignments

**Mobile Interface:**

```typescript
// Get logged-in user's role
const user = await getSession();

if (user.role !== "phlebotomist") {
  return redirect("/dashboard");
}

// Get today's assignments
const appointments = await db.appointment.findMany({
  where: {
    tenantId: user.tenantId,
    appointmentDate: today,
    homeCollectionSlot: {
      phlebotomistId: user.id,
    },
  },
  include: {
    patient: true,
    homeCollectionSlot: true,
  },
});
```

---

## API Endpoints

### GET /api/users/phlebotomists

**Purpose:** Get list of active phlebotomists for assignment dropdown

**Query Parameters:** None

**Response:**

```json
{
  "phlebotomists": [
    {
      "id": "clx123abc",
      "firstName": "Rajesh",
      "lastName": "Kumar",
      "phone": "+919876543210",
      "email": "rajesh.kumar@example.com"
    }
  ]
}
```

**Implementation:**

```typescript
// app/api/users/phlebotomists/route.ts
export async function GET(request: Request) {
  const session = await getSession();

  const phlebotomists = await db.user.findMany({
    where: {
      tenantId: session.tenantId,
      role: "phlebotomist",
      isActive: true,
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      phone: true,
      email: true,
    },
    orderBy: {
      firstName: "asc",
    },
  });

  return Response.json({ phlebotomists });
}
```

---

## UI Components

### Phlebotomist Selector Dropdown

```typescript
import { useState, useEffect } from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@healthai/ui'

interface Phlebotomist {
  id: string
  firstName: string
  lastName: string
  phone: string
}

export function PhlebotomistSelector({
  value,
  onChange
}: {
  value: string
  onChange: (id: string) => void
}) {
  const [phlebotomists, setPhlebotomists] = useState<Phlebotomist[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/users/phlebotomists')
      .then(res => res.json())
      .then(data => {
        setPhlebotomists(data.phlebotomists)
        setLoading(false)
      })
  }, [])

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger>
        <SelectValue placeholder={loading ? "Loading..." : "Select Phlebotomist"} />
      </SelectTrigger>
      <SelectContent>
        {phlebotomists.map(p => (
          <SelectItem key={p.id} value={p.id}>
            {p.firstName} {p.lastName} ({p.phone})
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
```

---

## Access Control

### Route Protection

```typescript
// middleware.ts or route protection
export async function requirePhlebotomistRole(request: Request) {
  const session = await getSession(request)

  if (!session) {
    return redirect('/login')
  }

  if (session.user.role !== 'phlebotomist') {
    return redirect('/dashboard')
  }

  return session
}

// Usage in phlebotomist route page
export default async function PhlebotomistRoutePage() {
  const session = await requirePhlebotomistRole()

  // Render phlebotomist interface
  return <PhlebotomistRouteView userId={session.user.id} />
}
```

### Menu Visibility

```typescript
// Show phlebotomist menu only to users with role="phlebotomist"
function Sidebar({ user }: { user: User }) {
  return (
    <nav>
      <MenuItem href="/dashboard">Dashboard</MenuItem>
      <MenuItem href="/appointments">Appointments</MenuItem>

      {user.role === 'phlebotomist' && (
        <>
          <MenuItem href="/phlebotomist/route">My Route</MenuItem>
          <MenuItem href="/phlebotomist/submit-samples">Submit Samples</MenuItem>
        </>
      )}

      {(user.role === 'admin' || user.role === 'receptionist') && (
        <>
          <MenuItem href="/home-collection/operations">Home Collection Ops</MenuItem>
          <MenuItem href="/home-collection">Book Home Collection</MenuItem>
        </>
      )}
    </nav>
  )
}
```

---

## Creating Phlebotomist Users

### Admin Interface

When creating a new phlebotomist user, set the `role` field to `"phlebotomist"`:

```typescript
await db.user.create({
  data: {
    tenantId,
    email: "rajesh.kumar@example.com",
    firstName: "Rajesh",
    lastName: "Kumar",
    phone: "+919876543210",
    role: "phlebotomist", // Key field
    isActive: true,
    staffType: "phlebotomist",
    qualification: "Diploma in Medical Lab Technology",
    // ... other fields
  },
});
```

---

## Summary

✅ **No separate Phlebotomist model** - uses existing User model  
✅ **Role-based identification** - filter by `role = "phlebotomist"`  
✅ **Active status check** - filter by `isActive = true`  
✅ **Indexed for performance** - `@@index([role])` in schema  
✅ **Multi-tenant safe** - always filter by `tenantId`  
✅ **Reuses existing infrastructure** - zero technical debt

**Key Takeaway:** Phlebotomists are simply Users with `role="phlebotomist"`. All phlebotomist-related queries filter the User table by this role value.
