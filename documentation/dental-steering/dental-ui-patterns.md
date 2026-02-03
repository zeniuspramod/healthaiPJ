# Dental UI/UX Patterns

**Purpose:** Define UI/UX patterns specific to dental practice management

**Last Updated:** 2026-02-01

---

## Overview

This document defines UI/UX patterns optimized for dental practice workflows. These patterns are designed to reduce cognitive load, minimize clicks, and match the fast-paced environment of a dental office.

---

## Authentication & Session Management

### Centralized Authentication via HealthAI

The dental portal uses centralized authentication through the HealthAI auth gateway (formerly auth-gateway). This provides:

- Single sign-on across all portals
- Unified session management
- Role-based access control
- Tenant isolation

### Implementation Pattern

```typescript
// apps/dental/proxy.ts
import { createAuthGatewayProxy } from "@healthai/proxy";

export default createAuthGatewayProxy({
  publicRoutes: ["/auth/callback", "/api/auth/callback", "/login"],
  includeTenantContext: true, // Required for multi-tenancy
  requiredRole: undefined, // Allow all authenticated users
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
```

### Getting Current User

```typescript
// apps/dental/lib/auth.ts
import { headers } from "next/headers";

/**
 * Get current user from middleware headers
 * Headers are set by @healthai/proxy after auth gateway validation
 */
export async function getCurrentUser() {
  const headersList = await headers();

  const userId = headersList.get("x-user-id");
  const userEmail = headersList.get("x-user-email");
  const userRole = headersList.get("x-user-role");
  const firstName = headersList.get("x-user-first-name");
  const lastName = headersList.get("x-user-last-name");
  const tenantId = headersList.get("x-tenant-id");
  const tenantName = headersList.get("x-tenant-name");

  if (!userId || !userEmail) {
    return null;
  }

  return {
    id: userId,
    email: userEmail,
    role: userRole || "staff",
    firstName: firstName || "",
    lastName: lastName || "",
    name: `${firstName} ${lastName}`.trim() || userEmail,
    tenantId: tenantId || "",
    tenantName: tenantName || "",
  };
}
```

### Authentication Flow

```
1. User visits dental portal
   ↓
2. Proxy checks auth_token cookie
   ↓
3. If missing → Redirect to healthai.com/login
   ↓
4. If present → Validate with auth gateway
   ↓
5. Auth gateway validates session
   ↓
6. Proxy sets user headers (x-user-id, x-tenant-id, etc.)
   ↓
7. Request proceeds to app with user context
```

### API Route Authentication

```typescript
// apps/dental/app/api/v1/patients/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { DentalPatientService } from "@healthai/services/dental/patient";

export async function GET(req: NextRequest) {
  // Get user from headers (set by proxy)
  const user = await getCurrentUser();

  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // User is authenticated and has tenant context
  const patients = await DentalPatientService.findMany(user.tenantId);
  return NextResponse.json(patients);
}
```

---

## Color Palette (Dental-Optimized)

### Primary Colors

```css
/* Soft Blue - Calming, trustworthy */
--primary: oklch(0.55 0.15 240); /* #4A90E2 */
--primary-foreground: oklch(1 0 0); /* White text */

/* Teal - Hygiene, cleanliness */
--accent: oklch(0.88 0.1 170); /* #4ECDC4 */
--accent-foreground: oklch(0.35 0.08 260);

/* Mint Green - Freshness, success */
--dental-success: oklch(0.85 0.12 150); /* #7ED321 */
```

### Semantic Colors

```css
/* Status colors */
--success: oklch(0.85 0.12 150); /* Mint green */
--warning: oklch(0.75 0.15 85); /* Soft yellow */
--error: oklch(0.65 0.2 25); /* Soft red */
--info: oklch(0.7 0.12 240); /* Soft blue */

/* Background colors */
--background: oklch(0.97 0 0); /* Near white */
--card: oklch(1 0 0); /* Pure white */
--muted: oklch(0.96 0.01 260); /* Light gray */
```

