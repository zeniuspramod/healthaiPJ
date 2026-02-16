# Hospital Portal Development Guidelines

## Overview

This steering document provides guidelines for developing the Hospital Portal application. All code generation and modifications MUST follow these rules.

## Architecture

### Layered Architecture

```
Presentation → API → Service → Repository → Database
```

1. **Presentation Layer** (apps/hospital/)
   - Server Components for pages
   - Client Components for interactivity
   - SWR for data fetching
   - react-hook-form for forms

2. **API Layer** (apps/hospital/app/api/v1/)
   - Thin handlers, delegate to services
   - Request validation with Zod
   - Consistent error responses

3. **Service Layer** (apps/hospital/services/)
   - Hospital-specific business logic
   - < 300 lines per service
   - Transaction management
   - **NOTE: Hospital services live WITHIN the hospital app, NOT in @healthai/services**

4. **Repository Layer** (apps/hospital/services/)
   - Data access only
   - Tenant isolation
   - No business logic

5. **Database Layer** (packages/database/prisma/hospital/)
   - Hospital schema
   - India-specific models

### Service Location Rules

| Service Type            | Location                  | Example                                    |
| ----------------------- | ------------------------- | ------------------------------------------ |
| **Hospital-specific**   | `apps/hospital/services/` | Departments, Staff, Patients, OPD, Billing |
| **Cross-portal shared** | `@healthai/services`      | Auth, Redis, Email, SMS, Payment gateways  |

```typescript
// ✅ Correct - Hospital-specific service
import { DepartmentService } from "@/services/departments";
import { PatientService } from "@/services/patients";

// ✅ Correct - Shared service
import { getRedisClient } from "@healthai/services";
import { sendSMS } from "@healthai/services";

// ❌ Wrong - Hospital service in shared package
import { PatientService } from "@healthai/services/hospital";
```

## Templates

All code MUST use templates from `.kiro/templates/hospital/`:

### Core Templates

| Layer      | Template                                |
| ---------- | --------------------------------------- |
| Contract   | `contracts/contract-schema.template.ts` |
| Errors     | `contracts/contract-errors.template.ts` |
| Repository | `repositories/repository.template.ts`   |
| Service    | `services/service.template.ts`          |
| API Route  | `api/api-route.template.ts`             |

### Component Templates

| Component      | Template                                 |
| -------------- | ---------------------------------------- |
| Page           | `components/page.template.tsx`           |
| List           | `components/list.template.tsx`           |
| Form           | `components/form.template.tsx`           |
| Layout         | `components/layout.template.tsx`         |
| Modal          | `components/modal.template.tsx`          |
| Error Boundary | `components/error-boundary.template.tsx` |

### Infrastructure Templates

| Utility          | Template                                      |
| ---------------- | --------------------------------------------- |
| SWR Hook         | `infrastructure/hook-swr.template.ts`         |
| Debounce Hook    | `infrastructure/hook-debounce.template.ts`    |
| SWR Config       | `infrastructure/swr-config.template.tsx`      |
| India Formatters | `infrastructure/india-formatters.template.ts` |
| PWA Manifest     | `infrastructure/pwa-manifest.template.ts`     |

### Security Templates

| Security         | Template                                | Compliance  |
| ---------------- | --------------------------------------- | ----------- |
| Audit Logger     | `security/audit-logger.template.ts`     | DISHA, DPDP |
| Field Encryption | `security/field-encryption.template.ts` | UIDAI       |
| RBAC             | `security/rbac.template.ts`             | DISHA       |
| Rate Limiter     | `security/rate-limiter.template.ts`     | OWASP       |
| Consent Manager  | `security/consent-manager.template.ts`  | DPDP Act    |
| Input Sanitizer  | `security/input-sanitizer.template.ts`  | OWASP       |
| Security Headers | `security/security-headers.template.ts` | OWASP       |

## Naming Conventions

### Services

```typescript
// Location: apps/hospital/services/{domain}/

// File naming
{domain}.contract.ts      // Schemas and types
{domain}.errors.ts        // Error codes and classes
{domain}.repository.ts    // Data access
{domain}.service.ts       // Business logic

// Examples
apps/hospital/services/departments/department.contract.ts
apps/hospital/services/departments/department.errors.ts
apps/hospital/services/departments/department.repository.ts
apps/hospital/services/departments/department.service.ts
```

### API Routes

