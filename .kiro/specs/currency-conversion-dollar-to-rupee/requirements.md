# Currency Conversion: Dollar to Rupee - Requirements

## Overview

Convert all currency displays from Dollar ($) to Indian Rupee (₹) throughout the tenant portal application only, without affecting other applications in the monorepo.

## User Stories

### US-1: Currency Symbol Conversion

**As a** tenant portal user  
**I want** all currency amounts to be displayed with the rupee symbol (₹) instead of dollar ($)  
**So that** the application reflects the correct local currency for Indian operations

### US-2: Currency Formatting Updates

**As a** tenant portal user  
**I want** currency amounts to be formatted according to Indian currency conventions  
**So that** the display is familiar and readable for Indian users

### US-3: Configuration-Based Currency

**As a** system administrator  
**I want** the currency to be configurable at the tenant level  
**So that** different tenants can use their preferred currency

## Acceptance Criteria

### AC-1: Hard-coded Dollar Signs Replacement

- [ ] 1.1 All hard-coded `$` symbols in JSX/TSX components are replaced with `₹`
- [ ] 1.2 All hard-coded dollar references in text are updated to rupee
- [ ] 1.3 Treatment plan estimated cost displays show `₹` instead of `$`

### AC-2: Currency Formatting Service Updates

- [ ] 2.1 Default currency in `formatCurrency` function changes from "USD" to "INR"
- [ ] 2.2 Default locale in `formatCurrency` function changes from "en-US" to "en-IN"
- [ ] 2.3 `TenantConfigurationService.formatCurrency` uses INR as default currency

### AC-3: Tenant Configuration Updates

- [ ] 3.1 Default currency in tenant configuration changes from "USD" to "INR"
- [ ] 3.2 Existing tenant records maintain their current currency setting
- [ ] 3.3 New tenants default to "INR" currency

### AC-4: Component-Level Currency Display

- [ ] 4.1 Treatment plan components display rupee symbol for estimated costs
- [ ] 4.2 Any payment-related components use rupee formatting
- [ ] 4.3 Billing and invoice components show rupee amounts

### AC-5: Scope Isolation

- [ ] 5.1 Changes are limited to `apps/tenant/` directory only
- [ ] 5.2 Other applications (auth-gateway, diagnostic-center, patient, super-admin) remain unchanged
- [ ] 5.3 Shared packages maintain backward compatibility

## Technical Requirements

### TR-1: File Modifications Required

- Update `apps/tenant/lib/utils/format-utils.ts` - change default currency to INR
- Update `apps/tenant/lib/services/tenant-configuration-service.ts` - change default currency to INR
- Update `apps/tenant/components/treatment-plans/treatment-plan-details-dialog.tsx` - replace $ with ₹
- Search and update any other components with hard-coded currency symbols

### TR-2: Database Considerations

- No database schema changes required
- Existing tenant currency preferences should be preserved
- New tenant creation should default to INR

### TR-3: Backward Compatibility

- Existing tenants with USD currency setting should continue to work
- Currency formatting should respect tenant-specific currency configuration
- No breaking changes to shared services or packages

## Out of Scope

- Changes to other applications in the monorepo
- Database migration for existing tenant currency settings
- Currency conversion calculations or exchange rates
- Changes to shared packages that might affect other applications

## Definition of Done

- All hard-coded dollar symbols in tenant portal are replaced with rupee symbols
- Currency formatting functions default to INR and en-IN locale
- Tenant configuration service defaults new tenants to INR currency
- All changes are isolated to the tenant portal application
- No regression in other applications
- Code changes are tested and verified

## Risk Assessment

- **Low Risk**: Changes are primarily cosmetic and configuration-based
- **Isolation**: Changes are scoped to tenant portal only
- **Backward Compatibility**: Existing tenant configurations are preserved