### Usage Guidelines

```typescript
// ✅ CORRECT: Use semantic colors
<Badge variant="success">Completed</Badge>
<Badge variant="warning">Pending</Badge>
<Badge variant="error">Cancelled</Badge>

// ✅ CORRECT: Use dental-specific colors
<Button className="bg-dental-success">Clean Teeth</Button>
<Card className="border-accent">Hygiene Reminder</Card>

// ❌ INCORRECT: Hardcoded colors
<div style={{ backgroundColor: '#4A90E2' }}>...</div>
```

---

## Layout Patterns

### Dashboard Layout

```typescript
// apps/dental/app/dashboard/layout.tsx
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen">
      {/* Sidebar - Fixed left */}
      <aside className="w-64 bg-card border-r">
        <DentalSidebar />
      </aside>

      {/* Main content - Scrollable */}
      <main className="flex-1 overflow-y-auto">
        {/* Header - Sticky top */}
        <header className="sticky top-0 z-10 bg-background border-b">
          <DentalHeader />
        </header>

        {/* Page content */}
        <div className="p-6">
          {children}
        </div>
      </main>
    </div>
  )
}
```

### Responsive Breakpoints

```typescript
// Tailwind breakpoints (mobile-first)
sm: '640px',   // Small tablets
md: '768px',   // Tablets
lg: '1024px',  // Laptops
xl: '1280px',  // Desktops
2xl: '1536px'  // Large desktops

// Usage
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  {/* Responsive grid */}
</div>
```

---

## Patient List Pattern

### List View

```typescript
'use client'

import { useState, useEffect } from 'react'
import { Card, Table, Input, Button, Badge, Pagination } from '@healthai/ui'
import { Search, Plus } from 'lucide-react'

export function PatientList() {
  const [search, setSearch] = useState('')
  const [patients, setPatients] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10) // Default: 10 records
  const [total, setTotal] = useState(0)
  const [isLoading, setIsLoading] = useState(false)

  // Calculate total pages
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  // Load patients when page, pageSize, or search changes
  useEffect(() => {
    loadPatients()
  }, [currentPage, pageSize, search])

  const loadPatients = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: pageSize.toString(),
        ...(search && { search })
      })

      const response = await fetch(`/api/v1/patients?${params}`)
      const data = await response.json()

      setPatients(data.data)
      setTotal(data.pagination.total)
    } catch (error) {
      console.error('Failed to load patients:', error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card>
      {/* Header with search and actions */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search patients..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setCurrentPage(1) // Reset to first page on search
            }}
            className="border-0 focus-visible:ring-0"
          />
        </div>

        <Button>
          <Plus className="h-4 w-4 mr-2" />
          New Patient
        </Button>
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Phone</TableHead>
            <TableHead>Last Visit</TableHead>
            <TableHead>Next Appointment</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {patients.map((patient) => (
            <TableRow key={patient.id} className="cursor-pointer hover:bg-muted/50">
              <TableCell className="font-medium">
                {patient.firstName} {patient.lastName}
              </TableCell>
              <TableCell>{patient.phone}</TableCell>
              <TableCell>{formatDate(patient.lastVisit)}</TableCell>
              <TableCell>{formatDate(patient.nextAppointment)}</TableCell>
              <TableCell>
                <Badge variant={patient.status === 'active' ? 'success' : 'default'}>
                  {patient.status}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* Pagination - Always shown using shared component */}
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={pageSize}
        pageSizeOptions={[10, 20, 50, 100]}
        total={total}
        itemName="patients"
        onPageChange={setCurrentPage}
        onPageSizeChange={(newSize) => {
          setPageSize(newSize)
          setCurrentPage(1) // Reset to first page when changing page size
        }}
        isLoading={isLoading}
      />
    </Card>
  )
}
```

---

