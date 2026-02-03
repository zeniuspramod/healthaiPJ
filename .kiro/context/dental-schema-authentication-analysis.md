# Dental Schema Authentication Analysis

**Date:** 2026-02-02  
**Status:** CRITICAL FINDINGS - Schema Incompatibility Identified  
**Priority:** HIGH - Blocks Dental Tenant Creation

---

## Executive Summary

**CRITICAL ISSUE IDENTIFIED:** The dental schema is **NOT compatible** with the current administrator provisioning system. The dental schema is missing the `User` model entirely, which is required for administrator account creation.

**Impact:**

- ❌ Cannot create administrator accounts for dental tenants
- ❌ Cannot provision dental tenants from super-admin wizard
- ❌ Cannot authenticate dental portal users
- ❌ Blocks all dental portal development

**Root Cause:** The dental schema was designed with a different authentication model (`PatientPortalAccess`) focused on patient authentication, but lacks the staff/administrator authentication model (`User`) present in diagnostic and hospital schemas.

---

## Schema Comparison

### Diagnostic Schema (✅ Working)

```prisma
// TenantConfig Model
model TenantConfig {
  id                String @id @default(cuid())
  tenantId          String @unique
  tenantName        String
  deploymentModel   String
  superAdminApiUrl  String
  superAdminApiKey  String
  timezone          String
  workingHoursStart String
  workingHoursEnd   String
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  @@map("tenant_config")
}

// User Model (STAFF/ADMIN AUTHENTICATION)
model User {
  id       String @id @default(cuid())
  tenantId String

  // Authentication
  email String @unique

  // Personal
  firstName String
  lastName  String
  phone     String
  avatar    String?

  // Role & Status
  role     String // "admin", "doctor", "radiologist", "technician", "phlebotomist", "receptionist"
  isActive Boolean @default(true)

  // Professional Details (Staff-related)
  staffType      String? // Same as role for simplicity
  specialty      String? // "pediatrics", "radiology", "sonography", "pathology", "biochemistry"
  qualification  String?
  registrationNo String? // Medical council registration

  // Relations
  schedules     UserSchedule[]
  assignedSlots AppointmentSlot[]
  sessions      UserSession[] // Session management

  // Scheduling (Legacy)
  workingDays  Json?
  workingHours Json?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([tenantId])
  @@index([email])
  @@index([role])
  @@map("users")
}

// UserSession Model (SESSION MANAGEMENT)
model UserSession {
  id           String  @id @default(cuid())
  tenantId     String
  userId       String
  portal       String // 'diagnostic_center'
  sessionToken String  @unique
  refreshToken String? @unique

  // Metadata
  ipAddress         String?
  userAgent         String?
  deviceFingerprint String?

  // Status
  isActive      Boolean   @default(true)
  isRevoked     Boolean   @default(false)
  revokedAt     DateTime?
  revokedBy     String?
  revokedReason String?

  // Timestamps
  createdAt      DateTime @default(now())
  lastActivityAt DateTime @default(now())
  expiresAt      DateTime

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([tenantId])
  @@index([userId])
  @@index([sessionToken])
  @@map("user_sessions")
}
```

### Dental Schema (❌ Incompatible)

```prisma
// TenantConfiguration Model (NOTE: Different name!)
model TenantConfiguration {
  id                String @id @default(cuid())
  tenantId          String @unique
  tenantName        String
  // ... similar fields to TenantConfig

  @@map("tenant_configuration")
}

// ❌ NO User MODEL - MISSING!

// PatientPortalAccess Model (PATIENT AUTHENTICATION ONLY)
model PatientPortalAccess {
  id        String @id @default(cuid())
  patientId String @unique
  tenantId  String

  // Authentication (US-18.1)
  username      String  @unique
  passwordHash  String // Hashed password
  passwordSalt  String
  lastPasswordChange DateTime @default(now())

  // Two-Factor Authentication (US-18.2)
  twoFactorEnabled Boolean          @default(false)
  twoFactorMethod  TwoFactorMethod  @default(none)
  twoFactorSecret  String? // Encrypted TOTP secret
  backupCodes      Json? // Array of encrypted backup codes

  // Permissions (US-18.2)
  canViewRecords      Boolean @default(true)
  canDownloadRecords  Boolean @default(true)
  canShareRecords     Boolean @default(true)
  canBookAppointments Boolean @default(true)
  canCancelAppointments Boolean @default(true)
  canViewBilling      Boolean @default(true)
  canMakePayments     Boolean @default(true)

  // Session Management
  lastLoginDate DateTime?
  lastLoginIP   String?
  failedLoginAttempts Int @default(0)
  accountLocked Boolean @default(false)
  lockoutUntil  DateTime?

  // Status
  isActive Boolean @default(true)
  activationDate DateTime?
  deactivationDate DateTime?

  // Relationships
  recordShares   PatientRecordShare[]
  portalActivity PatientPortalActivity[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([tenantId])
  @@index([patientId])
  @@index([username])
  @@map("patient_portal_access")
}
```

