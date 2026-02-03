# Complete List of Services from packages/services Used in Tenant Portal

## Analysis Date

Generated from comprehensive search of apps/tenant directory (CORRECTED & COMPLETE)

## Important Note

This analysis shows services imported from `@healthai/services` package.
The tenant portal also has LOCAL service files in `apps/tenant/lib/services/` which are NOT from the shared packages.

## Service Files with Full Paths

### Auth Services (packages/services/src/auth/)

1. **AuthIdentityService**
   - Path: `packages/services/src/auth/auth-identity-service.ts`
   - Used in: auth routes, staff management, password changes, MFA

2. **PasswordMigrationService**
   - Path: `packages/services/src/auth/password-migration-service.ts`
   - Used in: production migration scripts

3. **UserCreationService**
   - Path: `packages/services/src/auth/user-creation-service.ts`
   - Used in: user creation, staff creation

4. **MfaService**
   - Path: `packages/services/src/auth/mfa-service.ts`
   - Used in: MFA setup, verification, disable endpoints

5. **CrossPortalSessionService**
   - Path: `packages/services/src/auth/cross-portal-session-service.ts`
   - Used in: auth callback route

### Platform Services (packages/services/src/platform/)

6. **TenantConfigService**
   - Path: `packages/services/src/platform/tenant-config-service.ts`
   - Used in: API utils, sync tenant, patient registration

7. **AuditService**
   - Path: `packages/services/src/platform/audit-service.ts`
   - Used in: API utils for audit logging

8. **LicenseValidationService**
   - Path: `packages/services/src/platform/license-validation-service.ts`
   - Used in: license middleware, dashboard stats, AI scheduler

9. **TenantService**
   - Path: `packages/services/src/platform/tenant-service.ts`
   - Used in: staff creation

10. **AppointmentNotificationService**
    - Path: `packages/services/src/platform/appointment-notification-service.ts`
    - Used in: appointment creation for email notifications

### Integration Services (packages/services/src/integrations/)

11. **IntegrationConfigurationService**
    - Path: `packages/services/src/integrations/integration-configuration-service.ts`
    - Used in: integration routes, telehealth, AI scheduler, integration manager

12. **IntegrationInheritanceService**
    - Path: `packages/services/src/integrations/integration-inheritance-service.ts`
    - Used in: integration override route

13. **decryptConfig / encryptConfig**
    - Path: `packages/services/src/integrations/encryption.ts`
    - Used in: telehealth routes, integration testing

### Patient & Communication Services

14. **PatientService**
    - Path: `packages/services/src/patient-service.ts`
    - Used in: patient routes

15. **PatientCommsService**
    - Path: `packages/services/src/patient-comms-service.ts`
    - Used in: patient registration, appointment confirmations

16. **sendStaffInvitationEmail**
    - Path: `packages/services/src/platform/tenant-notification-service.ts`
    - Used in: staff creation

### Telehealth Services

17. **getJoinInfo**
    - Path: `packages/services/src/telehealth-service.ts`
    - Used in: telehealth join info route

18. **createTelehealthSession**
    - Path: `packages/services/src/telehealth-service.ts`
    - Used in: appointment creation for telehealth

19. **sendTelehealthInvitation**
    - Path: `packages/services/src/telehealth-service.ts`
    - Used in: appointment creation for telehealth

### Queue & Token Services

20. **TokenService**
    - Path: `packages/services/src/token-service.ts`
    - Used in: queue token routes, invoice creation

### Scheduling Services

21. **scheduleService**
    - Path: `packages/services/src/schedule-service.ts`
    - Used in: doctor schedule routes

22. **bookingService**
    - Path: `packages/services/src/booking-service.ts`
    - Used in: appointment booking

23. **slotGenerationService**
    - Path: `packages/services/src/slot-generation-service.ts`
    - Used in: slot generation, slot availability

24. **paymentService**
    - Path: `packages/services/src/payment-service.ts`
    - Used in: appointment booking, payment routes

### Billing Services

25. **RateListService**
    - Path: `packages/services/src/rate-list-service.ts`
    - Used in: billing rate lists, laboratory tests

### Infrastructure Services (packages/services/src/infrastructure/)

26. **getSuperAdminApiClient**
    - Path: `packages/services/src/api-clients/super-admin-api-client.ts`
    - Used in: metrics reporter service

27. **getApplicationClient**
    - Path: `packages/services/src/infrastructure/shared-database-client.ts`
    - Used in: metrics reporter, AI scheduler

28. **getTenantClient**
    - Path: `packages/services/src/infrastructure/shared-database-client.ts`
    - Used in: metrics reporter service

29. **getManagementClient**
    - Path: `packages/services/src/infrastructure/shared-database-client.ts`
    - Used in: master data routes (timezones, geography, organization types)

30. **managementDb**
    - Path: `packages/services/src/infrastructure/shared-database-client.ts`
    - Used in: license validation middleware, password reset

31. **DatabaseIsolationService**
    - Path: `packages/services/src/infrastructure/database-isolation-service.ts`
    - Used in: tenant isolation tests

### Integration Adapters (packages/integrations/)

32. **GeminiProvider**
    - Path: `packages/integrations/src/adapters/llm/gemini.ts`
    - Used in: AI scheduler service

33. **createDailyProvider**
    - Path: `packages/integrations/src/adapters/video/daily.ts`
    - Used in: telehealth start route

34. **createOpenAIProvider**
    - Path: `packages/integrations/src/adapters/llm/openai.ts`
    - Used in: integration testing

### Types & Interfaces

35. **UsageMetrics** (interface)
    - Path: `packages/services/src/api-clients/super-admin-api-client.ts`
    - Used in: metrics reporter, external metrics API

36. **LicenseType** (interface)
    - Path: `packages/services/src/api-clients/super-admin-api-client.ts`
    - Used in: license validation hooks

37. **DailyConfig** (interface)
    - Path: `packages/integrations/src/types.ts`
    - Used in: telehealth routes

## Summary Statistics

- **Total unique service files: 37**
- **From packages/services/src: 31 files**
- **From packages/integrations: 3 files**
- **Types/Interfaces: 3**

## Service Categories

- **Auth & Security**: 5 services
- **Platform Management**: 5 services
- **Integration**: 3 services
- **Patient & Communication**: 3 services
- **Telehealth**: 3 services
- **Scheduling & Appointments**: 4 services
- **Billing & Payments**: 2 services
- **Infrastructure & Database**: 6 services
- **Integration Adapters**: 3 services
- **Types**: 3 interfaces

## Most Frequently Used Services

1. LicenseValidationService - Used across multiple routes and middleware
2. IntegrationConfigurationService - Used in integration management and AI features
3. AuthIdentityService - Used in all auth-related operations
4. PatientService - Core patient management
5. TenantConfigService - Tenant configuration management