## Appointment Calendar Pattern

### Calendar View

```typescript
'use client'

import { useState } from 'react'
import { Card, Button, Select } from '@healthai/ui'
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react'

export function AppointmentCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [view, setView] = useState<'day' | 'week' | 'month'>('day')

  return (
    <Card>
      {/* Calendar header */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => navigatePrevious()}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigateNext()}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>
            Today
          </Button>
        </div>

        <h2 className="text-lg font-semibold">
          {formatCalendarTitle(currentDate, view)}
        </h2>

        <Select value={view} onValueChange={(v) => setView(v as any)}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="day">Day</SelectItem>
            <SelectItem value="week">Week</SelectItem>
            <SelectItem value="month">Month</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Calendar grid */}
      <div className="p-4">
        {view === 'day' && <DayView date={currentDate} />}
        {view === 'week' && <WeekView date={currentDate} />}
        {view === 'month' && <MonthView date={currentDate} />}
      </div>
    </Card>
  )
}
```

### Time Slot Grid

```typescript
// Day view with time slots
function DayView({ date }: { date: Date }) {
  const timeSlots = generateTimeSlots(8, 18, 30) // 8am-6pm, 30min intervals

  return (
    <div className="grid grid-cols-[80px_1fr] gap-0">
      {/* Time labels */}
      <div className="border-r">
        {timeSlots.map((time) => (
          <div key={time} className="h-16 border-b px-2 py-1 text-sm text-muted-foreground">
            {time}
          </div>
        ))}
      </div>

      {/* Appointment slots */}
      <div className="relative">
        {timeSlots.map((time, index) => (
          <div key={time} className="h-16 border-b hover:bg-muted/30 cursor-pointer" />
        ))}

        {/* Appointments overlay */}
        {appointments.map((apt) => (
          <AppointmentBlock
            key={apt.id}
            appointment={apt}
            style={{
              top: calculatePosition(apt.startTime),
              height: calculateHeight(apt.duration)
            }}
          />
        ))}
      </div>
    </div>
  )
}
```

---

## Tooth Chart Pattern

### Interactive Tooth Chart

```typescript
'use client'

import { useState } from 'react'
import { Card } from '@healthai/ui'

export function ToothChart({ patientId }: { patientId: string }) {
  const [selectedTooth, setSelectedTooth] = useState<number | null>(null)
  const [toothData, setToothData] = useState<Record<number, ToothInfo>>({})

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">Tooth Chart</h3>

      {/* Upper teeth (1-16) */}
      <div className="flex justify-center gap-1 mb-8">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map((num) => (
          <ToothButton
            key={num}
            number={num}
            data={toothData[num]}
            selected={selectedTooth === num}
            onClick={() => setSelectedTooth(num)}
          />
        ))}
      </div>

      {/* Lower teeth (32-17) */}
      <div className="flex justify-center gap-1">
        {[32, 31, 30, 29, 28, 27, 26, 25, 24, 23, 22, 21, 20, 19, 18, 17].map((num) => (
          <ToothButton
            key={num}
            number={num}
            data={toothData[num]}
            selected={selectedTooth === num}
            onClick={() => setSelectedTooth(num)}
          />
        ))}
      </div>

      {/* Tooth details panel */}
      {selectedTooth && (
        <div className="mt-6 p-4 bg-muted rounded-lg">
          <ToothDetails toothNumber={selectedTooth} data={toothData[selectedTooth]} />
        </div>
      )}
    </Card>
  )
}

function ToothButton({ number, data, selected, onClick }: ToothButtonProps) {
  const hasCondition = data?.condition !== 'healthy'

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-8 h-12 rounded border-2 transition-all',
        selected && 'border-primary bg-primary/10',
        !selected && 'border-muted hover:border-primary/50',
        hasCondition && 'bg-error/10 border-error'
      )}
    >
      <div className="text-xs font-medium">{number}</div>
      {hasCondition && (
        <div className="text-[10px] text-error">!</div>
      )}
    </button>
  )
}
```

