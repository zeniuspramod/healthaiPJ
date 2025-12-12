# Super Admin Portal - Migration Gap Analysis

## Overview

This document identifies all pages, components, services, and APIs from the original monolith that still need to be migrated to the Super Admin Portal.

**Analysis Date**: December 8, 2025  
**Status**: Comprehensive review of missing features

---

## Missing Pages

### ✅ Already Migrated (7 pages)
1. `/login` - Login page
2. `/dashboard` - Dashboard with stats
3. `/tenants` - Tenants list
4. `/licenses` - Licenses list
5. `/subscriptions` - Subscriptions list
6. `/integrations` - Integrations list
7. `/audit-logs` - Audit logs viewer

### ❌ Missing Pages (10+ pages)

#### 1. Analytics Pages
- [ ] `/analytics` - Main analytics dashboard
- [ ] `/analytics/integration-analytics` - Integration analytics
- [ ] `/analytics/integration-analytics/templates` - Template analytics
- [ ] `/analytics/integration-analytics/usage` - Usage analytics
- [ ] `/analytics/integration-analytics/audit-logs` - Integration audit logs

#### 2. Specialty Management
- [ ] `/specialties` - Specialties list and management

#### 3. Integration Management
- [ ] `/integration-templates` - Integration templates list
- [ ] `/integration-templates/new` - Create new template
- [ ] `/integration-templates/[id]` - Edit template
- [ ] `/integration-assignments` - Integration assignments list
- [ ] `/integration-assignments/[id]` - Assignment details

#### 4. Tenant Management
- [ ] `/tenants/[id]` - Tenant details page with tabs
- [ ] `/tenant-hierarchy` - Tenant hierarchy tree view

#### 5. Database Management
- [ ] `/database-statistics` - Database statistics and monitoring

---

## Missing Components (30+ components)

### ✅ Already Migrated (2 components)
1. `SuperAdminLayout` - Main layout with navigation
2. `CreateTenantDialog` - Create tenant dialog

### ❌ Missing Dialog Components (20 components)

#### Tenant Management Dialogs
- [ ] `create-tenant-wizard-dialog.tsx` - Multi-step tenant creation wizard
- [ ] `create-tenant-admin-dialog.tsx` - Create tenant administrator
- [ ] `change-parent-tenant-dialog.tsx` - Change tenant parent
- [ ] `tenant-onboarding-wizard.tsx` - Tenant onboarding wizard
- [ ] `database-migration-dialog.tsx` - Database migration dialog

#### License Management Dialogs
- [ ] `assign-license-dialog.tsx` - Assign license to tenant
- [ ] `unassign-license-dialog.tsx` - Unassign license from tenant
- [ ] `bulk-assign-license-dialog.tsx` - Bulk assign licenses
- [ ] `create-license-type-dialog.tsx` - Create new license type

#### Subscription Management Dialogs
- [ ] `create-subscription-dialog.tsx` - Create subscription
- [ ] `modify-subscription-dialog.tsx` - Modify subscription
- [ ] `renew-subscription-dialog.tsx` - Renew subscription

#### Integration Management Dialogs
- [ ] `integration-template-form-dialog.tsx` - Create/edit integration template
- [ ] `assign-integration-dialog.tsx` - Assign integration to tenant
- [ ] `bulk-assign-integration-dialog.tsx` - Bulk assign integrations
- [ ] `revoke-assignment-dialog.tsx` - Revoke integration assignment
- [ ] `template-deprecation-dialog.tsx` - Deprecate integration template

#### Specialty Management Dialogs
- [ ] `create-specialty-dialog.tsx` - Create specialty
- [ ] `edit-specialty-dialog.tsx` - Edit specialty
- [ ] `assign-specialty-dialog.tsx` - Assign specialty to tenant

### ❌ Missing Display Components (10 components)

#### Tenant Components
- [ ] `tenant-details-tabs.tsx` - Tenant details tab navigation
- [ ] `tenant-status-manager.tsx` - Tenant status management
- [ ] `tenant-license-info.tsx` - Display tenant licenses
- [ ] `tenant-subscription-info.tsx` - Display tenant subscription
- [ ] `tenant-specialties-info.tsx` - Display tenant specialties
- [ ] `tenant-administrators-list.tsx` - List tenant administrators
- [ ] `tenant-config-editor.tsx` - Edit tenant configuration

#### Hierarchy Components
- [ ] `tenant-hierarchy-tree.tsx` - Hierarchical tree view
- [ ] `tenant-hierarchy-filters.tsx` - Hierarchy filters
- [ ] `tenant-hierarchy-detail-panel.tsx` - Hierarchy detail panel

#### Analytics Components
- [ ] `license-usage-chart.tsx` - License usage visualization
- [ ] `database-status-card.tsx` - Database status display

