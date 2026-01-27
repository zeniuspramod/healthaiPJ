# HealthAI Platform - Knowledge Base

> **Last Updated:** December 26, 2025  
> **Purpose:** Comprehensive knowledge base for Agent Manager to maintain context about the HealthAI platform across all conversations.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Project Structure](#project-structure)
3. [Database Architecture](#database-architecture)
4. [Deployment Models](#deployment-models)
5. [Authentication & Authorization](#authentication--authorization)
6. [Shared Services](#shared-services)
7. [Portal-Specific Details](#portal-specific-details)
8. [Naming Conventions](#naming-conventions)
9. [Development Workflows](#development-workflows)
10. [Key Technologies](#key-technologies)

---

## Project Overview

**HealthAI** is a comprehensive, multi-tenant SaaS hospital management system designed to serve multiple healthcare organizations (hospitals, clinics, diagnostic centers) through a centralized platform.

### Core Objectives
- **Multi-Tenancy:** Support both shared and isolated database deployments
- **Scalability:** Handle small clinics to large hospital networks
- **Modularity:** License-based feature activation
- **Compliance:** HIPAA/GDPR ready with audit logging
- **Global Reach:** Multi-currency, multi-timezone, multi-language support

### Current State
- **Architecture:** TurboRepo monorepo with 3 Next.js applications and 7 shared packages
- **Database:** PostgreSQL with split Prisma schemas (management + application)
- **Deployment:** Hybrid model supporting both shared and isolated databases
- **Authentication:** NextAuth.js with subdomain-based tenant resolution
- **Status:** Production-ready with active development

---

## Project Structure

### Workspace Organization

```
healthai-platform/
├── apps/
│   ├── super-admin/          # Port 3000 - Platform management
│   ├── tenant/               # Port 3001 - Hospital operations
│   └── patient/              # Port 3002 - Patient portal
├── packages/
│   ├── database/             # Prisma schemas & clients
│   ├── services/             # Shared business logic
│   ├── ui/                   # Shared UI components (shadcn/ui)
│   ├── integrations/         # Third-party integrations
│   ├── tsconfig/             # Shared TypeScript configs
│   └── eslint-config/        # Shared ESLint configs
├── documentation/            # Architecture & design docs
├── scripts/                  # Utility scripts
└── turbo.json               # TurboRepo configuration
```

### Package Manager
- **NPM Workspaces** with **TurboRepo** for build orchestration
- Package manager: `npm@10.2.4`

### Key Scripts
```bash
# Development
npm run dev              # Start all apps in dev mode
turbo run dev            # TurboRepo parallel dev

# Building
npm run build            # Build all apps
turbo run build          # TurboRepo parallel build

# Database
cd packages/database
npm run db:generate      # Generate both Prisma clients
npm run db:push:management    # Push management schema
npm run db:push:application   # Push application schema
```

---

## Database Architecture

### Split Schema Approach

HealthAI uses **two separate Prisma schemas** to cleanly separate control plane from data plane:

#### 1. Management Schema (`schema.management.prisma`)
**Purpose:** Control plane - platform-level configuration  
**Database:** `MANAGEMENT_DATABASE_URL` (typically shared across all tenants)  
**Generated Client:** `@healthai/management-client`

**Key Models:**
- `Tenant` - Tenant registration and configuration
- `TenantConfig` - Cached tenant settings
- `SuperAdmin` - Platform administrators
- `Subscription` & `SubscriptionPlan` - Billing and licensing
- `LicenseType` & `SubscriptionLicense` - Feature licensing
- `IntegrationTemplate` & `IntegrationAssignment` - Integration management
- `DatabaseInstance` - Isolated database tracking
- `AuditLog` - Platform-level audit trail
- `PlatformInvoice` - Platform billing
- `MessagingProviderConfig` - Tenant-specific messaging configs

**Important Fields:**
- `Tenant.deploymentModel`: `'shared' | 'isolated'`
- `Tenant.subdomain`: Unique subdomain for tenant routing
- `Tenant.orgCode`: Optional global organization code
- `Tenant.databaseHost/Port/Name/Username/Password`: Encrypted credentials for isolated deployments
- `TenantConfig.cachedLicenses`: Cached license data (JSON)
- `TenantConfig.cachedIntegrations`: Cached integration configs (JSON)

#### 2. Application Schema (`schema.application.prisma`)
**Purpose:** Data plane - operational data  
**Database:** `DATABASE_URL` (shared) OR tenant-specific isolated database  
**Generated Client:** `@healthai/application-client`

**Key Models:**
- `TenantConfig` - Replicated for local access
- `User` - Staff and patient users
- `Patient` - Patient demographics and records
- `Appointment` - Scheduling
- `MedicalRecord` - Clinical documentation
- `LabTest`, `LabPackage`, `LabOrder`, `LabResult` - Laboratory workflows
- `Invoice`, `Payment` - Billing
- `Admission`, `Bed`, `Ward` - Inpatient management
- `TelehealthSession` - Telehealth integration
- `ReferringProvider`, `CommissionRule`, `CommissionLedger` - Referral management

**Important Fields:**
- All models have `tenantId` for shared database isolation
- `Patient.mrn`: Medical Record Number (unique)
- `Patient.abhaId`: Indian healthcare standard
- `User.role`: `'admin' | 'doctor' | 'nurse' | 'receptionist' | 'patient' | 'surgeon'`
- `User.patientId`: Links staff user to patient record (for patient portal access)

### Database Clients

```typescript
// Import clients
import { managementDb, applicationDb, ManagementTypes, ApplicationTypes } from '@healthai/database'

// Management DB (always shared)
const tenant = await managementDb.tenant.findUnique({ where: { id: tenantId } })

// Application DB (context-aware)
const patients = await applicationDb.patient.findMany({ where: { tenantId } })
```

### Tenant Isolation

**Shared Database:**
- All queries MUST include `where: { tenantId }`
- Application-level isolation enforced by code
- Cost-effective for small/medium tenants

**Isolated Database:**
- Dedicated PostgreSQL database per tenant
- Physical isolation at database level
- Connection string encrypted in `Tenant.dedicatedDatabaseUrl`
- No `tenantId` filtering required (entire DB belongs to one tenant)

---

## Deployment Models

### Overview

HealthAI supports **two deployment models** controlled by `Tenant.deploymentModel`:

| Model | Use Case | Isolation | Cost | Performance |
|-------|----------|-----------|------|-------------|
| **Shared** | Small/medium clinics | Application-level | Low | Standard |
| **Isolated** | Large hospitals, compliance | Physical database | High | High |

### Shared Deployment

**Configuration:**
```typescript
{
  deploymentModel: 'shared',
  databaseUrl: null  // Uses process.env.DATABASE_URL
}
```

**Characteristics:**
- Multiple tenants share one PostgreSQL database
- All queries filtered by `tenantId`
- Connection pooling shared across tenants
- Managed by `applicationDb` client

**Provisioning:**
- No special provisioning needed
- Tenant data created via standard Prisma operations

### Isolated Deployment

**Configuration:**
```typescript
{
  deploymentModel: 'isolated',
  databaseHost: 'db.example.com',
  databasePort: 5432,
  databaseName: 'tenant_abc123',
  databaseUsername: 'user_abc123',
  databasePassword: '<encrypted>',  // Encrypted via DatabaseEncryptionService
  dedicatedDatabaseUrl: '<encrypted connection string>'
}
```

**Characteristics:**
- Dedicated PostgreSQL database per tenant
- No `tenantId` filtering required
- Isolated connection pool
- Supports data residency requirements

**Provisioning Process:**
1. Super Admin triggers provisioning via `DatabaseIsolationService.provisionDedicatedDatabase(tenantId)`
2. Service creates:
   - New PostgreSQL database: `tenant_{tenantId}`
   - New database user: `user_{tenantId_prefix}`
   - Encrypted credentials stored in `Tenant` record
3. Migrations run via `runMigrationsOnDatabase()` using `schema.application.prisma`
4. `DatabaseInstance` record created with status `'active'`
5. `TenantConfig` synced to isolated database

**Key Service:**
```typescript
import { DatabaseIsolationService } from '@healthai/services'

// Provision
await DatabaseIsolationService.provisionDedicatedDatabase(tenantId)

// Cleanup
await DatabaseIsolationService.cleanupDedicatedDatabase(tenantId)

// Get connection
const connection = await DatabaseIsolationService.getTenantDatabaseConnection(tenantId)
```

---

## Authentication & Authorization

### Authentication Architecture

**Framework:** NextAuth.js (v4 for Tenant, v5-beta for Super Admin & Patient)

### Super Admin Portal

**Location:** `apps/super-admin/lib/auth.ts`  
**Strategy:** Credentials-based with management database  
**User Model:** `SuperAdmin` (from management schema)

**Key Features:**
- No multi-tenancy (single admin portal)
- Role-based access control
- API key authentication for tenant portals

**Session Structure:**
```typescript
{
  user: {
    id: string
    email: string
    name: string
    role: 'super_admin'
  }
}
```

### Tenant Portal

**Location:** `apps/tenant/auth.ts`  
**Strategy:** Subdomain-based multi-tenant authentication  
**User Model:** `User` (from application schema)

**Authentication Flow:**

1. **Subdomain Resolution**
   ```typescript
   // Extract subdomain from host header
   const subdomain = getTenantFromHost(req.headers.host)
   // e.g., "apollo-mumbai.healthai.com" → "apollo-mumbai"
   ```

2. **Tenant Lookup**
   ```typescript
   // Fetch tenant ID from Super Admin API
   const tenantId = await getTenantIdBySubdomain(subdomain)
   
   // Fetch tenant configuration
   const tenantConfig = await getTenantConfig(tenantId)
   // Returns: { tenantId, tenantName, deploymentModel, databaseUrl, type }
   ```

3. **Database Client Selection**
   ```typescript
   if (tenantConfig.deploymentModel === 'isolated') {
     prisma = new ApplicationClient({ datasources: { db: { url: tenantConfig.databaseUrl } } })
   } else {
     prisma = new ApplicationClient({ datasources: { db: { url: process.env.DATABASE_URL } } })
   }
   ```

4. **User Authentication**
   ```typescript
   const user = await prisma.user.findUnique({ where: { email } })
   
   // Verify password
   const isValid = await bcrypt.compare(password, user.password)
   
   // Exclude patients (they use Patient Portal)
   if (user.role === 'patient') throw new Error('Use Patient Portal')
   
   // For shared deployments, verify tenantId match
   if (tenantConfig.deploymentModel === 'shared' && user.tenantId !== tenantConfig.tenantId) {
     throw new Error('User does not belong to this tenant')
   }
   ```

5. **License Loading**
   ```typescript
   // Fetch active licenses from management DB
   const licenses = await managementDb.subscriptionLicense.findMany({
     where: {
       subscription: { tenantId, status: 'active' },
       isActive: true
     },
     include: { licenseType: true }
   })
   ```

6. **Session Creation**
   ```typescript
   return {
     id: user.id,
     email: user.email,
     role: user.role,
     tenantId: tenantConfig.tenantId,
     subdomain: subdomain,
     tenantType: tenantConfig.type,
     licenses: licenses.map(l => l.licenseType.key),
     portal: 'tenant'
   }
   ```

**Session Structure:**
```typescript
{
  user: {
    id: string
    email: string
    firstName: string
    lastName: string
    role: 'admin' | 'doctor' | 'nurse' | 'receptionist' | 'surgeon'
    tenantId: string
    subdomain: string
    tenantType: 'hospital' | 'clinic' | 'diagnostic_center'
    licenses: string[]  // e.g., ['laboratory', 'inpatient', 'telehealth']
    portal: 'tenant'
  }
}
```

**Tenant Config Caching:**
- 5-minute TTL in-memory cache
- Reduces API calls to Super Admin portal

### Patient Portal

**Location:** `apps/patient/auth.ts`  
**Strategy:** Subdomain-based with patient-specific authentication  
**User Model:** `User` with `role: 'patient'` and linked `Patient` record

**Key Differences from Tenant Portal:**
- Only allows `role: 'patient'`
- Links to `Patient` record via `User.patientId`
- Simplified feature set (no admin capabilities)

### Role-Based Access Control (RBAC)

**Roles:**
- **Super Admin:** Platform management (Super Admin portal only)
- **Admin:** Tenant administration (full access within tenant)
- **Doctor:** Clinical workflows, prescriptions, medical records
- **Nurse:** Patient care, vital signs, medication administration
- **Receptionist:** Appointments, check-in, billing
- **Surgeon:** Surgical workflows, OR scheduling
- **Patient:** Personal health records, appointments, telehealth (Patient portal only)

**License-Based Features:**
```typescript
// Check if tenant has a license
const hasLaboratory = session.user.licenses.includes('laboratory')
const hasInpatient = session.user.licenses.includes('inpatient')
const hasTelehealth = session.user.licenses.includes('telehealth')
```

---

## Shared Services

### Package: `@healthai/services`

**Location:** `packages/services/src/`  
**Purpose:** Shared business logic across all portals

### Infrastructure Services

#### DatabaseIsolationService
**File:** `infrastructure/database-isolation-service.ts`

**Key Methods:**
```typescript
// Provision isolated database
await DatabaseIsolationService.provisionDedicatedDatabase(tenantId)

// Cleanup isolated database
await DatabaseIsolationService.cleanupDedicatedDatabase(tenantId)

// Get tenant connection
const connection = await DatabaseIsolationService.getTenantDatabaseConnection(tenantId)

// Repair provisioning (re-run migrations)
await DatabaseIsolationService.repairProvisioning(tenantId)
```

**Features:**
- Automatic database creation with unique credentials
- Migration execution via Prisma CLI
- Hard reset capability for corrupted databases
- Safety checks (only resets `tenant_*` databases)

#### DatabaseEncryptionService
**File:** `infrastructure/database-encryption-service.ts`

**Purpose:** Encrypt/decrypt database credentials

```typescript
// Encrypt config
const encrypted = DatabaseEncryptionService.encryptConfig({
  host, port, database, username, password, ssl
})

// Decrypt config
const config = DatabaseEncryptionService.decryptConfig(encrypted)

// Serialize for storage
const serialized = DatabaseEncryptionService.serialize(encrypted)
```

#### DatabaseConfigurationService
**File:** `infrastructure/database-configuration-service.ts`

**Purpose:** Manage tenant database configurations

### Platform Services

#### TenantService
**File:** `platform/tenant-service.ts`

**Key Methods:**
```typescript
// Create tenant
await TenantService.createTenant(data)

// Update tenant
await TenantService.updateTenant(tenantId, data)

// Get tenant by subdomain
const tenant = await TenantService.getTenantBySubdomain(subdomain)

// Sync licenses
await TenantService.syncLicenses(tenantId)
```

#### LicenseValidationService
**File:** `platform/license-validation-service.ts`

**Purpose:** Validate feature access based on licenses

```typescript
// Check license
const hasAccess = await LicenseValidationService.validateLicense(
  tenantId,
  'laboratory'
)

// Get active licenses
const licenses = await LicenseValidationService.getActiveLicenses(tenantId)
```

#### TenantConfigService
**File:** `platform/tenant-config-service.ts`

**Purpose:** Manage tenant configuration caching

```typescript
// Get config
const config = await TenantConfigService.getTenantConfig(tenantId)

// Sync config to isolated DB
await TenantConfigService.syncTenantConfig(tenantId)

// Refresh cache
await TenantConfigService.refreshCache(tenantId)
```

#### CleanupOrchestrationService
**File:** `platform/cleanup-orchestration-service.ts`

**Purpose:** Orchestrate tenant cleanup (data + database)

```typescript
// Full cleanup
await CleanupOrchestrationService.cleanupTenant(tenantId, {
  deleteData: true,
  deleteDatabaseInstance: true
})
```

#### BillingService (Platform)
**File:** `platform/billing-service.ts`

**Purpose:** Platform-level billing (invoicing tenants)

```typescript
// Get billable tenants
const tenants = await PlatformBillingService.getBillableTenants()

// Generate invoice
await PlatformBillingService.generateInvoice(tenantId, billingPeriod)
```

### Application Services

#### PatientService
**File:** `patient-service.ts`

```typescript
// Create patient
await PatientService.createPatient(tenantId, data)

// Get patient by MRN
const patient = await PatientService.getPatientByMRN(tenantId, mrn)

// Update patient
await PatientService.updatePatient(tenantId, patientId, data)
```

#### AppointmentService
**File:** `appointment-service.ts`

```typescript
// Create appointment
await AppointmentService.createAppointment(tenantId, data)

// Get doctor availability
const slots = await AppointmentService.getDoctorAvailability(tenantId, doctorId, date)

// Send reminders
await AppointmentService.sendReminders(tenantId)
```

#### TelehealthService
**File:** `telehealth-service.ts`

**Integration:** Daily.co

```typescript
// Create telehealth room
const session = await TelehealthService.createSession(appointmentId)

// Get meeting token
const token = await TelehealthService.getMeetingToken(sessionId, userId)

// End session
await TelehealthService.endSession(sessionId)
```

### Integration Services

**Location:** `packages/services/src/integrations/`

**Adapters:**
- `adapters/daily-adapter.ts` - Daily.co telehealth
- `adapters/resend-adapter.ts` - Email via Resend
- `adapters/gupshup-adapter.ts` - WhatsApp messaging
- `adapters/gemini-adapter.ts` - Google Gemini AI

**Configuration Service:**
```typescript
import { IntegrationConfigurationService } from '@healthai/services'

// Get integration config
const config = await IntegrationConfigurationService.getIntegrationConfig(
  tenantId,
  'daily'
)

// Test integration
await IntegrationConfigurationService.testIntegration(tenantId, 'daily')
```

---

## Portal-Specific Details

### Super Admin Portal

**Port:** 3000  
**Purpose:** Platform management and tenant administration  
**URL:** `http://localhost:3000` (dev)

**Key Features:**
- Tenant CRUD operations
- Subscription and license management
- Integration template management
- Database provisioning (isolated deployments)
- Platform billing and invoicing
- Audit log viewing
- Super admin user management

**Tech Stack:**
- Next.js 16.0.8
- NextAuth.js v5-beta
- Radix UI components
- Recharts for analytics
- SWR for data fetching

**Key Pages:**
- `/tenants` - Tenant management
- `/tenants/[id]` - Tenant details
- `/tenants/[id]/database` - Database configuration
- `/subscriptions` - Subscription management
- `/integrations` - Integration templates
- `/finance` - Platform billing
- `/audit-logs` - Audit trail

### Tenant Portal

**Port:** 3001  
**Purpose:** Hospital/clinic operations  
**URL:** `http://{subdomain}.localhost:3001` (dev)

**Key Features:**
- Patient management
- Appointment scheduling
- Medical records
- Laboratory workflows (walk-in check-in, test ordering, results)
- Inpatient management (admissions, beds, wards)
- Outpatient management
- Billing and invoicing
- Staff management
- Telehealth sessions
- Referral management with commission tracking

**Tech Stack:**
- Next.js 16.0.8
- NextAuth.js v4
- Radix UI components
- Daily.co for telehealth
- SWR for data fetching
- React Hook Form + Zod validation

**Key Pages:**
- `/dashboard` - Overview and metrics
- `/dashboard/patients` - Patient list
- `/dashboard/appointments` - Appointment calendar
- `/dashboard/laboratory` - Lab workflows
- `/dashboard/inpatient` - Inpatient management
- `/dashboard/billing` - Invoicing and payments
- `/dashboard/staff` - Staff management
- `/dashboard/settings` - Tenant settings

**Subdomain Routing:**
- Middleware extracts subdomain from host header
- Fetches tenant config from Super Admin API
- Routes to appropriate database (shared or isolated)

### Patient Portal

**Port:** 3002  
**Purpose:** Patient self-service  
**URL:** `http://{subdomain}.localhost:3002` (dev)

**Key Features:**
- View medical records
- Book appointments
- Telehealth consultations
- View lab results
- View invoices and payment history
- Update personal information
- Consent management

**Tech Stack:**
- Next.js 16.0.8
- NextAuth.js v5-beta
- Radix UI components
- Daily.co for telehealth
- SWR for data fetching

**Key Pages:**
- `/dashboard` - Patient overview
- `/appointments` - Appointment booking
- `/medical-records` - Health records
- `/lab-results` - Test results
- `/telehealth` - Video consultations
- `/billing` - Invoices and payments

---

## Naming Conventions

### File Naming

**Components:**
- React components: `PascalCase.tsx` (e.g., `PatientForm.tsx`)
- Page components: `page.tsx` (Next.js App Router)
- Layout components: `layout.tsx`

**Services:**
- Service files: `kebab-case-service.ts` (e.g., `patient-service.ts`)
- Utility files: `kebab-case.ts` (e.g., `mrn-generator.ts`)

**API Routes:**
- Next.js API routes: `route.ts` in appropriate folder structure
- Example: `apps/tenant/app/api/patients/route.ts`

### Database Naming

**Tables:**
- Snake case with descriptive names
- Example: `patients`, `medical_records`, `subscription_licenses`

**Fields:**
- Camel case in Prisma schema
- Example: `firstName`, `tenantId`, `deploymentModel`

**Indexes:**
- Automatically named by Prisma
- Custom indexes use `@@index([field1, field2])`

### Code Naming

**Variables:**
- Camel case: `const tenantConfig = ...`
- Constants: `UPPER_SNAKE_CASE` (e.g., `const MAX_RETRIES = 3`)

**Functions:**
- Camel case: `function getTenantConfig() { ... }`
- Async functions: Prefix with action verb (e.g., `async function fetchPatient()`)

**Types/Interfaces:**
- Pascal case: `interface TenantConfig { ... }`
- Type aliases: `type DeploymentModel = 'shared' | 'isolated'`

**Enums:**
- Pascal case for enum name, UPPER_SNAKE_CASE for values
```typescript
enum UserRole {
  ADMIN = 'admin',
  DOCTOR = 'doctor',
  NURSE = 'nurse'
}
```

### API Conventions

**REST Endpoints:**
- Plural nouns: `/api/patients`, `/api/appointments`
- Resource IDs: `/api/patients/[id]`
- Actions: `/api/patients/[id]/discharge`

**Query Parameters:**
- Camel case: `?tenantId=abc&startDate=2024-01-01`

**Request/Response Bodies:**
- Camel case JSON keys
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "tenantId": "abc123"
}
```

---

## Development Workflows

### Starting Development

```bash
# Install dependencies
npm install

# Generate Prisma clients
cd packages/database
npm run db:generate

# Start all apps
cd ../..
npm run dev

# Or start specific app
cd apps/super-admin && npm run dev  # Port 3000
cd apps/tenant && npm run dev       # Port 3001
cd apps/patient && npm run dev      # Port 3002
```

### Database Migrations

**Management Schema:**
```bash
cd packages/database
npm run db:push:management
```

**Application Schema:**
```bash
cd packages/database
npm run db:push:application
```

**Seed Data:**
```bash
cd apps/super-admin
npm run db:seed
```

### Testing Subdomain Routing (Development)

**Edit hosts file:**
```
# Windows: C:\Windows\System32\drivers\etc\hosts
# Mac/Linux: /etc/hosts

127.0.0.1 apollo-mumbai.localhost
127.0.0.1 fortis-bangalore.localhost
```

**Access:**
- Tenant Portal: `http://apollo-mumbai.localhost:3001`
- Patient Portal: `http://apollo-mumbai.localhost:3002`

### Adding a New Tenant

1. **Via Super Admin Portal:**
   - Navigate to `/tenants/new`
   - Fill in tenant details
   - Select deployment model
   - Choose subscription plan
   - Assign licenses

2. **Programmatically:**
```typescript
import { TenantService, DatabaseIsolationService } from '@healthai/services'

// Create tenant
const tenant = await TenantService.createTenant({
  name: 'Apollo Mumbai',
  subdomain: 'apollo-mumbai',
  type: 'hospital',
  deploymentModel: 'isolated',
  // ... other fields
})

// Provision isolated database (if needed)
if (tenant.deploymentModel === 'isolated') {
  await DatabaseIsolationService.provisionDedicatedDatabase(tenant.id)
}

// Sync tenant config
await TenantConfigService.syncTenantConfig(tenant.id)
```

### Adding a New Feature/Module

1. **Update License Types:**
   - Add new `LicenseType` in management database
   - Example: `{ key: 'pharmacy', name: 'Pharmacy Management' }`

2. **Update Subscription Plans:**
   - Link license to plans via `SubscriptionPlanLicense`

3. **Implement Feature:**
   - Add models to `schema.application.prisma` if needed
   - Create service in `packages/services/src/`
   - Add UI components in relevant portal
   - Add API routes

4. **License Check:**
```typescript
// In component or API route
const session = await auth()
if (!session.user.licenses.includes('pharmacy')) {
  throw new Error('Pharmacy module not licensed')
}
```

### Debugging Isolated Deployments

**Check Database Connection:**
```typescript
import { DatabaseIsolationService } from '@healthai/services'

const connection = await DatabaseIsolationService.getTenantDatabaseConnection(tenantId)
console.log('Connection type:', connection.type)
console.log('Requires tenant filter:', connection.requiresTenantFilter)
```

**Test Connection:**
```typescript
import { ApplicationClient } from '@healthai/database'

const prisma = new ApplicationClient({
  datasources: { db: { url: connection.connectionString } }
})

const count = await prisma.patient.count()
console.log('Patient count:', count)

await prisma.$disconnect()
```

**Repair Provisioning:**
```bash
# If migrations failed or database is corrupted
import { DatabaseIsolationService } from '@healthai/services'

await DatabaseIsolationService.repairProvisioning(tenantId)
```

---

## Key Technologies

### Core Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| **Next.js** | 16.0.8 | React framework for all portals |
| **React** | 19.2.1 | UI library |
| **TypeScript** | 5.x | Type safety |
| **Prisma** | 5.22.0 | ORM and database toolkit |
| **PostgreSQL** | 15+ | Primary database |
| **NextAuth.js** | v4 (Tenant), v5-beta (Super Admin, Patient) | Authentication |
| **TurboRepo** | 2.3.3 | Monorepo build system |

### UI Libraries

| Library | Purpose |
|---------|---------|
| **Radix UI** | Headless UI components |
| **shadcn/ui** | Pre-built component library |
| **Tailwind CSS** | Utility-first CSS |
| **Lucide React** | Icon library |
| **Recharts** | Data visualization |

### Third-Party Integrations

| Service | Purpose | Adapter |
|---------|---------|---------|
| **Daily.co** | Telehealth video | `daily-adapter.ts` |
| **Resend** | Email delivery | `resend-adapter.ts` |
| **Gupshup** | WhatsApp messaging | `gupshup-adapter.ts` |
| **Google Gemini** | AI capabilities | `gemini-adapter.ts` |

### Development Tools

| Tool | Purpose |
|------|---------|
| **Vitest** | Unit testing |
| **ESLint** | Code linting |
| **Prettier** | Code formatting |
| **SWR** | Data fetching and caching |
| **React Hook Form** | Form management |
| **Zod** | Schema validation |

---

## Important Patterns & Best Practices

### Always Include TenantId (Shared Deployments)

```typescript
// ✅ Correct
const patients = await prisma.patient.findMany({
  where: { tenantId }
})

// ❌ Wrong (in shared deployment)
const patients = await prisma.patient.findMany()
```

### Use Shared Services

```typescript
// ✅ Correct
import { PatientService } from '@healthai/services'
await PatientService.createPatient(tenantId, data)

// ❌ Wrong (duplicating logic)
const patient = await prisma.patient.create({ data: { ...data, tenantId } })
```

### Check Licenses Before Feature Access

```typescript
// ✅ Correct
const session = await auth()
if (!session.user.licenses.includes('laboratory')) {
  return new Response('Feature not licensed', { status: 403 })
}

// ❌ Wrong (no license check)
// Proceed with feature access
```

### Handle Both Deployment Models

```typescript
// ✅ Correct
const connection = await DatabaseIsolationService.getTenantDatabaseConnection(tenantId)
const prisma = new ApplicationClient({
  datasources: { db: { url: connection.connectionString } }
})

// Apply tenant filter only if shared
const where = connection.requiresTenantFilter 
  ? { tenantId } 
  : {}

const patients = await prisma.patient.findMany({ where })

// ❌ Wrong (assumes shared deployment)
const patients = await prisma.patient.findMany({ where: { tenantId } })
```

### Disconnect Prisma Clients

```typescript
// ✅ Correct
try {
  const result = await prisma.patient.findMany()
  return result
} finally {
  await prisma.$disconnect()
}

// ❌ Wrong (connection leak)
const result = await prisma.patient.findMany()
return result
```

---

## Common Use Cases

### Use Case 1: Shared Deployment (Small Clinic)

**Scenario:** "City Clinic" with 5 doctors, 200 patients

**Configuration:**
```typescript
{
  name: 'City Clinic',
  subdomain: 'city-clinic',
  type: 'clinic',
  deploymentModel: 'shared',
  subscriptionPlan: 'Basic',
  licenses: ['appointments', 'billing']
}
```

**Database:** Shared `DATABASE_URL`  
**Isolation:** Application-level via `tenantId`  
**Cost:** Low (shared infrastructure)

### Use Case 2: Isolated Deployment (Large Hospital)

**Scenario:** "Apollo Mumbai" with 200 doctors, 10,000 patients

**Configuration:**
```typescript
{
  name: 'Apollo Mumbai',
  subdomain: 'apollo-mumbai',
  type: 'hospital',
  deploymentModel: 'isolated',
  subscriptionPlan: 'Enterprise',
  licenses: ['appointments', 'inpatient', 'laboratory', 'telehealth', 'billing']
}
```

**Database:** Dedicated `tenant_apollo_mumbai`  
**Isolation:** Physical database  
**Cost:** High (dedicated infrastructure)  
**Benefits:** Data residency, compliance, performance

### Use Case 3: Diagnostic Center (Laboratory Focus)

**Scenario:** "PathLabs Bangalore" - diagnostic center only

**Configuration:**
```typescript
{
  name: 'PathLabs Bangalore',
  subdomain: 'pathlabs-bangalore',
  type: 'diagnostic_center',
  deploymentModel: 'shared',
  subscriptionPlan: 'Professional',
  licenses: ['laboratory', 'billing']
}
```

**Features:**
- Walk-in patient check-in
- Test/package selection
- Referral management with commission tracking
- Sample tracking
- Result entry and reporting
- WhatsApp/RCS notifications

---

## Environment Variables

### Super Admin Portal

```env
# Database
MANAGEMENT_DATABASE_URL=postgresql://user:pass@localhost:5432/healthai_super_admin

# Auth
NEXTAUTH_SECRET=<secret>
NEXTAUTH_URL=http://localhost:3000

# Database Provisioning
DB_ADMIN_USER=postgres
DB_ADMIN_PASSWORD=<admin_password>
DEDICATED_DB_HOST=localhost
DEDICATED_DB_PORT=5432

# Encryption
ENCRYPTION_KEY=<32-byte-hex-key>
```

### Tenant Portal

```env
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/healthai_tenant_patient
MANAGEMENT_DATABASE_URL=postgresql://user:pass@localhost:5432/healthai_super_admin

# Auth
NEXTAUTH_SECRET=<secret>
NEXTAUTH_URL=http://localhost:3001

# Super Admin API
SUPER_ADMIN_API_BASE_URL=http://localhost:3000/api
SUPER_ADMIN_API_KEY=<api_key>

# Integrations
DAILY_API_KEY=<daily_api_key>
RESEND_API_KEY=<resend_api_key>
GUPSHUP_API_KEY=<gupshup_api_key>
GEMINI_API_KEY=<gemini_api_key>
```

### Patient Portal

```env
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/healthai_tenant_patient

# Auth
NEXTAUTH_SECRET=<secret>
NEXTAUTH_URL=http://localhost:3002

# Super Admin API
SUPER_ADMIN_API_BASE_URL=http://localhost:3000/api
SUPER_ADMIN_API_KEY=<api_key>
```

---

## Troubleshooting

### Issue: "Tenant not found for subdomain"

**Cause:** Subdomain not registered or DNS not configured

**Solution:**
1. Check `Tenant.subdomain` in management database
2. Verify hosts file (development)
3. Check DNS records (production)

### Issue: "User does not belong to tenant"

**Cause:** User's `tenantId` doesn't match subdomain's tenant

**Solution:**
1. Verify user's `tenantId` in application database
2. Check tenant resolution logic
3. Ensure user was created for correct tenant

### Issue: "Missing DB configuration for isolated tenant"

**Cause:** Isolated database not provisioned or credentials missing

**Solution:**
```typescript
import { DatabaseIsolationService } from '@healthai/services'

// Check database instance
const tenant = await managementDb.tenant.findUnique({
  where: { id: tenantId },
  include: { databaseInstance: true }
})

if (!tenant.databaseInstance) {
  // Provision database
  await DatabaseIsolationService.provisionDedicatedDatabase(tenantId)
}
```

### Issue: "Prisma migration failed"

**Cause:** Database corruption or permission issues

**Solution:**
```typescript
// For isolated databases only
await DatabaseIsolationService.repairProvisioning(tenantId)
```

### Issue: "Feature not working despite license"

**Cause:** License cache not refreshed

**Solution:**
```typescript
import { TenantConfigService } from '@healthai/services'

// Refresh tenant config cache
await TenantConfigService.refreshCache(tenantId)

// Or sync from management DB
await TenantService.syncLicenses(tenantId)
```

---

## Future Roadmap

### Planned Features
- **Microservices Architecture:** Extract heavy services (AI, billing) into standalone services
- **Row-Level Security (RLS):** PostgreSQL RLS for defense-in-depth in shared deployments
- **Multi-Region Support:** Deploy isolated databases in specific AWS/Azure regions
- **API Gateway:** Centralized routing for microservices
- **Advanced Analytics:** Tenant-level and platform-level dashboards
- **Mobile Apps:** React Native apps for iOS/Android

### Migration Path
1. **Phase 1:** Current monorepo (✅ Complete)
2. **Phase 2:** Service extraction (e.g., `@healthai/billing-service`)
3. **Phase 3:** Microservices deployment (Docker + Kubernetes)
4. **Phase 4:** Multi-region infrastructure

---

## Quick Reference

### Import Paths

```typescript
// Database clients
import { managementDb, applicationDb } from '@healthai/database'
import { ManagementTypes, ApplicationTypes } from '@healthai/database'

// Services
import { 
  PatientService, 
  AppointmentService,
  TenantService,
  DatabaseIsolationService,
  LicenseValidationService
} from '@healthai/services'

// UI components
import { Button, Dialog, Input } from '@healthai/ui'

// Integrations
import { DailyAdapter, ResendAdapter } from '@healthai/services'
```

### Common Queries

```typescript
// Get tenant by subdomain
const tenant = await managementDb.tenant.findUnique({
  where: { subdomain: 'apollo-mumbai' }
})

// Get active licenses
const licenses = await managementDb.subscriptionLicense.findMany({
  where: {
    subscription: { tenantId, status: 'active' },
    isActive: true
  },
  include: { licenseType: true }
})

// Get patients (shared deployment)
const patients = await applicationDb.patient.findMany({
  where: { tenantId }
})

// Get patients (isolated deployment - no tenantId filter)
const patients = await applicationDb.patient.findMany()
```

---

**End of Knowledge Base**

> This document should be updated as the platform evolves. Last reviewed: December 26, 2025.