---

## Treatment Plan Pattern

### Treatment Plan Card

```typescript
'use client'

import { Card, Badge, Button } from '@healthai/ui'
import { CheckCircle, Clock, AlertCircle } from 'lucide-react'

export function TreatmentPlanCard({ plan }: { plan: ITreatmentPlan }) {
  return (
    <Card>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <div>
          <h3 className="font-semibold">{plan.title}</h3>
          <p className="text-sm text-muted-foreground">
            Created {formatDate(plan.createdAt)}
          </p>
        </div>
        <Badge variant={getStatusVariant(plan.status)}>
          {plan.status}
        </Badge>
      </div>

      {/* Procedures list */}
      <div className="p-4 space-y-3">
        {plan.procedures.map((procedure) => (
          <div key={procedure.id} className="flex items-start gap-3">
            {/* Status icon */}
            <div className="mt-1">
              {procedure.status === 'completed' && (
                <CheckCircle className="h-5 w-5 text-success" />
              )}
              {procedure.status === 'scheduled' && (
                <Clock className="h-5 w-5 text-warning" />
              )}
              {procedure.status === 'pending' && (
                <AlertCircle className="h-5 w-5 text-muted-foreground" />
              )}
            </div>

            {/* Procedure details */}
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="font-medium">{procedure.name}</span>
                <span className="text-sm font-medium">${procedure.fee}</span>
              </div>
              <div className="text-sm text-muted-foreground">
                {procedure.code} • Tooth #{procedure.toothNumber}
              </div>
              {procedure.notes && (
                <p className="text-sm text-muted-foreground mt-1">
                  {procedure.notes}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Footer with totals */}
      <div className="p-4 border-t bg-muted/30">
        <div className="flex justify-between text-sm mb-2">
          <span>Total Fee:</span>
          <span className="font-medium">${plan.totalFee}</span>
        </div>
        <div className="flex justify-between text-sm mb-2">
          <span>Insurance Coverage:</span>
          <span className="font-medium text-success">
            -${plan.estimatedInsuranceCoverage}
          </span>
        </div>
        <div className="flex justify-between font-semibold">
          <span>Patient Responsibility:</span>
          <span>${plan.patientResponsibility}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2 p-4 border-t">
        <Button variant="outline" className="flex-1">
          Edit Plan
        </Button>
        <Button className="flex-1">
          Schedule Appointments
        </Button>
      </div>
    </Card>
  )
}
```

---

## Form Patterns

### Patient Registration Form

```typescript
'use client'

import { useState } from 'react'
import { Card, Input, Label, Select, Button } from '@healthai/ui'
import { Loader2 } from 'lucide-react'

export function PatientRegistrationForm({ onSuccess }: { onSuccess?: (id: string) => void }) {
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    phone: '',
    email: '',
    gender: ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const response = await fetch('/api/v1/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      if (!response.ok) throw new Error('Failed to create patient')

      const { id } = await response.json()
      onSuccess?.(id)
    } catch (error) {
      console.error('Error creating patient:', error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card>
      <form onSubmit={handleSubmit}>
        <div className="p-6 space-y-4">
          <h2 className="text-lg font-semibold">New Patient Registration</h2>

          {/* Name fields */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name *</Label>
              <Input
                id="firstName"
                required
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name *</Label>
              <Input
                id="lastName"
                required
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
              />
            </div>
          </div>

          {/* Contact fields */}
          <div className="space-y-2">
            <Label htmlFor="phone">Phone *</Label>
            <Input
              id="phone"
              type="tel"
              required
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>

          {/* Demographics */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="dateOfBirth">Date of Birth *</Label>
              <Input
                id="dateOfBirth"
                type="date"
                required
                value={formData.dateOfBirth}
                onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="gender">Gender *</Label>
              <Select
                value={formData.gender}
                onValueChange={(value) => setFormData({ ...formData, gender: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                  <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 p-6 border-t">
          <Button type="button" variant="outline">
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Register Patient
          </Button>
        </div>
      </form>
    </Card>
  )
}
```

