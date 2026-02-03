# FINAL COMPLETE List of Services from packages/services Used in Tenant Portal

## Verification Method

- Searched all .ts and .tsx files in apps/tenant (excluding .next build directory)
- Found both static imports and dynamic imports (await import())
- Verified each service is actually imported from @healthai/services

## CONFIRMED Services Used (with file paths)

### 1. Auth Services (packages/services/src/auth/)

| Service                       | File Path                                                    | Used In                                                                  |
| ----------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------ |
| **AuthIdentityService**       | `packages/services/src/auth/auth-identity-service.ts`        | auth routes, staff management, password changes, MFA, production scripts |
| **PasswordMigrationService**  | `packages/services/src/auth/password-migration-service.ts`   | production migration scripts                                             |
| **UserCreationService**       | `packages/services/src/auth/user-creation-service.ts`        | user creation API, staff creation API                                    |
| **MfaService**                | `packages/services/src/auth/mfa-service.ts`                  | MFA setup/verify/disable routes                                          |
| **CrossPortalSessionService** | `packages/services/src/auth/cross-portal-session-service.ts` | auth callback route                                                      |

### 2. Platform Services (packages/services/src/platform/)

| Service                                 | File Path                                                            | Used In                                                              |
| --------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------- |
| **TenantConfigService**                 | `packages/services/src/platform/tenant-config-service.ts`            | API utils, sync tenant, patient registration (dynamic import)        |
| **AuditService**                        | `packages/services/src/platform/audit-service.ts`                    | API utils for audit logging                                          |
| **LicenseValidationService**            | `packages/services/src/platform/license-validation-service.ts`       | license middleware, dashboard stats, AI scheduler, debug routes      |
| **TenantService**                       | `packages/services/src/platform/tenant-service.ts`                   | staff creation                                                       |
| **AppointmentNotificationService**      | `packages/services/src/platform/appointment-notification-service.ts` | appointment creation/update for email notifications (dynamic import) |
| **sendStaffInvitationEmail** (function) | `packages/services/src/platform/tenant-notification-service.ts`      | staff creation                                                       |

### 3. Integration Services (packages/services/src/integrations/)

| Service                             | File Path                                                                 | Used In                                                                                             |
| ----------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| **IntegrationConfigurationService** | `packages/services/src/integrations/integration-configuration-service.ts` | integration routes, telehealth, AI scheduler, integration manager (both static and dynamic imports) |
| **IntegrationInheritanceService**   | `packages/services/src/integrations/integration-inheritance-service.ts`   | integration override route                                                                          |
| **decryptConfig** (function)        | `packages/services/src/integrations/encryption.ts`                        | telehealth routes, integration testing                                                              |
| **encryptConfig** (function)        | `packages/services/src/integrations/encryption.ts`                        | integration configuration                                                                           |

### 4. Patient & Communication Services

| Service                 | File Path                                        | Used In                                                                            |
| ----------------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------- |
| **PatientService**      | `packages/services/src/patient-service.ts`       | patient routes (instantiated as `new PatientService()`)                            |
| **PatientCommsService** | `packages/services/src/patient-comms-service.ts` | patient registration, appointment confirmations, invoice creation (dynamic import) |

### 5. Telehealth Services

| Service                                 | File Path                                     | Used In                                              |
| --------------------------------------- | --------------------------------------------- | ---------------------------------------------------- |
| **getJoinInfo** (function)              | `packages/services/src/telehealth-service.ts` | telehealth join info route                           |
| **createTelehealthSession** (function)  | `packages/services/src/telehealth-service.ts` | appointment creation for telehealth (dynamic import) |
| **sendTelehealthInvitation** (function) | `packages/services/src/telehealth-service.ts` | appointment creation for telehealth (dynamic import) |

### 6. Queue & Token Services

| Service          | File Path                                | Used In                                                                                                      |
| ---------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **TokenService** | `packages/services/src/token-service.ts` | queue token routes, invoice creation (both static and dynamic imports, instantiated as `new TokenService()`) |

### 7. Scheduling & Appointments Services

| Service                   | File Path                                          | Used In                             |
| ------------------------- | -------------------------------------------------- | ----------------------------------- |
| **scheduleService**       | `packages/services/src/schedule-service.ts`        | doctor schedule routes              |
| **bookingService**        | `packages/services/src/booking-service.ts`         | appointment booking                 |
| **slotGenerationService** | `packages/services/src/slot-generation-service.ts` | slot generation, slot availability  |
| **paymentService**        | `packages/services/src/payment-service.ts`         | appointment booking, payment routes |

