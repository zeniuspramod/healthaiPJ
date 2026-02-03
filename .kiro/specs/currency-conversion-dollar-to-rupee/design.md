# Currency Conversion: Dollar to Rupee - Design Document

## Architecture Overview

This design focuses on converting currency display from Dollar ($) to Indian Rupee (₹) throughout the tenant portal while maintaining isolation from other applications and preserving existing tenant configurations.

## Design Principles

1. **Isolation**: Changes are strictly limited to the tenant portal (`apps/tenant/`)
2. **Backward Compatibility**: Existing tenant currency preferences are preserved
3. **Configuration-Driven**: Currency display respects tenant-specific settings
4. **Minimal Impact**: No database schema changes or breaking changes to shared services

## Component Design

### 1. Currency Formatting Utilities

#### Current Implementation

```typescript
// apps/tenant/lib/utils/format-utils.ts
export function formatCurrency(
  amount: number,
  currency = "USD",
  locale = "en-US",
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currency,
  }).format(amount);
}
```

#### Proposed Changes

```typescript
// apps/tenant/lib/utils/format-utils.ts
export function formatCurrency(
  amount: number,
  currency = "INR",
  locale = "en-IN",
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currency,
  }).format(amount);
}
```

### 2. Tenant Configuration Service

#### Current Implementation

```typescript
// apps/tenant/lib/services/tenant-configuration-service.ts
localization: {
    currency: tenant.currency || "USD",
    // ...
}
```

#### Proposed Changes

```typescript
// apps/tenant/lib/services/tenant-configuration-service.ts
localization: {
    currency: tenant.currency || "INR",
    // ...
}
```

### 3. Component-Level Changes

#### Treatment Plan Components

Replace hard-coded dollar symbols with rupee symbols:

```typescript
// Before
<span className="font-medium">Estimated Cost:</span> ${plan.estimatedCost}

// After
<span className="font-medium">Estimated Cost:</span> ₹{plan.estimatedCost}
```

## Implementation Strategy

### Phase 1: Utility Functions Update

1. Update default currency in `format-utils.ts` from USD to INR
2. Update default locale from en-US to en-IN
3. Update `TenantConfigurationService` default currency to INR

### Phase 2: Component Updates

1. Search for all hard-coded `$` symbols in JSX/TSX files
2. Replace with `₹` symbol
3. Ensure proper formatting is maintained

### Phase 3: Testing and Verification

1. Test currency display in treatment plans
2. Verify tenant configuration service returns correct defaults
3. Ensure existing tenants with USD setting still work correctly

## File Modification Plan

### Files to Modify

1. **apps/tenant/lib/utils/format-utils.ts**
   - Change default currency parameter from "USD" to "INR"
   - Change default locale parameter from "en-US" to "en-IN"

2. **apps/tenant/lib/services/tenant-configuration-service.ts**
   - Change default currency fallback from "USD" to "INR"

3. **apps/tenant/components/treatment-plans/treatment-plan-details-dialog.tsx**
   - Replace `${plan.estimatedCost}` with `₹{plan.estimatedCost}`

4. **Additional Components** (to be identified during implementation)
   - Search for other components with hard-coded currency symbols
   - Update as needed

### Files to Preserve

- All files outside `apps/tenant/` directory
- Database schema files
- Shared package files

## Data Flow

```
User Request → Component → formatCurrency() → Intl.NumberFormat → Display
                    ↓
            TenantConfigurationService.getLocalizationConfig()
                    ↓
            Returns tenant-specific currency (INR default)
```

## Error Handling

1. **Invalid Currency Codes**: Intl.NumberFormat will handle invalid currency codes gracefully
2. **Missing Tenant Configuration**: Fallback to INR default
3. **Null/Undefined Amounts**: Components should handle gracefully with existing error handling

## Testing Strategy

### Unit Tests

- Test `formatCurrency` function with INR currency
- Test `TenantConfigurationService` returns INR as default
- Test component rendering with rupee symbols

### Integration Tests

- Test end-to-end currency display in treatment plans
- Verify tenant-specific currency settings are respected
- Test backward compatibility with existing USD tenants

### Manual Testing

- Visual verification of currency symbols in UI
- Test with different tenant configurations
- Verify no impact on other applications

## Rollback Plan

If issues arise, changes can be easily reverted by:

1. Changing default parameters back to USD and en-US
2. Reverting hard-coded symbol changes from ₹ back to $
3. No database changes to rollback

## Performance Considerations

- No performance impact expected
- Currency formatting is already cached at component level
- Intl.NumberFormat is optimized for localization

## Security Considerations

- No security implications
- No sensitive data exposure
- No authentication/authorization changes

## Monitoring and Observability

- Monitor for any formatting errors in logs
- Track user feedback on currency display
- Monitor for any unexpected behavior in currency-related features

## Future Enhancements

1. **Multi-Currency Support**: Allow tenants to switch between currencies in UI
2. **Currency Conversion**: Add real-time currency conversion features
3. **Regional Formatting**: Support for different regional number formatting within India

## Correctness Properties

### Property 1: Currency Symbol Consistency

**Description**: All currency amounts in the tenant portal should display with the rupee symbol (₹) when using INR currency.

**Formal Specification**:

```
∀ component ∈ TenantPortalComponents, ∀ amount ∈ CurrencyAmounts:
  currency = INR → display(amount) contains "₹"
```

**Test Strategy**: Property-based test that generates random currency amounts and verifies they all display with ₹ symbol when currency is set to INR.

### Property 2: Tenant Configuration Isolation

**Description**: Currency changes in tenant portal should not affect other applications.

**Formal Specification**:

```
∀ app ∈ {auth-gateway, diagnostic-center, patient, super-admin}:
  TenantPortalCurrencyChange → app.currencyDisplay = unchanged
```

**Test Strategy**: Integration test that verifies other applications continue to use their original currency settings after tenant portal changes.

### Property 3: Backward Compatibility

**Description**: Existing tenants with USD currency setting should continue to display USD correctly.

**Formal Specification**:

```
∀ tenant ∈ ExistingTenants:
  tenant.currency = "USD" → formatCurrency(amount, tenant.currency) contains "$"
```

**Test Strategy**: Property-based test with existing tenant configurations to ensure USD tenants still see dollar symbols.

## Implementation Notes

- Use Unicode character ₹ (U+20B9) for rupee symbol
- Maintain existing error handling patterns
- Follow existing code style and conventions
- Ensure TypeScript types remain consistent