```
apps/hospital/app/api/v1/
├── patients/
│   ├── route.ts              # GET (list), POST (create)
│   └── [id]/
│       └── route.ts          # GET, PUT, DELETE
├── appointments/
│   ├── opd/
│   │   └── route.ts
│   └── ipd/
│       └── route.ts
└── billing/
    └── invoices/
        └── route.ts
```

### Components

```
apps/hospital/components/
├── patients/
│   ├── patient-list.tsx
│   ├── patient-form.tsx
│   └── patient-details.tsx
├── appointments/
├── billing/
└── shared/
    ├── data-table.tsx
    └── search-input.tsx
```

## File Size Limits

| File Type  | Max Lines | Reason                |
| ---------- | --------- | --------------------- |
| Contract   | 200       | Focused schemas       |
| Repository | 250       | CRUD only             |
| Service    | 300       | Single responsibility |
| API Route  | 150       | Thin handler          |
| Component  | 300       | Focused UI            |

If a file exceeds limits, split into smaller focused files.

## India-Specific Requirements

### Locale

- Currency: INR (₹)
- Date Format: DD/MM/YYYY
- Number Format: Indian system (1,00,000)
- Language: English (en-IN)
- Timezone: IST (Asia/Kolkata)

### Government IDs

| ID      | Format                     | Validation                  |
| ------- | -------------------------- | --------------------------- |
| Phone   | 10 digits, starts with 6-9 | `/^[6-9]\d{9}$/`            |
| Aadhaar | 12 digits                  | `/^\d{12}$/`                |
| ABHA    | 14 digits                  | `/^\d{14}$/`                |
| PAN     | AAAAA0000A                 | `/^[A-Z]{5}[0-9]{4}[A-Z]$/` |
| GST     | 22AAAAA0000A1Z5            | Complex regex               |
| Pincode | 6 digits                   | `/^\d{6}$/`                 |

### Billing

- GST compliance (CGST, SGST, IGST)
- HSN codes for medical services
- E-invoicing support
- Government scheme integration (Ayushman Bharat)

## Database Access

### Always Use Hospital Context

```typescript
// ✅ Correct
import { getHospitalTenantContext } from "@healthai/database";

const { db } = await getHospitalTenantContext(tenantId);
const patients = await db.patient.findMany({ where: { tenantId } });

// ❌ Wrong - Never use direct Prisma client
import { PrismaClient } from "@prisma/client";
```

### Always Filter by Tenant

```typescript
// ✅ Correct - Always include tenantId
const patient = await db.patient.findUnique({
  where: { id, tenantId },
});

// ❌ Wrong - Missing tenant filter
const patient = await db.patient.findUnique({
  where: { id },
});
```

## Error Handling

### Use Domain Errors

```typescript
// ✅ Correct
import { PatientError, PatientErrorCodes } from "./patient.errors";

throw new PatientError(
  PatientErrorCodes.NF_NOT_FOUND,
  `Patient with ID ${id} not found`,
);

// ❌ Wrong - Generic errors
throw new Error("Patient not found");
```

### Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "HOSP_PATIENT_NF_NOT_FOUND",
    "message": "Patient with ID xyz not found",
    "timestamp": "2026-02-04T10:30:00.000Z"
  }
}
```

## Data Fetching

### Use SWR for Client Components

```typescript
// ✅ Correct
import useSWR from 'swr'

const { data, error, isLoading } = useSWR('/api/v1/patients', fetcher)

// ❌ Wrong - useEffect + fetch
useEffect(() => {
  fetch('/api/v1/patients').then(...)
}, [])
```

### Use Server Components for Initial Data

```typescript
// ✅ Correct - Server component
export default async function PatientsPage() {
  const session = await getServerSession();
  // Render with Suspense
}

// ❌ Wrong - Client component for page
("use client");
export default function PatientsPage() {
  // ...
}
```

## Form Handling

### Use react-hook-form + Zod

```typescript
// ✅ Correct
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { patientSchema } from "./patient.contract";

const form = useForm({
  resolver: zodResolver(patientSchema),
});

// ❌ Wrong - Manual state management
const [firstName, setFirstName] = useState("");
const [lastName, setLastName] = useState("");
```

## UI Components

### Use @healthai/ui

```typescript
// ✅ Correct
import { Button, Card, Input } from "@healthai/ui";

