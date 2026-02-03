# Dental Domain Isolation Strategy

**Purpose:** Ensure dental portal development doesn't affect existing hospital and diagnostic portals

**Last Updated:** 2026-02-01

---

## Core Principle

**Dental services must be completely isolated from hospital and diagnostic services.**

No shared code except:

- ✅ Core services (appointment, patient base classes)
- ✅ Integration services (Twilio, Razorpay, Email)
- ✅ UI components (`@healthai/ui`)
- ✅ Database utilities (connection management)

---

## Architecture Layers

```
┌─────────────────────────────────────────────────────────┐
│                    Applications Layer                    │
├─────────────────────────────────────────────────────────┤
│  apps/tenant     apps/diagnostic    apps/dental (NEW)   │
│  (Hospital)      (Lab)              (Dental)            │
│  ❌ No imports between apps                              │
└────────┬──────────────────┬──────────────────┬──────────┘
         │                  │                  │
         ▼                  ▼                  ▼
┌─────────────────────────────────────────────────────────┐
│                   Services Layer                         │
├─────────────────────────────────────────────────────────┤
│  @healthai/services                                      │
│  ├── core/              ← SHARED by all                 │
│  │   ├── appointment/   ✅ Base classes                  │
│  │   ├── patient/       ✅ Base classes                  │
│  │   └── integration/   ✅ Twilio, Razorpay, etc.       │
│  │                                                        │
│  ├── hospital/          ← Hospital-specific             │
│  │   ❌ Dental cannot import                             │
│  │                                                        │
│  ├── diagnostic/        ← Lab-specific                  │
│  │   ❌ Dental cannot import                             │
│  │                                                        │
│  └── dental/            ← NEW: Dental-specific          │
│      ✅ Can import from core only                        │
│      ❌ Cannot import hospital or diagnostic             │
└────────┬──────────────────┬──────────────────┬──────────┘
         │                  │                  │
         ▼                  ▼                  ▼
┌─────────────────────────────────────────────────────────┐
│                   Database Layer                         │
├─────────────────────────────────────────────────────────┤
│  @healthai/database                                      │
│  ├── management/        ← SHARED: Tenant, Auth          │
│  ├── application/       ← Hospital DB                   │
│  ├── diagnostic/        ← Lab DB                        │
│  └── dental/            ← NEW: Dental DB                │
│      ✅ Use getDentalTenantContext() only                │
│      ❌ Never use getTenantContext() or getDiagnosticTenantContext() │
└─────────────────────────────────────────────────────────┘
```

---

## File Structure Rules

### ✅ CORRECT: Dental Services Structure

```
packages/services/src/dental/
├── appointment/
│   ├── dental-appointment.service.ts
│   ├── dental-appointment.types.ts
│   ├── dental-appointment.validation.ts
│   └── __tests__/
│       └── dental-appointment.service.test.ts
├── patient/
│   ├── dental-patient.service.ts
│   ├── dental-patient.types.ts
│   └── __tests__/
├── treatment/
│   ├── treatment.service.ts
│   ├── treatment.types.ts
│   └── __tests__/
├── tooth-chart/
│   ├── tooth-chart.service.ts
│   └── __tests__/
└── index.ts
```

### ❌ INCORRECT: Don't Do This

```
packages/services/src/
├── appointment/
│   ├── appointment.service.ts
│   ├── hospital-appointment.service.ts
│   ├── diagnostic-appointment.service.ts
│   └── dental-appointment.service.ts  ❌ Mixed domains
```

---

## Import Rules

### ✅ ALLOWED Imports in Dental Services

```typescript
// Core services (base classes)
import { AppointmentService } from "../../core/appointment";
import { PatientService } from "../../core/patient";

// Integration services
import { TwilioService } from "../../core/integration/twilio";
import { RazorpayService } from "../../core/integration/razorpay";

// Database (dental context only)
import { getDentalTenantContext } from "@healthai/database";
import { managementDb } from "@healthai/database";

// Validation
import { z } from "zod";

// UI components
import { Button, Card } from "@healthai/ui";
```

### ❌ FORBIDDEN Imports in Dental Services

```typescript
// Hospital services
import { HospitalAppointmentService } from "../../hospital/appointment"; // ❌

// Diagnostic services
import { DiagnosticAppointmentService } from "../../diagnostic/appointment"; // ❌

// Wrong database context
import { getTenantContext } from "@healthai/database"; // ❌ Use getDentalTenantContext
import { getDiagnosticTenantContext } from "@healthai/database"; // ❌
```

---

