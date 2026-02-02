# Coding Conventions & Standards

**Purpose:** Establish consistent coding practices across the dental portal development

**Last Updated:** 2026-02-01

---

## Core Principles

1. **Clarity over Cleverness** - Write code that's easy to understand
2. **Consistency over Preference** - Follow established patterns
3. **Safety over Speed** - Type safety and validation first
4. **Isolation over Integration** - Keep domains separate
5. **Testing over Debugging** - Write tests before fixing bugs

---

## TypeScript Standards

### Strict Mode (Dental Code Only)

```typescript
// ✅ REQUIRED: Enable strict TypeScript for all dental code
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true
  }
}
```

### Type Definitions

```typescript
// ✅ CORRECT: Explicit types
interface IDentalPatient {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: Date;
}

function getPatient(id: string): Promise<IDentalPatient | null> {
  // Implementation
}

// ❌ INCORRECT: Implicit any
function getPatient(id) {
  // No type information
}

// ❌ INCORRECT: Using any
function processData(data: any) {
  // Loses type safety
}
```

### Naming Conventions

```typescript
// Interfaces: PascalCase with 'I' prefix
interface IDentalAppointment {}
interface ITreatmentPlan {}

// Type Aliases: PascalCase
type AppointmentStatus = "scheduled" | "completed" | "cancelled";
type ToothNumber = 1 | 2 | 3 /* ... */ | 32;

// Classes: PascalCase with 'Service' suffix for services
class DentalPatientService {}
class TreatmentPlanService {}

// Functions: camelCase
function calculateTreatmentCost() {}
function validateToothNumber() {}

// Constants: UPPER_SNAKE_CASE
const MAX_APPOINTMENTS_PER_DAY = 50;
const DEFAULT_APPOINTMENT_DURATION = 30;

// Variables: camelCase
const patientList = [];
const appointmentData = {};

// Private class members: camelCase with underscore prefix
class DentalService {
  private _cache: Map<string, any>;
  private _validateInput() {}
}
```

---

## File Organization

### Directory Structure

```
packages/services/src/dental/
├── appointment/
│   ├── dental-appointment.service.ts    # Service class
│   ├── dental-appointment.types.ts      # Type definitions
│   ├── dental-appointment.validation.ts # Zod schemas
│   ├── index.ts                         # Public exports
│   └── __tests__/
│       └── dental-appointment.service.test.ts
├── patient/
│   ├── dental-patient.service.ts
│   ├── dental-patient.types.ts
│   ├── dental-patient.validation.ts
│   ├── index.ts
│   └── __tests__/
└── index.ts                             # Barrel export
```

### File Naming

```
kebab-case.ts          # Source files
kebab-case.test.ts     # Test files
kebab-case.types.ts    # Type definitions
kebab-case.validation.ts # Validation schemas
```

---

## Import Organization

### Import Order

```typescript
// 1. External dependencies (React, Next.js, etc.)
import { useState, useEffect } from "react";
import { NextRequest, NextResponse } from "next/server";

// 2. Shared packages (@healthai/*)
import { Button, Card } from "@healthai/ui";
import { getDentalTenantContext } from "@healthai/database";

// 3. Core services (shared logic)
import { AppointmentService } from "../../core/appointment";
import { PatientService } from "../../core/patient";

// 4. Dental services (domain-specific)
import { DentalPatientService } from "../patient";
import { TreatmentPlanService } from "../treatment";

// 5. Types
import type { IDentalAppointment } from "./dental-appointment.types";

// 6. Validation schemas
import { CreateAppointmentSchema } from "./dental-appointment.validation";

// 7. Utilities
import { formatDate, calculateAge } from "@/lib/utils";

// 8. Relative imports (same directory)
import { helperFunction } from "./helpers";
```

### Import Restrictions