---

## Loading States

### Skeleton Loaders

```typescript
import { Card, Skeleton } from '@healthai/ui'

export function PatientListSkeleton() {
  return (
    <Card>
      <div className="p-4 border-b">
        <Skeleton className="h-10 w-full max-w-md" />
      </div>

      <div className="p-4 space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center gap-4">
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-1/4" />
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}
```

---

## Accessibility Guidelines

### Keyboard Navigation

```typescript
// ✅ CORRECT: Keyboard accessible
<button
  onClick={handleClick}
  onKeyDown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      handleClick()
    }
  }}
  aria-label="Select tooth 8"
>
  Tooth 8
</button>

// ✅ CORRECT: Focus management
<Dialog open={isOpen} onOpenChange={setIsOpen}>
  <DialogContent>
    <DialogTitle>Patient Details</DialogTitle>
    {/* Focus automatically managed by Dialog */}
  </DialogContent>
</Dialog>
```

### ARIA Labels

```typescript
// ✅ CORRECT: Descriptive labels
<Button aria-label="Create new patient">
  <Plus className="h-4 w-4" />
</Button>

<Input
  aria-label="Search patients"
  aria-describedby="search-help"
  placeholder="Search..."
/>
<span id="search-help" className="sr-only">
  Search by name, phone, or email
</span>
```

---

## Mobile Optimization

### Responsive Tables

```typescript
// Desktop: Full table
// Mobile: Card list
export function ResponsivePatientList({ patients }: { patients: IPatient[] }) {
  return (
    <>
      {/* Desktop table */}
      <div className="hidden md:block">
        <Table>
          {/* Full table */}
        </Table>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {patients.map((patient) => (
          <Card key={patient.id} className="p-4">
            <div className="font-medium">{patient.name}</div>
            <div className="text-sm text-muted-foreground">{patient.phone}</div>
            <div className="flex items-center justify-between mt-2">
              <Badge>{patient.status}</Badge>
              <Button size="sm">View</Button>
            </div>
          </Card>
        ))}
      </div>
    </>
  )
}
```

---

## Performance Optimization

### Lazy Loading

```typescript
import dynamic from 'next/dynamic'

// Lazy load heavy components
const ToothChart = dynamic(() => import('./tooth-chart'), {
  loading: () => <ToothChartSkeleton />,
  ssr: false
})

const AppointmentCalendar = dynamic(() => import('./appointment-calendar'), {
  loading: () => <CalendarSkeleton />
})
```

### Virtualization

```typescript
import { useVirtualizer } from '@tanstack/react-virtual'

export function VirtualizedPatientList({ patients }: { patients: IPatient[] }) {
  const parentRef = useRef<HTMLDivElement>(null)

  const virtualizer = useVirtualizer({
    count: patients.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 60,
    overscan: 5
  })

  return (
    <div ref={parentRef} className="h-[600px] overflow-auto">
      <div style={{ height: `${virtualizer.getTotalSize()}px`, position: 'relative' }}>
        {virtualizer.getVirtualItems().map((virtualRow) => (
          <div
            key={virtualRow.index}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: `${virtualRow.size}px`,
              transform: `translateY(${virtualRow.start}px)`
            }}
          >
            <PatientRow patient={patients[virtualRow.index]} />
          </div>
        ))}
      </div>
    </div>
  )
}
```

---

## Pagination Standards

### Shared Pagination Component

**CRITICAL:** Always use the shared `Pagination` component from `@healthai/ui` package. Never create custom pagination controls.