## Database Context Rules

### ✅ CORRECT: Use Dental Context

```typescript
// packages/services/src/dental/patient/dental-patient.service.ts

import { getDentalTenantContext } from "@healthai/database";

export class DentalPatientService {
  async getPatients(tenantId: string) {
    // ✅ Correct: Use dental context
    const { db } = await getDentalTenantContext(tenantId);

    return db.patient.findMany({
      where: { tenantId },
      include: {
        toothCharts: true, // ✅ Dental-specific relation
      },
    });
  }
}
```

### ❌ INCORRECT: Wrong Context

```typescript
// ❌ Wrong: Using hospital context in dental service
import { getTenantContext } from "@healthai/database";

export class DentalPatientService {
  async getPatients(tenantId: string) {
    const { db } = await getTenantContext(tenantId); // ❌ Wrong context

    return db.patient.findMany({
      where: { tenantId },
      include: {
        toothCharts: true, // ❌ Won't exist in hospital schema
      },
    });
  }
}
```

---

## ESLint Rules for Enforcement

```javascript
// eslint.config.js

export default [
  {
    files: ["packages/services/src/dental/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/hospital/**"],
              message: "Dental services cannot import hospital services",
            },
            {
              group: ["**/diagnostic/**"],
              message: "Dental services cannot import diagnostic services",
            },
            {
              group: ["@healthai/database"],
              importNames: ["getTenantContext", "getDiagnosticTenantContext"],
              message: "Dental services must use getDentalTenantContext only",
            },
          ],
        },
      ],
    },
  },
];
```

---

## Package.json Exports

```json
// packages/services/package.json
{
  "name": "@healthai/services",
  "exports": {
    "./core/*": "./src/core/*/index.ts",
    "./hospital/*": "./src/hospital/*/index.ts",
    "./diagnostic/*": "./src/diagnostic/*/index.ts",
    "./dental/*": "./src/dental/*/index.ts"
  }
}
```

**Usage in Apps:**

```typescript
// apps/dental/app/api/v1/patients/route.ts
import { DentalPatientService } from "@healthai/services/dental/patient";
// ✅ Can only access dental services

// apps/tenant/app/api/v1/patients/route.ts
import { HospitalPatientService } from "@healthai/services/hospital/patient";
// ✅ Can only access hospital services

// ❌ Cannot cross-import
import { DentalPatientService } from "@healthai/services/dental/patient"; // ❌ Error
```

---

## Testing Isolation

### Unit Tests (Isolated)

```typescript
// packages/services/src/dental/__tests__/dental-patient.service.test.ts

import { DentalPatientService } from "../patient";
import { getDentalTenantContext } from "@healthai/database";

describe("DentalPatientService", () => {
  it("should only access dental database", async () => {
    const service = new DentalPatientService();
    const { db } = await getDentalTenantContext(testTenantId);

    // ✅ Test uses dental context
    const patients = await service.getPatients(testTenantId);

    expect(patients).toBeDefined();
  });
});
```

### Integration Tests (Cross-Domain Verification)

```typescript
// packages/services/__tests__/integration/domain-isolation.test.ts

describe("Domain Isolation", () => {
  it("dental services should not access hospital data", async () => {
    // Create hospital patient
    const { db: hospitalDb } = await getTenantContext(hospitalTenantId);
    await hospitalDb.patient.create({ data: hospitalPatientData });

    // Try to access from dental service
    const dentalService = new DentalPatientService();
    const dentalPatients = await dentalService.getPatients(hospitalTenantId);

    // ✅ Should not see hospital patients
    expect(dentalPatients).toHaveLength(0);
  });

  it("dental appointments should not appear in hospital portal", async () => {
    // Create dental appointment
    const dentalService = new DentalAppointmentService();
    await dentalService.createDentalAppointment(dentalTenantId, dentalData);

    // Query from hospital service
    const hospitalService = new HospitalAppointmentService();
    const hospitalAppointments = await hospitalService.getAppointments(
      hospitalTenantId,
      {},
    );

    // ✅ Should not include dental appointments
    expect(hospitalAppointments).not.toContainDentalAppointments();
  });
});
```

---

## Shared Core Services Pattern

### Core Service (Shared)

```typescript
// packages/services/src/core/appointment/appointment.service.ts

export class AppointmentService {
  /**
   * SHARED: Base appointment logic
   * Used by: Hospital, Diagnostic, Dental
   */
  protected async validateAppointmentSlot(
    tenantId: string,
    data: CreateAppointmentData,
  ) {
    // Common validation logic
    // Check for conflicts, availability, etc.
  }

  protected async sendAppointmentReminder(appointment: Appointment) {
    // Common reminder logic using Twilio
  }
}
```