```typescript
// ✅ ALLOWED: Core services
import { AppointmentService } from "../../core/appointment";

// ✅ ALLOWED: Integration services
import { TwilioService } from "../../core/integration/twilio";

// ✅ ALLOWED: Dental database context
import { getDentalTenantContext } from "@healthai/database";

// ❌ FORBIDDEN: Hospital services
import { HospitalService } from "../../hospital/appointment";

// ❌ FORBIDDEN: Diagnostic services
import { DiagnosticService } from "../../diagnostic/appointment";

// ❌ FORBIDDEN: Wrong database context
import { getTenantContext } from "@healthai/database";
```

---

## Code Style

### Function Declarations

```typescript
// ✅ CORRECT: Async/await for promises
async function fetchPatient(id: string): Promise<IDentalPatient> {
  const { db } = await getDentalTenantContext(tenantId);
  const patient = await db.patient.findUnique({ where: { id } });
  return patient;
}

// ❌ INCORRECT: Promise chains
function fetchPatient(id: string): Promise<IDentalPatient> {
  return getDentalTenantContext(tenantId).then(({ db }) =>
    db.patient.findUnique({ where: { id } }),
  );
}

// ✅ CORRECT: Arrow functions for callbacks
const patients = patientList.map((p) => ({
  id: p.id,
  name: `${p.firstName} ${p.lastName}`,
}));

// ✅ CORRECT: Named functions for complex logic
function calculateTreatmentCost(
  procedures: IProcedure[],
  insurance: IInsurance | null,
): number {
  // Complex calculation logic
  return totalCost;
}
```

### Error Handling

```typescript
// ✅ CORRECT: Specific error types
class PatientNotFoundError extends Error {
  constructor(patientId: string) {
    super(`Patient not found: ${patientId}`);
    this.name = 'PatientNotFoundError';
  }
}

async function getPatient(id: string): Promise<IDentalPatient> {
  const patient = await db.patient.findUnique({ where: { id } });

  if (!patient) {
    throw new PatientNotFoundError(id);
  }

  return patient;
}

// ✅ CORRECT: Try-catch with specific handling
try {
  const patient = await getPatient(id);
  return patient;
} catch (error) {
  if (error instanceof PatientNotFoundError) {
    return NextResponse.json(
      { error: 'Patient not found' },
      { status: 404 }
    );
  }

  console.error('Unexpected error:', error);
  return NextResponse.json(
    { error: 'Internal server error' },
    { status: 500 }
  );
}

// ❌ INCORRECT: Silent failures
try {
  await doSomething();
} catch (error) {
  // Empty catch block
}

// ❌ INCORRECT: Generic error handling
catch (error) {
  return { error: 'Something went wrong' };
}
```

### Comments

````typescript
// ✅ CORRECT: JSDoc for public APIs
/**
 * Create a new dental appointment
 *
 * @param tenantId - Tenant identifier
 * @param data - Appointment data
 * @returns Created appointment
 *
 * @throws {ValidationError} If data is invalid
 * @throws {ConflictError} If time slot is unavailable
 *
 * @example
 * ```typescript
 * const appointment = await DentalAppointmentService.create(
 *   'tenant-123',
 *   {
 *     patientId: 'patient-456',
 *     providerId: 'provider-789',
 *     startTime: new Date('2026-02-15T10:00:00Z'),
 *     duration: 60,
 *     procedureCodes: ['D0120', 'D0274']
 *   }
 * );
 * ```
 */
async function create(
  tenantId: string,
  data: ICreateAppointmentInput,
): Promise<IDentalAppointment> {
  // Implementation
}

// ✅ CORRECT: Inline comments for complex logic
// Calculate insurance coverage based on procedure codes
// and patient's remaining annual maximum
const coverage = procedures.reduce((total, proc) => {
  const procCoverage = insurance.coveragePercentage[proc.code] || 0;
  const remaining = insurance.annualMax - insurance.usedAmount;
  return total + Math.min(proc.cost * procCoverage, remaining);
}, 0);

// ❌ INCORRECT: Obvious comments
// Increment counter
counter++;