```typescript
import { Pagination } from '@healthai/ui'

export function PatientList() {
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10) // Default: 10 records per page
  const [patients, setPatients] = useState([])
  const [total, setTotal] = useState(0)

  // Calculate total pages
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  return (
    <Card>
      {/* Table content */}
      <Table>
        {/* ... */}
      </Table>

      {/* Pagination - ALWAYS show, even for single page */}
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={pageSize}
        pageSizeOptions={[10, 20, 50, 100]} // Default: 10
        total={total}
        itemName="patients"
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        isLoading={isLoading}
      />
    </Card>
  )
}
```

### Pagination Rules

1. **Default Page Size: 10 records** (not 20)

   ```typescript
   const [pageSize, setPageSize] = useState(10); // ✅ CORRECT
   const [pageSize, setPageSize] = useState(20); // ❌ INCORRECT
   ```

2. **Always Show Pagination Controls**
   - Show pagination even if only 1 page of results
   - Allows users to change page size consistently
   - Provides consistent UI across all list views

   ```typescript
   // ✅ CORRECT: Always render pagination
   <Pagination {...props} />

   // ❌ INCORRECT: Conditional rendering
   {totalPages > 1 && <Pagination {...props} />}
   ```

3. **Standard Page Size Options**

   ```typescript
   pageSizeOptions={[10, 20, 50, 100]} // ✅ Standard options
   ```

4. **Item Name Convention**
   - Use plural form: "patients", "appointments", "treatments"
   - Lowercase: "patients" not "Patients"
   ```typescript
   itemName = "patients"; // ✅ CORRECT
   itemName = "appointments"; // ✅ CORRECT
   itemName = "Patients"; // ❌ INCORRECT (capitalized)
   itemName = "patient"; // ❌ INCORRECT (singular)
   ```

### Complete Pagination Example

```typescript
'use client'

import { useState, useEffect } from 'react'
import { Card, Table, Pagination } from '@healthai/ui'

export function PatientList() {
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10) // Default: 10
  const [patients, setPatients] = useState([])
  const [total, setTotal] = useState(0)
  const [isLoading, setIsLoading] = useState(false)

  // Fetch data when page or pageSize changes
  useEffect(() => {
    loadPatients()
  }, [currentPage, pageSize])

  const loadPatients = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(
        `/api/v1/patients?page=${currentPage}&limit=${pageSize}`
      )
      const data = await response.json()

      setPatients(data.data)
      setTotal(data.pagination.total)
    } catch (error) {
      console.error('Failed to load patients:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // Calculate total pages
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  return (
    <Card>
      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Phone</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {patients.map((patient) => (
            <TableRow key={patient.id}>
              <TableCell>{patient.firstName} {patient.lastName}</TableCell>
              <TableCell>{patient.phone}</TableCell>
              <TableCell>{patient.status}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* Pagination - Always shown */}
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={pageSize}
        pageSizeOptions={[10, 20, 50, 100]}
        total={total}
        itemName="patients"
        onPageChange={setCurrentPage}
        onPageSizeChange={(newSize) => {
          setPageSize(newSize)
          setCurrentPage(1) // Reset to first page when changing page size
        }}
        isLoading={isLoading}
      />
    </Card>
  )
}
```

### API Response Format for Pagination

```typescript
// API should return this format
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 150,
    "totalPages": 15
  }
}

// Service layer implementation
async function findMany(
  tenantId: string,
  page: number = 1,
  limit: number = 10
) {
  const { db } = await getDentalTenantContext(tenantId)

  const [data, total] = await Promise.all([
    db.patient.findMany({
      where: { tenantId },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' }
    }),
    db.patient.count({ where: { tenantId } })
  ])

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  }
}
```

### Error Handling with Pagination