### Dental Extension (Isolated)

```typescript
// packages/services/src/dental/appointment/dental-appointment.service.ts

import { AppointmentService } from "../../core/appointment";
import { getDentalTenantContext } from "@healthai/database";

export class DentalAppointmentService extends AppointmentService {
  /**
   * DENTAL-SPECIFIC: Extends core with dental logic
   */
  async createDentalAppointment(tenantId: string, data: DentalAppointmentData) {
    // 1. Use core validation (inherited)
    await this.validateAppointmentSlot(tenantId, data);

    // 2. Add dental-specific validation
    await this.validateDentalRequirements(tenantId, data);

    // 3. Use dental database context
    const { db } = await getDentalTenantContext(tenantId);

    // 4. Create with dental-specific data
    const appointment = await db.appointment.create({
      data: {
        ...data,
        metadata: {
          toothNumbers: data.toothNumbers,
          procedureCodes: data.procedureCodes,
          operatoryId: data.operatoryId,
        },
      },
    });

    // 5. Use core reminder logic (inherited)
    await this.sendAppointmentReminder(appointment);

    return appointment;
  }

  private async validateDentalRequirements(
    tenantId: string,
    data: DentalAppointmentData,
  ) {
    // Dental-specific validation
    // Check operatory availability
    // Validate procedure codes
  }
}
```

---

## Integration Services (Shared)

```typescript
// packages/services/src/core/integration/twilio.service.ts

export class TwilioService {
  /**
   * SHARED: Send SMS
   * Used by: Hospital, Diagnostic, Dental
   */
  async sendSMS(to: string, message: string) {
    // Implementation
  }
}

// Usage in dental service:
import { TwilioService } from "../../core/integration/twilio";

export class DentalAppointmentService {
  private twilio = new TwilioService();

  async sendDentalAppointmentReminder(appointmentId: string) {
    // ✅ Use shared Twilio service
    await this.twilio.sendSMS(patient.phone, message);
  }
}
```

---

## Verification Checklist

Before deploying dental features, verify:

### Code Review

- [ ] No imports from `hospital/` or `diagnostic/` in dental code
- [ ] Only `getDentalTenantContext()` used in dental services
- [ ] All dental services extend core services properly
- [ ] ESLint rules pass

### Testing

- [ ] Unit tests use dental context only
- [ ] Integration tests verify isolation
- [ ] No cross-domain data leakage
- [ ] All tests pass

### Database

- [ ] Dental schema separate from hospital/diagnostic
- [ ] Tenant type correctly set to 'dental'
- [ ] Database migrations don't affect other schemas

### Runtime

- [ ] Dental portal only shows dental data
- [ ] Hospital portal unaffected
- [ ] Diagnostic portal unaffected
- [ ] No performance degradation

---

## Common Mistakes to Avoid

### Mistake 1: Mixing Database Contexts

```typescript
// ❌ Wrong: Using wrong context
const { db } = await getTenantContext(tenantId); // Hospital context
const toothCharts = await db.toothChart.findMany(); // Won't exist!

// ✅ Correct: Use dental context
const { db } = await getDentalTenantContext(tenantId);
const toothCharts = await db.toothChart.findMany(); // ✅ Exists
```

### Mistake 2: Importing Cross-Domain Services

```typescript
// ❌ Wrong: Importing hospital service in dental
import { HospitalPatientService } from "../../hospital/patient";

// ✅ Correct: Extend core service
import { PatientService } from "../../core/patient";
export class DentalPatientService extends PatientService {
  // Dental-specific implementation
}
```

### Mistake 3: Shared State

```typescript
// ❌ Wrong: Shared global state
let currentPatients = []; // Shared across all domains!

// ✅ Correct: Domain-specific state
class DentalPatientService {
  private dentalPatients = new Map(); // Isolated
}
```

---

## Emergency Rollback Plan

If dental development breaks existing portals:

1. **Immediate:** Revert dental service changes
2. **Verify:** Run hospital and diagnostic tests
3. **Investigate:** Check for cross-domain imports
4. **Fix:** Correct isolation violations
5. **Re-deploy:** With proper isolation

---

## Questions?

If unsure about isolation:

1. Check this document
2. Review existing hospital/diagnostic separation
3. Ask before implementing
4. Better to ask than to break production

---

## Updates Log

- **2026-02-01:** Initial version created
- **Next Review:** After first dental feature deployed
