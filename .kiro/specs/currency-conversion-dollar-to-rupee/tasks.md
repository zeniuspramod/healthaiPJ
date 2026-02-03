# Currency Conversion: Dollar to Rupee - Implementation Tasks

## Task Overview

Convert all currency displays from Dollar ($) to Indian Rupee (₹) in the tenant portal only.

## Implementation Tasks

### 1. Update Currency Formatting Utilities

- [ ] 1.1 Update default currency in format-utils.ts from USD to INR
- [ ] 1.2 Update default locale in format-utils.ts from en-US to en-IN
- [ ] 1.3 Write unit tests for updated formatCurrency function

**Details for 1.1-1.2**:

- File: `apps/tenant/lib/utils/format-utils.ts`
- Change function signature: `formatCurrency(amount: number, currency = "INR", locale = "en-IN")`
- Ensure backward compatibility by allowing currency parameter override

**Details for 1.3**:

- Test formatCurrency with INR currency returns ₹ symbol
- Test formatCurrency with USD override still returns $ symbol
- Test with various amount values (positive, negative, zero, decimals)

### 2. Update Tenant Configuration Service

- [ ] 2.1 Change default currency in TenantConfigurationService from USD to INR
- [ ] 2.2 Update TenantConfigurationService.formatCurrency default parameter
- [ ] 2.3 Write unit tests for tenant configuration currency defaults

**Details for 2.1-2.2**:

- File: `apps/tenant/lib/services/tenant-configuration-service.ts`
- Change line: `currency: tenant.currency || "INR"`
- Update formatCurrency method default parameter to INR

**Details for 2.3**:

- Test getLocalizationConfig returns INR for new tenants
- Test existing tenant configurations are preserved
- Test formatCurrency method uses INR as default

### 3. Update Treatment Plan Components

- [ ] 3.1 Replace hard-coded $ symbol with ₹ in treatment-plan-details-dialog.tsx
- [ ] 3.2 Update new-treatment-plan-dialog.tsx if it contains currency displays
- [ ] 3.3 Write component tests for currency symbol display

**Details for 3.1**:

- File: `apps/tenant/components/treatment-plans/treatment-plan-details-dialog.tsx`
- Change line 323: `<span className="font-medium">Estimated Cost:</span> ₹{plan.estimatedCost}`

**Details for 3.2**:

- Search `apps/tenant/components/treatment-plans/new-treatment-plan-dialog.tsx` for currency displays
- Update any hard-coded $ symbols found

**Details for 3.3**:

- Test treatment plan components render ₹ symbol correctly
- Test with different estimated cost values
- Test component behavior when estimatedCost is null/undefined

### 4. Search and Update Additional Components

- [ ] 4.1 Search all tenant portal components for hard-coded $ symbols
- [ ] 4.2 Update any additional components found with currency displays
- [ ] 4.3 Verify no currency references remain in other component files

**Details for 4.1**:

- Search pattern: `\$\{|\$[0-9]|\$\s` in `apps/tenant/components/**/*.{tsx,ts}`
- Document all findings for systematic replacement

**Details for 4.2**:

- Replace hard-coded $ symbols with ₹
- Ensure proper formatting is maintained
- Update any currency-related text strings

**Details for 4.3**:

- Final verification search to ensure completeness
- Check for any missed currency references

### 5. Property-Based Testing Implementation

- [ ] 5.1 Write property test for currency symbol consistency
- [ ] 5.2 Write property test for tenant configuration isolation
- [ ] 5.3 Write property test for backward compatibility

**Details for 5.1**:

- **Validates: Requirements 1.1, 1.2, 1.3**
- Test that all currency amounts with INR currency display ₹ symbol
- Generate random amounts and verify symbol consistency
- Test framework: Use existing testing setup in tenant portal

**Details for 5.2**:

- **Validates: Requirements 5.1, 5.2**
- Test that changes don't affect other applications
- Verify other apps maintain their currency settings
- Mock other application currency functions to ensure isolation

**Details for 5.3**:

- **Validates: Requirements 3.2**
- Test that existing USD tenants continue to see $ symbols
- Generate test tenants with USD currency setting
- Verify formatCurrency respects tenant-specific currency

### 6. Integration Testing and Verification

- [ ] 6.1 Test end-to-end currency display in treatment plans
- [ ] 6.2 Verify tenant configuration service integration
- [ ] 6.3 Test with different tenant currency configurations

**Details for 6.1**:

- Create test treatment plan with estimated cost
- Verify ₹ symbol displays correctly in UI
- Test with various cost amounts

**Details for 6.2**:

- Test getLocalizationConfig returns correct currency
- Test formatCurrency integration with components
- Verify caching behavior is maintained

**Details for 6.3**:

- Test with tenant configured for INR (should show ₹)
- Test with tenant configured for USD (should show $)
- Test with tenant with no currency setting (should default to INR)

### 7. Documentation and Cleanup

- [ ] 7.1 Update any relevant documentation about currency handling
- [ ] 7.2 Clean up any temporary test files or debug code
- [ ] 7.3 Verify no changes were made outside tenant portal directory

**Details for 7.1**:

- Update inline code comments if needed
- Document the currency change in relevant README files
- Update any API documentation that mentions currency

**Details for 7.2**:

- Remove any console.log statements added during development
- Clean up test files that are no longer needed
- Ensure code follows existing style guidelines

**Details for 7.3**:

- Final verification that changes are isolated to `apps/tenant/`
- Check git diff to ensure no unintended changes
- Verify shared packages remain unchanged

## Task Dependencies

```
1.1, 1.2 → 1.3 (tests depend on implementation)
2.1, 2.2 → 2.3 (tests depend on implementation)
3.1, 3.2 → 3.3 (tests depend on implementation)
4.1 → 4.2 → 4.3 (sequential search and update)
1.*, 2.*, 3.*, 4.* → 5.* (property tests need all implementations)
5.* → 6.* (integration tests after property tests)
6.* → 7.* (documentation after verification)
```

## Acceptance Criteria Mapping

- Tasks 1.\* fulfill AC-2 (Currency Formatting Service Updates)
- Tasks 2.\* fulfill AC-3 (Tenant Configuration Updates)
- Tasks 3._ and 4._ fulfill AC-1 (Hard-coded Dollar Signs Replacement) and AC-4 (Component-Level Currency Display)
- Tasks 5._ and 6._ fulfill testing requirements
- Task 7.3 fulfills AC-5 (Scope Isolation)

## Risk Mitigation

- **Task 4.1**: Comprehensive search to avoid missing any currency displays
- **Task 5.\***: Property-based testing to catch edge cases
- **Task 6.3**: Explicit testing of different tenant configurations
- **Task 7.3**: Final verification to ensure scope isolation