// ❌ INCORRECT: Commented-out code
// const oldImplementation = () => {
//   // Old code
// };
````

---

## React Component Standards

### Component Structure

```typescript
'use client';

import { useState } from 'react';
import { Button, Card } from '@healthai/ui';

// 1. Type definitions
interface IPatientListProps {
  tenantId: string;
  onPatientSelect?: (patientId: string) => void;
}

// 2. Component definition
export function PatientList({ tenantId, onPatientSelect }: IPatientListProps) {
  // 3. State
  const [patients, setPatients] = useState<IDentalPatient[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // 4. Effects
  useEffect(() => {
    loadPatients();
  }, [tenantId]);

  // 5. Event handlers
  const handlePatientClick = (patientId: string) => {
    onPatientSelect?.(patientId);
  };

  // 6. Helper functions
  const loadPatients = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/v1/patients?tenantId=${tenantId}`);
      const data = await response.json();
      setPatients(data);
    } finally {
      setIsLoading(false);
    }
  };

  // 7. Render
  return (
    <Card>
      {/* Component JSX */}
    </Card>
  );
}
```

### Hooks Usage

```typescript
// ✅ CORRECT: Custom hooks for reusable logic
function useDentalPatients(tenantId: string) {
  const [patients, setPatients] = useState<IDentalPatient[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    loadPatients();
  }, [tenantId]);

  const loadPatients = async () => {
    // Implementation
  };

  return { patients, isLoading, error, reload: loadPatients };
}

// Usage
function PatientList({ tenantId }: IPatientListProps) {
  const { patients, isLoading, error } = useDentalPatients(tenantId);

  // Render logic
}
```

---

## Database Access Patterns

### Service Layer Pattern

```typescript
// ✅ CORRECT: Use service layer
// apps/dental/app/api/v1/patients/route.ts
import { DentalPatientService } from "@healthai/services/dental/patient";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  const patients = await DentalPatientService.findMany(user.tenantId);
  return NextResponse.json(patients);
}

// ❌ INCORRECT: Direct database access in API route
import { getDentalTenantContext } from "@healthai/database";

export async function GET(req: NextRequest) {
  const { db } = await getDentalTenantContext(tenantId);
  const patients = await db.patient.findMany(); // ❌ No business logic layer
  return NextResponse.json(patients);
}
```

### Transaction Patterns

```typescript
// ✅ CORRECT: Use transactions for multi-step operations
async function createAppointmentWithReminder(
  tenantId: string,
  data: ICreateAppointmentInput,
): Promise<IDentalAppointment> {
  const { db } = await getDentalTenantContext(tenantId);

  return db.$transaction(async (tx) => {
    // Step 1: Create appointment
    const appointment = await tx.appointment.create({
      data: { ...data, tenantId },
    });

    // Step 2: Create reminder
    await tx.reminder.create({
      data: {
        appointmentId: appointment.id,
        scheduledFor: new Date(
          appointment.startTime.getTime() - 24 * 60 * 60 * 1000,
        ),
        tenantId,
      },
    });

    return appointment;
  });
}

// ❌ INCORRECT: Separate operations without transaction
async function createAppointmentWithReminder(
  tenantId: string,
  data: ICreateAppointmentInput,
): Promise<IDentalAppointment> {
  const { db } = await getDentalTenantContext(tenantId);

  // If this succeeds but reminder fails, we have inconsistent state
  const appointment = await db.appointment.create({
    data: { ...data, tenantId },
  });

  // This might fail, leaving orphaned appointment
  await db.reminder.create({
    data: {
      appointmentId: appointment.id,
      scheduledFor: new Date(
        appointment.startTime.getTime() - 24 * 60 * 60 * 1000,
      ),
      tenantId,
    },
  });

  return appointment;
}
```

---

## Validation Standards

### Zod Schemas

```typescript
// ✅ CORRECT: Comprehensive validation
import { z } from "zod";

