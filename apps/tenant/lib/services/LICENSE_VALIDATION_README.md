# License Validation Service

The License Validation Service provides a robust, cached, and fault-tolerant way to validate tenant licenses and feature access in the Tenant Portal.

## Overview

This service integrates with the Super Admin Portal API to retrieve license information and provides:

- **Caching**: 5-minute TTL with 24-hour max age for performance
- **Graceful Degradation**: Falls back to cached data when API is unavailable
- **Stale Data Warnings**: Alerts users when using outdated license information
- **Batch Operations**: Efficient handling of multiple tenants
- **Type Safety**: Full TypeScript support with comprehensive interfaces

## Key Features

### 1. Feature Validation
```typescript
// Check if a tenant has access to a specific feature
const hasInpatient = await hasFeature(tenantId, 'inpatient')
```

### 2. License Retrieval
```typescript
// Get all active licenses for a tenant
const licenses = await getActiveLicenses(tenantId)
```

### 3. Cache Management
```typescript
// Get detailed information including cache status
const result = await getLicenseValidationResult(tenantId)
console.log(`Cache age: ${result.cacheAge} minutes, Stale: ${result.isStale}`)
```

### 4. Warning Messages
```typescript
// Get user-friendly warning for stale data
const warning = getStaleWarningMessage(tenantId)
if (warning) {
  showWarningBanner(warning)
}
```

## Architecture

### Caching Strategy

1. **In-Memory Cache**: Fast access with 5-minute TTL
2. **Database Cache**: Persistent fallback with 24-hour max age
3. **API Refresh**: Automatic refresh from Super Admin Portal

### Error Handling

1. **API Failures**: Gracefully falls back to cached data
2. **Cache Misses**: Returns empty results with appropriate logging
3. **Network Issues**: Implements retry logic with exponential backoff

### Performance Optimizations

1. **Concurrent Request Deduplication**: Prevents multiple API calls for the same tenant
2. **Batch Processing**: Efficient handling of multiple tenants
3. **Automatic Cleanup**: Removes expired cache entries

## Usage Examples

### Basic Feature Check
```typescript
import { hasFeature } from '@/lib/services/license-validation-service'

async function checkAccess() {
  const canUsePharmacy = await hasFeature('tenant-123', 'pharmacy')
  if (canUsePharmacy) {
    // Show pharmacy features
  }
}
```

### React Component Integration
```typescript
import { useLicenseValidation } from '@/lib/services/license-validation-service.example'

function MyComponent({ tenantId }: { tenantId: string }) {
  const { hasFeatureAccess, isLoading, warning } = useLicenseValidation(tenantId)
  
  if (isLoading) return <div>Loading...</div>
  
  return (
    <div>
      {warning && <WarningBanner message={warning} />}
      {hasFeatureAccess('inpatient') && <InpatientModule />}
    </div>
  )
}
```

### API Route Protection
```typescript
import { withLicenseValidation } from '@/lib/services/license-validation-service.example'

export default withLicenseValidation('pharmacy')(async function handler(req, res) {
  // This handler only executes if tenant has pharmacy license
  const medications = await getMedications(req.session.user.tenantId)
  res.json({ medications })
})
```

## Configuration

### Environment Variables
```env
# Super Admin API configuration (set in TenantConfig)
SUPER_ADMIN_API_URL=https://super-admin.example.com
SUPER_ADMIN_API_KEY=your-api-key

# Encryption key for sensitive data
ENCRYPTION_KEY=your-encryption-key
```

### Cache Settings
```typescript
// Configurable in the service class
const CACHE_TTL = 5 * 60 * 1000 // 5 minutes
const MAX_CACHE_AGE = 24 * 60 * 60 * 1000 // 24 hours
```

## Monitoring

### Cache Statistics
```typescript
import { LicenseValidationService } from '@/lib/services/license-validation-service'

const stats = LicenseValidationService.getCacheStats()
console.log(`Cached tenants: ${stats.size}`)
console.log(`Stale entries: ${stats.staleTenants.length}`)
```

### Health Checks
```typescript
import { healthCheckLicenseValidation } from '@/lib/services/license-validation-service.example'

const health = await healthCheckLicenseValidation(tenantId)
console.log(`Status: ${health.status}`)
```

## Error Scenarios

### API Unavailable
- Service falls back to database cache
- Shows warning about stale data
- Continues to function with last known licenses

### Cache Expired
- Attempts to refresh from API
- If API fails, shows appropriate error message
- Logs errors for monitoring

### No License Data
- Returns empty results
- Logs warning for investigation
- Provides clear error messages to users

## Best Practices

### 1. Always Handle Errors
```typescript
try {
  const hasAccess = await hasFeature(tenantId, 'feature')
  // Use hasAccess
} catch (error) {
  console.error('License check failed:', error)
  // Provide fallback behavior
}
```

### 2. Show Cache Warnings
```typescript
const warning = getStaleWarningMessage(tenantId)
if (warning) {
  // Show warning banner to users
}
```

### 3. Refresh Stale Data
```typescript
if (LicenseValidationService.isCacheStale(tenantId)) {
  // Trigger background refresh
  refreshLicenses(tenantId).catch(console.error)
}
```

### 4. Use Feature Gates
```typescript
<FeatureGate tenantId={tenantId} featureKey="inpatient">
  <InpatientManagement />
</FeatureGate>
```

## Testing

The service includes comprehensive unit tests covering:

- Feature validation logic
- Cache management
- Error handling and graceful degradation
- Batch operations
- Warning message generation

Run tests with:
```bash
npx vitest run lib/services/license-validation-service.test.ts
```

## Dependencies

- **Super Admin API Client**: For fetching license data
- **Tenant Config Service**: For storing cached data and API credentials
- **Prisma**: For database operations

## Related Services

- **Super Admin API Client**: Handles API communication
- **Tenant Config Service**: Manages tenant configuration and caching
- **Integration Configuration Service**: Similar pattern for integration data

## Troubleshooting

### Common Issues

1. **"No license data available"**
   - Check Super Admin API connectivity
   - Verify tenant configuration exists
   - Check API credentials

2. **Stale data warnings**
   - Normal during API outages
   - Check Super Admin Portal status
   - Verify network connectivity

3. **Feature access denied**
   - Verify license assignment in Super Admin Portal
   - Check feature key spelling
   - Confirm license is active

### Debug Information

Enable debug logging by setting:
```env
DEBUG=license-validation
```

This will log:
- Cache hits/misses
- API call attempts
- Error details
- Performance metrics