### ❌ Missing Wizard Components
- [ ] `wizard-steps/` - Wizard step components directory
- [ ] `tabs/` - Tab components directory

---

## Missing Services (10+ services)

### ✅ Already Migrated (4 services)
1. `TenantManagementService` - Tenant CRUD operations
2. `LicenseManagementService` - License management
3. `IntegrationTemplateService` - Integration template management
4. `AuditService` - Audit logging

### ❌ Missing Services (10 services)

#### Core Services
- [ ] `subscription-service.ts` - Subscription management
- [ ] `license-service.ts` - Additional license operations
- [ ] `tenant-service.ts` - Additional tenant operations
- [ ] `integration-assignment-service.ts` - Integration assignment management
- [ ] `integration-inheritance-service.ts` - Integration inheritance logic

#### Hierarchy & Analytics
- [ ] `tenant-hierarchy-service.ts` - Tenant hierarchy operations
- [ ] `analytics-service.ts` - Analytics and reporting
- [ ] `database-isolation-service.ts` - Database isolation management

#### Notification & Provisioning
- [ ] `tenant-notification-service.ts` - Tenant notifications
- [ ] `user-provisioning-service.ts` - User provisioning

#### Configuration
- [ ] `integration-configuration-service.ts` - Integration configuration

---

## Missing API Routes (15+ routes)

### ✅ Already Migrated (13 routes)
1. `POST /api/auth/[...nextauth]` - Authentication
2. `GET/POST /api/tenants` - Tenant list/create
3. `GET/POST /api/licenses` - License list/create
4. `GET /api/licenses/stats` - License statistics
5. `GET /api/subscriptions` - Subscription list
6. `GET/POST /api/integrations` - Integration list/create
7. `GET /api/audit-logs` - Audit logs
8. `GET /api/external/tenants/:id/licenses` - External licenses API
9. `GET /api/external/tenants/:id/integrations` - External integrations API
10. `GET /api/external/tenants/:id/features` - External features API
11. `POST /api/external/tenants/:id/metrics` - External metrics API

### ❌ Missing API Routes (20+ routes)

#### Tenant Management APIs
- [ ] `GET /api/tenants/:id` - Get tenant details
- [ ] `PUT /api/tenants/:id` - Update tenant
- [ ] `DELETE /api/tenants/:id` - Delete tenant
- [ ] `POST /api/tenants/:id/suspend` - Suspend tenant
- [ ] `POST /api/tenants/:id/activate` - Activate tenant
- [ ] `GET /api/tenants/:id/administrators` - Get tenant admins
- [ ] `POST /api/tenants/:id/administrators` - Create tenant admin
- [ ] `GET /api/tenants/:id/hierarchy` - Get tenant hierarchy

#### License Management APIs
- [ ] `POST /api/licenses/assign` - Assign license
- [ ] `POST /api/licenses/unassign` - Unassign license
- [ ] `POST /api/licenses/bulk-assign` - Bulk assign licenses
- [ ] `GET /api/licenses/:id` - Get license details
- [ ] `PUT /api/licenses/:id` - Update license
- [ ] `DELETE /api/licenses/:id` - Delete license

#### Subscription Management APIs
- [ ] `POST /api/subscriptions` - Create subscription
- [ ] `GET /api/subscriptions/:id` - Get subscription details
- [ ] `PUT /api/subscriptions/:id` - Update subscription
- [ ] `DELETE /api/subscriptions/:id` - Delete subscription
- [ ] `POST /api/subscriptions/:id/renew` - Renew subscription

#### Integration Management APIs
- [ ] `GET /api/integration-templates` - List templates
- [ ] `POST /api/integration-templates` - Create template
- [ ] `GET /api/integration-templates/:id` - Get template
- [ ] `PUT /api/integration-templates/:id` - Update template
- [ ] `DELETE /api/integration-templates/:id` - Delete template
- [ ] `POST /api/integration-templates/:id/deprecate` - Deprecate template
- [ ] `GET /api/integration-assignments` - List assignments
- [ ] `POST /api/integration-assignments` - Create assignment
- [ ] `DELETE /api/integration-assignments/:id` - Delete assignment
- [ ] `POST /api/integration-assignments/bulk` - Bulk assign

#### Specialty Management APIs
- [ ] `GET /api/specialties` - List specialties
- [ ] `POST /api/specialties` - Create specialty
- [ ] `PUT /api/specialties/:id` - Update specialty
- [ ] `DELETE /api/specialties/:id` - Delete specialty
- [ ] `POST /api/specialties/assign` - Assign specialty to tenant

#### Analytics APIs
- [ ] `GET /api/analytics/overview` - Overview analytics
- [ ] `GET /api/analytics/tenants` - Tenant analytics
- [ ] `GET /api/analytics/licenses` - License analytics
- [ ] `GET /api/analytics/integrations` - Integration analytics
- [ ] `GET /api/analytics/database` - Database statistics