export const CreatePatientSchema = z.object({
  firstName: z
    .string()
    .min(1, "First name is required")
    .max(50, "First name too long"),

  lastName: z
    .string()
    .min(1, "Last name is required")
    .max(50, "Last name too long"),

  dateOfBirth: z
    .date()
    .max(new Date(), "Date of birth cannot be in the future")
    .refine((date) => {
      const age = new Date().getFullYear() - date.getFullYear();
      return age >= 0 && age <= 120;
    }, "Invalid age"),

  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number"),

  email: z.string().email("Invalid email address").optional(),

  gender: z.enum(["male", "female", "other", "prefer_not_to_say"]),
});

// Type inference from schema
export type ICreatePatientInput = z.infer<typeof CreatePatientSchema>;

// ❌ INCORRECT: Weak validation
const CreatePatientSchema = z.object({
  firstName: z.string(),
  lastName: z.string(),
  // Missing validation rules
});
```

---

## Testing Standards

### Unit Tests

```typescript
// ✅ CORRECT: Comprehensive unit tests
describe("DentalPatientService", () => {
  describe("create", () => {
    it("should create a patient with valid data", async () => {
      const data: ICreatePatientInput = {
        firstName: "John",
        lastName: "Doe",
        dateOfBirth: new Date("1990-01-01"),
        phone: "+1234567890",
        gender: "male",
      };

      const patient = await DentalPatientService.create(testTenantId, data);

      expect(patient).toBeDefined();
      expect(patient.firstName).toBe("John");
      expect(patient.tenantId).toBe(testTenantId);
    });

    it("should throw error for invalid phone number", async () => {
      const data: ICreatePatientInput = {
        firstName: "John",
        lastName: "Doe",
        dateOfBirth: new Date("1990-01-01"),
        phone: "invalid",
        gender: "male",
      };

      await expect(
        DentalPatientService.create(testTenantId, data),
      ).rejects.toThrow("Invalid phone number");
    });

    it("should enforce tenant isolation", async () => {
      const patient = await DentalPatientService.create(tenant1Id, validData);

      const result = await DentalPatientService.findById(tenant2Id, patient.id);

      expect(result).toBeNull(); // Cannot access other tenant's data
    });
  });
});
```

---

## Performance Standards

### Query Optimization

```typescript
// ✅ CORRECT: Efficient queries with proper includes
async function getPatientWithAppointments(
  tenantId: string,
  patientId: string,
): Promise<IDentalPatient | null> {
  const { db } = await getDentalTenantContext(tenantId);

  return db.patient.findUnique({
    where: { id: patientId, tenantId },
    include: {
      appointments: {
        where: {
          startTime: { gte: new Date() },
        },
        orderBy: { startTime: "asc" },
        take: 10,
      },
    },
  });
}

// ❌ INCORRECT: N+1 query problem
async function getPatientWithAppointments(
  tenantId: string,
  patientId: string,
): Promise<IDentalPatient | null> {
  const { db } = await getDentalTenantContext(tenantId);

  const patient = await db.patient.findUnique({
    where: { id: patientId, tenantId },
  });

  // Separate query for each patient - N+1 problem
  const appointments = await db.appointment.findMany({
    where: { patientId: patient.id },
  });

  return { ...patient, appointments };
}
```

### Caching Strategy

```typescript
// ✅ CORRECT: Cache frequently accessed data
import { cache } from "react";

// Cache for the duration of the request
export const getPatient = cache(
  async (
    tenantId: string,
    patientId: string,
  ): Promise<IDentalPatient | null> => {
    const { db } = await getDentalTenantContext(tenantId);
    return db.patient.findUnique({
      where: { id: patientId, tenantId },
    });
  },
);
```

---

## Security Standards

### Input Sanitization

```typescript
// ✅ CORRECT: Validate and sanitize all inputs
import { z } from "zod";

const SearchQuerySchema = z.object({
  query: z
    .string()
    .min(1)
    .max(100)
    .regex(/^[a-zA-Z0-9\s-]+$/, "Invalid characters in search query"),
});