---

## Critical Differences

### 1. Model Naming Inconsistency

| Schema     | Config Model Name     | Mapped Table Name      |
| ---------- | --------------------- | ---------------------- |
| Diagnostic | `TenantConfig`        | `tenant_config`        |
| Hospital   | `TenantConfig`        | `tenant_config`        |
| **Dental** | `TenantConfiguration` | `tenant_configuration` |

**Issue:** The `ensureTenantConfiguration()` method in `administrator-provisioning-service.ts` expects `TenantConfig` model, not `TenantConfiguration`.

### 2. Missing User Model

| Schema     | Staff/Admin Auth Model | Patient Auth Model       |
| ---------- | ---------------------- | ------------------------ |
| Diagnostic | ✅ `User`              | N/A                      |
| Hospital   | ✅ `User`              | N/A                      |
| **Dental** | ❌ **MISSING**         | ✅ `PatientPortalAccess` |

**Issue:** The dental schema has NO model for staff/administrator authentication. It only has `PatientPortalAccess` for patient authentication.

### 3. Authentication Architecture Mismatch

**Diagnostic/Hospital Pattern:**

```
AuthIdentity (Management DB)
    ↓
User (Tenant DB) ← Staff/Admin accounts
    ↓
UserSession (Tenant DB) ← Session management
```

**Dental Pattern (Current):**

```
AuthIdentity (Management DB)
    ↓
??? (NO User MODEL) ← ❌ MISSING
    ↓
PatientPortalAccess (Tenant DB) ← Patient accounts only
```

---

## How Administrator Provisioning Works

### Current Flow (Diagnostic/Hospital)

1. **Super-admin creates tenant** → Wizard collects admin details
2. **Tenant created in Management DB** → `Tenant` record
3. **Database provisioned** → Shared or isolated DB with schema
4. **TenantConfig created** → `ensureTenantConfiguration()` creates config record
5. **Administrator created** → `UserCreationService.createUser()`:
   - Creates `AuthIdentity` in Management DB
   - Creates `User` in Tenant DB (diagnostic or application)
   - Creates initial `UserSession`
6. **Welcome email sent** → Activation link with token
7. **Admin activates account** → Sets password, logs in

### What Happens with Dental (Current Schema)

1. ✅ Super-admin creates tenant → Works
2. ✅ Tenant created in Management DB → Works
3. ✅ Database provisioned → Works (once we add dental detection)
4. ❌ **TenantConfig creation FAILS** → Model name mismatch (`TenantConfiguration` vs `TenantConfig`)
5. ❌ **Administrator creation FAILS** → No `User` model exists in dental schema
6. ❌ **Cannot send welcome email** → No user created
7. ❌ **Cannot activate account** → No user to activate

---

## Code Analysis: Administrator Provisioning Service

### ensureTenantConfiguration Method

```typescript
private static async ensureTenantConfiguration(tenantId: string, tenantType: string): Promise<void> {
    if (tenantType === 'diagnostic_center') {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // ✅ Works: Diagnostic schema has TenantConfig model
        const exists = await db.tenantConfig.findUnique({
            where: { tenantId }
        })

        if (!exists) {
            await db.tenantConfig.create({ data: {...} })
        }
    } else {
        // Hospital/Clinic/Practice
        const { db } = await getTenantContext(tenantId)

        // ❌ FAILS for Dental: Dental schema has TenantConfiguration, not TenantConfig
        const exists = await db.tenantConfig.findUnique({
            where: { tenantId }
        })
    }
}
```

**Problem:** When `tenantType === 'clinic'` with specialty `'Dental'`, this code tries to access `db.tenantConfig` but the dental schema has `db.tenantConfiguration`.

### createAdministrator Method

```typescript
static async createAdministrator(
    tenantId: string,
    adminData: CreateAdministratorDto
): Promise<AdministratorResult> {
    // ... validation ...

    // Use UserCreationService for centralized Identity + Profile creation
    const { UserCreationService } = await import('../auth/user-creation-service')

    const portal = tenant.type === 'diagnostic_center' ? 'diagnostic' : 'tenant'

    // ❌ FAILS for Dental: UserCreationService tries to create User record
    // But dental schema has NO User model!
    const result = await UserCreationService.createUser({
        email: adminData.email,
        password: passwordToSet,
        firstName: adminData.firstName,
        lastName: adminData.lastName,
        role: adminData.role || 'admin',
        tenantId: tenantId,
        portal: portal, // Will be 'tenant' for dental
        phone: adminData.phone,
        staffType: staffType,
    })
}
```