// ❌ Wrong - Custom components
import { Button } from "./components/button";
```

## Testing

### Unit Tests for Services

```typescript
// File: {domain}.service.test.ts
describe("PatientService", () => {
  describe("create", () => {
    it("should create a patient with valid data", async () => {
      // ...
    });

    it("should throw error for duplicate phone", async () => {
      // ...
    });
  });
});
```

### Integration Tests for API Routes

```typescript
// File: patients.test.ts
describe("POST /api/v1/patients", () => {
  it("should create a patient", async () => {
    // ...
  });

  it("should return 400 for invalid phone", async () => {
    // ...
  });
});
```

## Development Workflow

1. **Check DB Schema First** - Verify Prisma models exist and have required fields
2. **Define Contract** - Create schema and types
3. **Create Repository** - Data access layer
4. **Create Service** - Business logic
5. **Create API Route** - HTTP handler
6. **Create UI Components** - Presentation
7. **Write Tests** - Unit and integration

### Pre-Implementation Checklist

Before writing ANY code for a domain:

1. **Read the Prisma schema** - `packages/database/prisma/hospital/schema/`
2. **Verify model exists** - If not, create it first
3. **Check all required fields** - Add missing fields before coding
4. **Understand relationships** - Know what other models it connects to
5. **Run migrations** - `npm run db:generate && npm run db:push`

```bash
# Always check schema before implementing
cat packages/database/prisma/hospital/schema/{domain}.prisma

# If schema changes needed
# 1. Edit the .prisma file
# 2. Run: npm run db:generate && npm run db:push
```

### Using the Domain Generator

The generator creates all boilerplate code for a domain:

```bash
# Navigate to hospital app
cd apps/hospital

# Generate domain (reads Prisma schema automatically)
npx ts-node scripts/generate-domain.ts <domain-name>
npx ts-node scripts/generate-domain.ts <domain-name> --schema=ModelName

# Examples
npx ts-node scripts/generate-domain.ts department --schema=Department
npx ts-node scripts/generate-domain.ts staff-member --schema=StaffMember
```

**Generated Structure:**

```
apps/hospital/
├── services/{domain}/
│   ├── {domain}.contract.ts
│   ├── {domain}.errors.ts
│   ├── {domain}.repository.ts
│   ├── {domain}.service.ts
│   └── index.ts
├── app/api/v1/{domain}/
│   ├── route.ts
│   └── [id]/route.ts
├── components/{domain}/
│   ├── {domain}-list.tsx
│   └── {domain}-form.tsx
└── lib/hooks/
    └── use-{domain}.ts
```

### Post-Generation Steps

1. Review generated files and customize
2. Add security patterns (rate limiting, RBAC, audit logging)
3. Update `apps/hospital/services/index.ts` to export new domain
4. Write tests
5. Add to navigation

## Security Requirements

### Compliance Frameworks

This portal MUST comply with:

- **DISHA** - Digital Information Security in Healthcare Act (audit logging, access control)
- **DPDP Act 2023** - Digital Personal Data Protection Act (consent, data retention, right to erasure)
- **UIDAI Guidelines** - Aadhaar must be encrypted at rest, masked in display
- **OWASP Top 10** - XSS, injection, security headers

### Mandatory Security Patterns

All code MUST implement these security patterns:

1. **Audit Logging** - Log all PHI/PII access
2. **Field Encryption** - Encrypt Aadhaar, ABHA at rest
3. **RBAC** - Check permissions before resource access
4. **Rate Limiting** - Apply to all API endpoints
5. **Input Sanitization** - Sanitize all user input
6. **Consent Checking** - Verify consent before data sharing

### Security Templates

Use templates from `.kiro/templates/hospital/security/`:

| Template                       | When to Use                   |
| ------------------------------ | ----------------------------- |
| `audit-logger.template.ts`     | Every PHI/PII read/write      |
| `field-encryption.template.ts` | Storing Aadhaar, ABHA, PAN    |
| `rbac.template.ts`             | Before accessing any resource |
| `rate-limiter.template.ts`     | All API routes                |
| `consent-manager.template.ts`  | Before sharing patient data   |
| `input-sanitizer.template.ts`  | All user input                |
| `security-headers.template.ts` | next.config.ts                |

### Sensitive Data Handling

```typescript
// ✅ Correct - Encrypt before storing
import { encryptAadhaar } from "@healthai/services/hospital/infrastructure";