```typescript
export function PatientList() {
  const [isError, setIsError] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const loadPatients = async () => {
    setIsLoading(true)
    setIsError(false)
    setError(null)

    try {
      const response = await fetch(
        `/api/v1/patients?page=${currentPage}&limit=${pageSize}`
      )

      if (!response.ok) {
        throw new Error('Failed to load patients')
      }

      const data = await response.json()
      setPatients(data.data)
      setTotal(data.pagination.total)
    } catch (err) {
      setIsError(true)
      setError(err as Error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card>
      <Table>
        {/* ... */}
      </Table>

      {/* Pagination with error handling */}
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={pageSize}
        pageSizeOptions={[10, 20, 50, 100]}
        total={total}
        itemName="patients"
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={loadPatients}
      />
    </Card>
  )
}
```

### Pagination Best Practices

1. **Reset to Page 1 on Filter Changes**

   ```typescript
   const handleFilterChange = (newFilter: string) => {
     setFilter(newFilter);
     setCurrentPage(1); // ✅ Reset to first page
   };
   ```

2. **Reset to Page 1 on Page Size Change**

   ```typescript
   const handlePageSizeChange = (newSize: number) => {
     setPageSize(newSize);
     setCurrentPage(1); // ✅ Reset to first page
   };
   ```

3. **Preserve Page State in URL (Optional)**

   ```typescript
   import { useSearchParams, useRouter } from "next/navigation";

   export function PatientList() {
     const searchParams = useSearchParams();
     const router = useRouter();

     const currentPage = parseInt(searchParams.get("page") || "1", 10);
     const pageSize = parseInt(searchParams.get("limit") || "10", 10);

     const handlePageChange = (page: number) => {
       const params = new URLSearchParams(searchParams);
       params.set("page", page.toString());
       router.push(`?${params.toString()}`);
     };

     // ... rest of component
   }
   ```

4. **Loading States**
   ```typescript
   // Show loading skeleton while fetching
   {isLoading ? (
     <PatientListSkeleton />
   ) : (
     <Table>
       {/* Patient rows */}
     </Table>
   )}
   ```

---

## Data Fetching with SWR

### Why SWR Over useEffect

**CRITICAL:** Always use SWR for data fetching instead of useEffect. SWR provides:

1. **Request Deduplication** - Prevents duplicate API calls when multiple components request the same data
2. **Automatic Revalidation** - Refreshes data when window regains focus or network reconnects
3. **Built-in Caching** - Faster subsequent loads with intelligent cache management
4. **Optimistic UI Updates** - Use `mutate()` for instant UI updates
5. **Better Performance** - Reduces unnecessary re-renders and API calls
6. **Simpler Code** - No manual loading/error state management

### SWR Pattern

```typescript
'use client'

import { useState, useMemo } from 'react'
import useSWR from 'swr'
import { Card, Table, Pagination } from '@healthai/ui'

export function PatientList() {
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [search, setSearch] = useState('')

  // Fetcher function
  const fetcher = async (url: string) => {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error('Failed to fetch patients')
    }
    return response.json()
  }

  // Build API URL (memoized)
  const apiUrl = useMemo(() => {
    const params = new URLSearchParams({
      page: currentPage.toString(),
      limit: pageSize.toString(),
      ...(search && { search })
    })
    return `/api/v1/patients?${params}`
  }, [currentPage, pageSize, search])

  // SWR hook
  const {
    data,
    error,
    isLoading,
    mutate
  } = useSWR(apiUrl, fetcher, {
    revalidateOnFocus: true,      // Refresh when window regains focus
    revalidateOnReconnect: true,  // Refresh when network reconnects
    dedupingInterval: 5000,       // Dedupe requests within 5 seconds
  })

  // Extract data with defaults
  const patients = data?.data ?? []
  const total = data?.pagination.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  // Handle mutations (create/update/delete)
  const handleCreatePatient = async (patientData: any) => {
    const response = await fetch('/api/v1/patients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patientData)
    })

    if (!response.ok) {
      throw new Error('Failed to create patient')
    }

    // ✅ CRITICAL: Use mutate() to revalidate data
    await mutate()
  }

  return (
    <Card>
      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-3">Loading patients...</span>
        </div>
      )}

      {/* Error State with Retry */}
      {error && !isLoading && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-md">
          <AlertCircle className="h-5 w-5 text-red-500" />
          <div className="flex-1">
            <p className="text-sm text-red-700">Failed to load patients</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => mutate()}>
            Retry
          </Button>
        </div>
      )}

      {/* Main Content */}
      {!isLoading && !error && (
        <>
          <Table>
            {/* Table content */}
          </Table>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={pageSize}
            pageSizeOptions={[10, 20, 50, 100]}
            total={total}
            itemName="patients"
            onPageChange={setCurrentPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize)
              setCurrentPage(1)
            }}
            isLoading={isLoading}
          />
        </>
      )}
    </Card>
  )
}
```