**Problem:** `UserCreationService.createUser()` will try to create a `User` record in the dental database, but the model doesn't exist.

---

## Required Changes

### Option 1: Add User Model to Dental Schema (RECOMMENDED)

**Pros:**

- ✅ Maintains consistency with diagnostic/hospital schemas
- ✅ Works with existing administrator provisioning system
- ✅ No changes needed to service layer
- ✅ Supports staff authentication (dentists, hygienists, receptionists)
- ✅ Reuses proven authentication architecture

**Cons:**

- ⚠️ Requires dental schema migration
- ⚠️ Need to regenerate Prisma client

**Implementation:**

1. Add `User` model to `packages/database/prisma/dental/schema.prisma`
2. Add `UserSession` model for session management
3. Rename `TenantConfiguration` to `TenantConfig` for consistency
4. Run migration: `npx prisma migrate dev --schema=packages/database/prisma/dental/schema.prisma`
5. Regenerate client: `npm run db:generate`

### Option 2: Create Dental-Specific Provisioning (NOT RECOMMENDED)

**Pros:**

- ⚠️ Keeps dental schema "pure" (patient-focused)

**Cons:**

- ❌ Requires extensive service layer changes
- ❌ Duplicates authentication logic
- ❌ Breaks consistency with other portals
- ❌ More complex to maintain
- ❌ Violates DRY principle
- ❌ Higher risk of bugs

**Implementation:**

1. Create `DentalUserCreationService`
2. Create `DentalAdministratorProvisioningService`
3. Modify super-admin wizard to detect dental and use different service
4. Create separate authentication flow for dental
5. Maintain two parallel authentication systems

---

## Recommended Solution

### Add User Model to Dental Schema

```prisma
// packages/database/prisma/dental/schema.prisma

// RENAME: TenantConfiguration → TenantConfig
model TenantConfig {
  id                String @id @default(cuid())
  tenantId          String @unique
  tenantName        String
  deploymentModel   String
  superAdminApiUrl  String
  superAdminApiKey  String
  timezone          String
  workingHoursStart String
  workingHoursEnd   String
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  @@map("tenant_config") // Changed from tenant_configuration
}

// ADD: User Model (Staff/Admin Authentication)
model User {
  id       String @id @default(cuid())
  tenantId String

  // Authentication
  email String @unique

  // Personal
  firstName String
  lastName  String
  phone     String
  avatar    String?

  // Role & Status
  role     String // "admin", "dentist", "hygienist", "receptionist", "dental_assistant"
  isActive Boolean @default(true)

  // Professional Details (Dental Staff)
  staffType      String? // Same as role
  specialty      String? // "general_dentistry", "orthodontics", "periodontics", "endodontics", "oral_surgery"
  qualification  String?
  registrationNo String? // Dental council registration
  licenseNumber  String? // State dental license

  // Relations
  schedules     DentalUserSchedule[]
  assignedSlots DentalAppointmentSlot[]
  sessions      UserSession[]

  // Scheduling
  workingDays  Json?
  workingHours Json?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([tenantId])
  @@index([email])
  @@index([role])
  @@map("users")
}

// ADD: UserSession Model (Session Management)
model UserSession {
  id           String  @id @default(cuid())
  tenantId     String
  userId       String
  portal       String // 'dental'
  sessionToken String  @unique
  refreshToken String? @unique

  // Metadata
  ipAddress         String?
  userAgent         String?
  deviceFingerprint String?

  // Status
  isActive      Boolean   @default(true)
  isRevoked     Boolean   @default(false)
  revokedAt     DateTime?
  revokedBy     String?
  revokedReason String?

  // Timestamps
  createdAt      DateTime @default(now())
  lastActivityAt DateTime @default(now())
  expiresAt      DateTime

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([tenantId])
  @@index([userId])
  @@index([sessionToken])
  @@map("user_sessions")
}

// KEEP: PatientPortalAccess (Patient Authentication)
model PatientPortalAccess {
  // ... existing patient authentication model ...
}
```

### Service Layer Changes (Minimal)