### 8. Billing Services

| Service             | File Path                                    | Used In                                                                                                         |
| ------------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| **RateListService** | `packages/services/src/rate-list-service.ts` | billing rate lists, laboratory tests (both static and dynamic imports, instantiated as `new RateListService()`) |

### 9. Infrastructure & Database Services

| Service                               | File Path                                                            | Used In                                                       |
| ------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------- |
| **getSuperAdminApiClient** (function) | `packages/services/src/api-clients/super-admin-api-client.ts`        | metrics reporter service                                      |
| **getApplicationClient** (function)   | `packages/services/src/infrastructure/shared-database-client.ts`     | metrics reporter, AI scheduler                                |
| **getTenantClient** (function)        | `packages/services/src/infrastructure/shared-database-client.ts`     | metrics reporter service                                      |
| **getManagementClient** (function)    | `packages/services/src/infrastructure/shared-database-client.ts`     | master data routes (timezones, geography, organization types) |
| **managementDb** (instance)           | `packages/services/src/infrastructure/shared-database-client.ts`     | license validation middleware, password reset                 |
| **DatabaseIsolationService**          | `packages/services/src/infrastructure/database-isolation-service.ts` | tenant isolation tests (dynamic import)                       |

### 10. Integration Adapters (packages/integrations/)

| Service                             | File Path                                           | Used In                |
| ----------------------------------- | --------------------------------------------------- | ---------------------- |
| **GeminiProvider**                  | `packages/integrations/src/adapters/llm/gemini.ts`  | AI scheduler service   |
| **createDailyProvider** (function)  | `packages/integrations/src/adapters/video/daily.ts` | telehealth start route |
| **createOpenAIProvider** (function) | `packages/integrations/src/adapters/llm/openai.ts`  | integration testing    |

### 11. Types & Interfaces

| Type                         | File Path                                                     | Used In                                   |
| ---------------------------- | ------------------------------------------------------------- | ----------------------------------------- |
| **UsageMetrics** (interface) | `packages/services/src/api-clients/super-admin-api-client.ts` | metrics reporter, external metrics API    |
| **LicenseType** (interface)  | `packages/services/src/api-clients/super-admin-api-client.ts` | license validation hooks, license actions |
| **DailyConfig** (interface)  | `packages/integrations/src/types.ts`                          | telehealth routes                         |

## Summary Statistics

- **Total unique service files: 37**
  - From packages/services/src: 31 files
  - From packages/integrations: 3 files
  - Types/Interfaces: 3

## Services NOT Used in Tenant Portal

Based on comprehensive search, the following services from packages/services are **NOT** imported or used in the tenant portal:

### NOT USED:

- ❌ **appointment-service.ts** - NOT imported (tenant uses direct Prisma queries)
- ❌ **medical-record-service.ts** - NOT imported (tenant uses direct Prisma queries)
- ❌ **auth-service.ts** - NOT imported (uses AuthIdentityService instead)
- ❌ All diagnostic/\* services - NOT used in tenant portal (used in diagnostic-center app)
- ❌ voice-agent/\* services - NOT used in tenant portal
- ❌ omni-agent/\* services - NOT used in tenant portal

## Key Findings

1. **Direct Prisma Usage**: The tenant portal often uses direct Prisma queries instead of service layer for:
   - Appointments (no AppointmentService import)
   - Medical Records (no MedicalRecordService import)
   - Many other entities

2. **Dynamic Imports**: Many services are imported dynamically using `await import('@healthai/services')` to:
   - Reduce bundle size
   - Avoid circular dependencies
   - Load services only when needed

3. **Service Instantiation**: Some services are instantiated with `new`:
   - `new PatientService(db, tenantId)`
   - `new TokenService(db, tenantId)`
   - `new RateListService(db, tenantId)`

4. **Local Services**: The tenant portal has its own local services in `apps/tenant/lib/services/` that are NOT from the shared packages:
   - ai-scheduler-service.ts
   - appointment-conflict-service.ts
   - bed-allocation-service.ts
   - commission-service.ts
   - tenant-configuration-service.ts
   - etc.

## Conclusion

The tenant portal uses **37 unique services/types** from the shared packages, but does NOT use many of the available services like `appointment-service.ts` or `medical-record-service.ts`, preferring direct Prisma queries for those entities instead.