const { encrypted, blindIndex, maskedDisplay } = await encryptAadhaar(aadhaar);
await db.patient.create({
  data: {
    aadhaarEncrypted: encrypted,
    aadhaarIndex: blindIndex, // For searching
    aadhaarMasked: maskedDisplay, // For display (XXXX-XXXX-1234)
  },
});

// ❌ Wrong - Storing plaintext
await db.patient.create({ data: { aadhaar } });
```

### Data Masking in Logs

```typescript
// ✅ Correct - Use DataMasker
import { DataMasker } from "@healthai/services/hospital/infrastructure";
console.log("Patient:", DataMasker.phone(patient.phone));

// ❌ Wrong - Raw PII in logs
console.log("Patient:", patient.phone);
```

### Error Messages

```typescript
// ✅ Correct - No PII in errors
throw new PatientError(PatientErrorCodes.NF_NOT_FOUND, "Patient not found");

// ❌ Wrong - PII in error message
throw new Error(`Patient with phone ${phone} not found`);
```

## Theme System

### Available Themes

| Theme          | Primary Color  | Best For                 |
| -------------- | -------------- | ------------------------ |
| Clinical Light | Blue #1E40AF   | Day shifts, default      |
| Clinical Dark  | Blue #3B82F6   | Night shifts (8PM-6AM)   |
| Futuristic     | Cyan #06B6D4   | Modern hospitals         |
| High Contrast  | Yellow #FACC15 | Accessibility (WCAG AAA) |

### Font Size Options

| Size        | Base | Use Case                   |
| ----------- | ---- | -------------------------- |
| Small       | 14px | Dense information display  |
| Medium      | 16px | Default, balanced          |
| Large       | 18px | Improved readability       |
| Extra Large | 20px | Accessibility, older users |

### Theme Implementation

```typescript
// ✅ Correct - Use ThemeProvider
import { ThemeProvider, useTheme } from '@/components/theme'

// In layout.tsx
<ThemeProvider userId={session?.user?.id}>
  {children}
</ThemeProvider>

// In components
const { theme, setMode, setFontSize } = useTheme()
```

### User Preferences Storage

Theme preferences are stored in the `UserPreferences` model:

- `themeMode` - clinical-light, clinical-dark, futuristic, high-contrast
- `fontSize` - small, medium, large, extra-large
- `density` - compact, comfortable, spacious
- `reducedMotion` - boolean for accessibility

## Navigation Architecture

### Module-Based Navigation

Replace traditional sidebar with:

1. **Top Module Bar** - 8 main modules
2. **Context Sidebar** - 5-8 items per module
3. **Command Palette** - ⌘K for quick access

### Module Structure

| Module    | Context Items                                                           |
| --------- | ----------------------------------------------------------------------- |
| Dashboard | Overview, Today's Summary, Alerts, Quick Actions                        |
| Patients  | All, Registration, Search, Recent, Appointments, Documents              |
| OPD       | Queue, Appointments, Walk-ins, Consultations, Prescriptions, Follow-ups |
| IPD       | Wards, Admissions, Beds, Discharges, Nursing, Diet                      |
| Emergency | Triage, Critical, Trauma, Ambulance, Resus Bay                          |
| Billing   | Invoices, Payments, Insurance, Estimates, Refunds, GST                  |
| Reports   | Daily, Revenue, Patients, Department, Custom                            |
| Settings  | Hospital, Users, Departments, Services, Integrations, Theme             |

### Navigation Benefits

- 14 items visible max (vs 30+ in grouped sidebar)
- 60% reduction in cognitive load
- 1-2 clicks to navigate (vs 2-3)
- Command palette for power users
- Mobile: Bottom tabs + swipe context

## Code Review Checklist

- [ ] Uses correct template
- [ ] File under size limit
- [ ] Tenant isolation enforced
- [ ] Domain errors used
- [ ] India-specific validation
- [ ] SWR for data fetching
- [ ] react-hook-form for forms
- [ ] @healthai/ui components
- [ ] TypeScript strict mode
- [ ] Tests written
- [ ] **Audit logging implemented**
- [ ] **Sensitive fields encrypted**
- [ ] **RBAC permissions checked**
- [ ] **Rate limiting applied**
- [ ] **Input sanitized**
- [ ] **No PII in logs/errors**
- [ ] **Theme-aware components**
- [ ] **Module-based navigation used**