#### Hierarchy APIs
- [ ] `GET /api/tenant-hierarchy` - Get full hierarchy
- [ ] `POST /api/tenant-hierarchy/change-parent` - Change parent tenant

---

## Migration Priority

### Phase 1: Critical Missing Features (High Priority)
1. **Tenant Details Page** (`/tenants/[id]`)
   - Essential for viewing and managing individual tenants
   - Includes tabs for licenses, subscriptions, integrations, specialties
   
2. **Tenant Management APIs**
   - GET/PUT/DELETE `/api/tenants/:id`
   - POST `/api/tenants/:id/suspend`
   - POST `/api/tenants/:id/activate`

3. **Subscription Management**
   - Pages: Subscription details
   - APIs: Full CRUD operations
   - Service: `subscription-service.ts`
   - Dialogs: Create, modify, renew

4. **License Assignment**
   - Dialogs: Assign, unassign, bulk assign
   - APIs: Assignment operations

### Phase 2: Integration Management (High Priority)
1. **Integration Templates**
   - Pages: List, create, edit
   - APIs: Full CRUD operations
   - Dialogs: Template form, deprecation

2. **Integration Assignments**
   - Pages: List, details
   - APIs: Assignment operations
   - Dialogs: Assign, bulk assign, revoke
   - Services: Assignment and inheritance

### Phase 3: Specialty Management (Medium Priority)
1. **Specialties**
   - Page: List and management
   - APIs: Full CRUD operations
   - Dialogs: Create, edit, assign

### Phase 4: Analytics & Reporting (Medium Priority)
1. **Analytics Dashboard**
   - Pages: Overview, tenant, license, integration analytics
   - APIs: Analytics endpoints
   - Service: `analytics-service.ts`
   - Components: Charts and visualizations

2. **Tenant Hierarchy**
   - Page: Hierarchy tree view
   - APIs: Hierarchy operations
   - Components: Tree, filters, detail panel
   - Service: `tenant-hierarchy-service.ts`

### Phase 5: Advanced Features (Low Priority)
1. **Database Statistics**
   - Page: Database monitoring
   - APIs: Database statistics
   - Service: `database-isolation-service.ts`

2. **Tenant Onboarding**
   - Wizard components
   - Multi-step tenant creation

---

## Estimated Work

### Pages: ~15 pages to migrate
- Simple list pages: 3-4 hours each
- Complex detail pages: 6-8 hours each
- Analytics pages: 8-10 hours each

### Components: ~30 components to migrate
- Simple dialogs: 2-3 hours each
- Complex wizards: 6-8 hours each
- Display components: 3-4 hours each

### Services: ~10 services to migrate
- Simple services: 3-4 hours each
- Complex services: 6-8 hours each

### APIs: ~40 routes to migrate
- Simple CRUD: 1-2 hours each
- Complex operations: 3-4 hours each

**Total Estimated Time**: 200-300 hours

---

## Recommendations

### Immediate Actions
1. **Complete Tenant Details Page** - Most critical missing feature
2. **Implement Subscription Management** - Core functionality
3. **Add License Assignment Dialogs** - Essential for operations
4. **Migrate Integration Templates** - Key feature for tenant configuration

### Code Reuse Strategy
1. **Copy from Monolith**: Start with existing code from `app/super-admin/*`
2. **Update Imports**: Change to use `@healthai/shared` library
3. **Update Database Calls**: Use Super Admin Database Prisma client
4. **Add Audit Logging**: Integrate with AuditService
5. **Test Thoroughly**: Ensure all features work correctly

### Quality Assurance
1. **Maintain Color Scheme**: Use HealthAI colors throughout
2. **Consistent Styling**: Follow existing patterns
3. **Error Handling**: Comprehensive error handling
4. **Loading States**: Add loading indicators
5. **Validation**: Client and server-side validation

---

## Next Steps

1. **Review with Team**: Confirm priorities
2. **Create Detailed Tasks**: Break down into subtasks
3. **Assign Resources**: Allocate developers
4. **Set Timeline**: Establish milestones
5. **Begin Migration**: Start with Phase 1

---

## Conclusion

The Super Admin Portal has a solid foundation with:
- ✅ Authentication and authorization
- ✅ Database separation
- ✅ Core services (tenant, license, integration, audit)
- ✅ External APIs for tenant portals
- ✅ Testing infrastructure

However, significant work remains to achieve feature parity with the monolith:
- ❌ ~15 pages to migrate
- ❌ ~30 components to migrate
- ❌ ~10 services to migrate
- ❌ ~40 API routes to migrate

**Priority**: Focus on tenant details, subscription management, and integration templates first, as these are the most critical features for super admin operations.