```typescript
// packages/services/src/platform/administrator-provisioning-service.ts

private static async ensureTenantConfiguration(tenantId: string, tenantType: string): Promise<void> {
    if (tenantType === 'diagnostic_center') {
        const { db } = await getDiagnosticTenantContext(tenantId)
        // ... existing diagnostic logic ...
    } else if (tenantType === 'clinic') {
        // NEW: Check if dental specialty
        const tenant = await managementDb.tenant.findUnique({
            where: { id: tenantId },
            include: { specialties: true }
        })

        const isDental = tenant?.specialties.some(s => s.name === 'Dental')

        if (isDental) {
            // Use dental context
            const { getDentalTenantContext } = await import('@healthai/database')
            const { db } = await getDentalTenantContext(tenantId)

            const exists = await db.tenantConfig.findUnique({
                where: { tenantId }
            })

            if (!exists) {
                await db.tenantConfig.create({ data: {...} })
            }
        } else {
            // Use application context (hospital/clinic/practice)
            const { db } = await getTenantContext(tenantId)
            // ... existing logic ...
        }
    } else {
        // Hospital/Practice
        const { db } = await getTenantContext(tenantId)
        // ... existing logic ...
    }
}
```

---

## Migration Plan

### Phase 1: Schema Updates (HIGH PRIORITY)

1. **Backup dental schema**

   ```bash
   cp packages/database/prisma/dental/schema.prisma packages/database/prisma/dental/schema.prisma.backup
   ```

2. **Add User and UserSession models** to dental schema

3. **Rename TenantConfiguration to TenantConfig**

4. **Create migration**

   ```bash
   npx prisma migrate dev --name add-user-model --schema=packages/database/prisma/dental/schema.prisma
   ```

5. **Regenerate Prisma clients**

   ```bash
   npm run db:generate
   ```

6. **Test schema changes**
   ```bash
   npm run test -- packages/database
   ```

### Phase 2: Service Layer Updates (MEDIUM PRIORITY)

1. **Update `ensureTenantConfiguration()`** to detect dental specialty

2. **Update `createAdministrator()`** to use dental context when needed

3. **Update `listAdministrators()`** to query dental database

4. **Update `deactivateAdministrator()`** to handle dental users

5. **Update `reactivateAdministrator()`** to handle dental users

6. **Update `resetPassword()`** to handle dental users

### Phase 3: Testing (HIGH PRIORITY)

1. **Unit tests** for dental user creation

2. **Integration tests** for dental administrator provisioning

3. **End-to-end test** of super-admin wizard with dental tenant

4. **Verify authentication** works for dental portal

---

## Testing Checklist

### Schema Validation

- [ ] Dental schema compiles without errors
- [ ] Prisma client generates successfully
- [ ] User model exists in dental schema
- [ ] UserSession model exists in dental schema
- [ ] TenantConfig model exists (not TenantConfiguration)
- [ ] All relations are valid

### Administrator Provisioning

- [ ] Can create dental tenant from super-admin wizard
- [ ] TenantConfig is created in dental database
- [ ] Administrator User is created in dental database
- [ ] AuthIdentity is created in management database
- [ ] Welcome email is sent with activation link
- [ ] Activation link works correctly
- [ ] Administrator can set password
- [ ] Administrator can log in to dental portal

### Authentication Flow

- [ ] Dental portal redirects to healthai for login
- [ ] Login with dental admin credentials works
- [ ] Session is created in dental database
- [ ] User context is available in dental portal
- [ ] Logout works correctly
- [ ] Password reset works for dental users

### Isolation Verification

- [ ] Dental users cannot access hospital data
- [ ] Hospital users cannot access dental data
- [ ] Tenant isolation is enforced
- [ ] Database context is correct (dental vs application)

---

## Next Steps

1. **IMMEDIATE:** Review this analysis with team
2. **DECISION:** Approve Option 1 (Add User model to dental schema)
3. **IMPLEMENTATION:** Follow migration plan Phase 1
4. **TESTING:** Execute testing checklist
5. **DEPLOYMENT:** Update dental schema in all environments

---

## Related Documents

- `.kiro/context/database-provisioning-resolution.md` - Database provisioning analysis
- `.kiro/context/dental-provisioning-action-plan.md` - Implementation plan for provisioning
- `.kiro/steering/dental-isolation.md` - Domain isolation strategy
- `packages/database/prisma/diagnostic/schema.prisma` - Reference schema (working)
- `packages/database/prisma/dental/schema.prisma` - Current dental schema (needs update)

---

## Questions for Team

1. **Schema Design:** Should we keep `PatientPortalAccess` separate from `User`, or merge them?
   - **Recommendation:** Keep separate - different authentication domains (staff vs patients)

2. **Model Naming:** Should we standardize on `TenantConfig` across all schemas?
   - **Recommendation:** Yes - consistency is critical

3. **Dental Roles:** What staff roles should we support?
   - **Recommendation:** admin, dentist, hygienist, receptionist, dental_assistant

4. **Migration Timing:** When can we deploy schema changes?
   - **Recommendation:** Before any dental portal development begins

---

**Status:** AWAITING TEAM REVIEW AND APPROVAL