async function searchPatients(tenantId: string, query: string) {
  // Validate input
  const validation = SearchQuerySchema.safeParse({ query });
  if (!validation.success) {
    throw new Error("Invalid search query");
  }

  const { db } = await getDentalTenantContext(tenantId);

  // Use parameterized queries (Prisma handles this)
  return db.patient.findMany({
    where: {
      tenantId,
      OR: [
        { firstName: { contains: validation.data.query, mode: "insensitive" } },
        { lastName: { contains: validation.data.query, mode: "insensitive" } },
      ],
    },
  });
}
```

### Authentication & Authorization

```typescript
// ✅ CORRECT: Always verify authentication and authorization
export async function GET(req: NextRequest) {
  // 1. Verify authentication
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 2. Verify tenant access
  if (!user.tenantId) {
    return NextResponse.json({ error: "No tenant access" }, { status: 403 });
  }

  // 3. Verify role permissions
  if (!user.roles.includes("dentist") && !user.roles.includes("admin")) {
    return NextResponse.json(
      { error: "Insufficient permissions" },
      { status: 403 },
    );
  }

  // 4. Proceed with business logic
  const patients = await DentalPatientService.findMany(user.tenantId);
  return NextResponse.json(patients);
}
```

---

## Documentation Standards

### Code Documentation

````typescript
/**
 * Calculate the total cost of a treatment plan
 *
 * This function calculates the total cost by:
 * 1. Summing all procedure costs
 * 2. Applying insurance coverage
 * 3. Subtracting any discounts
 * 4. Adding applicable taxes
 *
 * @param procedures - List of procedures in the treatment plan
 * @param insurance - Patient's insurance information (optional)
 * @param discounts - Applicable discounts (optional)
 * @returns Total cost breakdown
 *
 * @example
 * ```typescript
 * const cost = calculateTreatmentCost(
 *   [
 *     { code: 'D0120', cost: 50 },
 *     { code: 'D0274', cost: 150 }
 *   ],
 *   { coveragePercentage: 0.8, annualMax: 2000, usedAmount: 500 }
 * );
 * // Returns: { subtotal: 200, insurance: 160, total: 40 }
 * ```
 */
function calculateTreatmentCost(
  procedures: IProcedure[],
  insurance?: IInsurance,
  discounts?: IDiscount[],
): ITreatmentCost {
  // Implementation
}
````

---

## Checklist for Code Review

### Before Committing

- [ ] All TypeScript errors resolved
- [ ] ESLint passes with no errors
- [ ] Prettier formatting applied
- [ ] No console.log statements (use console.error/warn/info)
- [ ] All imports organized correctly
- [ ] No hardcoded values (use environment variables)
- [ ] Proper error handling
- [ ] Input validation present
- [ ] Tests written and passing
- [ ] JSDoc comments for public APIs
- [ ] No cross-domain imports (dental ↔ hospital ↔ diagnostic)
- [ ] Proper database context used (getDentalTenantContext)
- [ ] Tenant isolation enforced

### Before Pull Request

- [ ] All tests passing
- [ ] Test coverage > 80%
- [ ] No breaking changes to existing APIs
- [ ] Documentation updated
- [ ] Changelog updated
- [ ] Performance tested
- [ ] Security reviewed
- [ ] Accessibility checked (WCAG 2.1 AA)

---

## Resources

**TypeScript:**

- [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html)
- [TypeScript Best Practices](https://www.typescriptlang.org/docs/handbook/declaration-files/do-s-and-don-ts.html)

**React:**

- [React Documentation](https://react.dev/)
- [Next.js Documentation](https://nextjs.org/docs)

**Testing:**

- [Vitest Documentation](https://vitest.dev/)
- [Testing Library](https://testing-library.com/)

**Validation:**

- [Zod Documentation](https://zod.dev/)

---

## Updates Log

- **2026-02-01:** Initial version created
- **Next Review:** After first 3 features completed