### SWR Configuration Options

```typescript
useSWR(apiUrl, fetcher, {
  // Revalidation
  revalidateOnFocus: true, // Refresh when window regains focus
  revalidateOnReconnect: true, // Refresh when network reconnects
  revalidateOnMount: true, // Refresh on component mount

  // Deduplication
  dedupingInterval: 5000, // Dedupe requests within 5 seconds

  // Retry
  shouldRetryOnError: true, // Retry on error
  errorRetryCount: 3, // Max retry attempts
  errorRetryInterval: 5000, // Retry interval in ms

  // Cache
  keepPreviousData: true, // Keep previous data while loading new data

  // Polling (if needed)
  // refreshInterval: 30000,       // Poll every 30 seconds
});
```

### SWR Best Practices

1. **Memoize API URL**

   ```typescript
   // ✅ CORRECT: Memoize to prevent unnecessary re-renders
   const apiUrl = useMemo(() => {
     const params = new URLSearchParams({ page: currentPage.toString() });
     return `/api/v1/patients?${params}`;
   }, [currentPage]);

   // ❌ INCORRECT: Creates new URL on every render
   const apiUrl = `/api/v1/patients?page=${currentPage}`;
   ```

2. **Use mutate() for Updates**

   ```typescript
   // ✅ CORRECT: Use mutate() to revalidate
   await mutate();

   // ❌ INCORRECT: Manual reload with useEffect
   useEffect(() => {
     loadData();
   }, [dependency]);
   ```

3. **Handle Loading and Error States**

   ```typescript
   // ✅ CORRECT: Show loading and error states
   if (isLoading) return <LoadingSkeleton />
   if (error) return <ErrorMessage onRetry={() => mutate()} />

   // ❌ INCORRECT: No loading/error handling
   return <Table data={data} />
   ```

4. **Provide Default Values**

   ```typescript
   // ✅ CORRECT: Provide defaults to prevent undefined errors
   const patients = data?.data ?? [];
   const total = data?.pagination.total ?? 0;

   // ❌ INCORRECT: No defaults
   const patients = data.data;
   const total = data.pagination.total;
   ```

### SWR vs useEffect Comparison

```typescript
// ❌ OLD WAY: useEffect (DON'T USE)
const [data, setData] = useState([]);
const [isLoading, setIsLoading] = useState(false);
const [error, setError] = useState(null);

useEffect(() => {
  const loadData = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/v1/patients");
      const result = await response.json();
      setData(result.data);
    } catch (err) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  };
  loadData();
}, [currentPage, pageSize]); // Can cause duplicate calls

// ✅ NEW WAY: SWR (USE THIS)
const { data, error, isLoading, mutate } = useSWR(
  `/api/v1/patients?page=${currentPage}&limit=${pageSize}`,
  fetcher,
  { dedupingInterval: 5000 }, // Prevents duplicate calls
);
```

---

## Updates Log

- **2026-02-01:** Initial version created
- **2026-02-01:** Added pagination standards section with shared component usage
- **2026-02-01:** Added SWR data fetching section with best practices
- **Next Review:** After implementing first 3 UI features
