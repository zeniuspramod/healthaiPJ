# Subdomain Foundation Design

## Overview

This document outlines the foundation for subdomain-based tenant routing by capturing subdomain information during tenant creation. This approach allows us to lay the groundwork for future subdomain authentication routing while maintaining current functionality.

## Approach: Progressive Foundation

### Phase 1: Capture Subdomain (Current Implementation)
- Add subdomain field to tenant creation wizard
- Store subdomain in Super Admin database
- Validate subdomain availability and format
- No impact on current authentication flow

### Phase 2: Subdomain Routing (Future Implementation)
- Implement subdomain-based authentication routing
- Use stored subdomain data for tenant identification
- Migrate from environment-based to subdomain-based approach

## Database Schema Changes

### Enhanced Tenant Model

```prisma
model Tenant {
  id                  String   @id @default(cuid())
  name                String
  email               String   @unique
  
  // Existing fields...
  deploymentModel     String   @default("shared")
  
  // NEW: Subdomain Foundation Fields
  subdomain           String?  @unique // e.g., "hospital1"
  subdomainStatus     String?  @default("active") // active, reserved, suspended
  subdomainReservedAt DateTime?
  
  // Existing database fields...
  databaseHost        String?
  databasePort        Int?
  // ... other fields
  
  @@index([subdomain])
  @@map("tenants")
}
```

### Subdomain Status Values

- **`active`**: Subdomain is active and can be used for routing
- **`reserved`**: Subdomain is reserved but not yet active
- **`suspended`**: Subdomain is temporarily disabled

## Subdomain Validation Service

### SubdomainService Implementation

```typescript
// lib/services/subdomain-service.ts
export class SubdomainService {
  // Reserved subdomains that cannot be used by tenants
  private static readonly RESERVED_SUBDOMAINS = [
    'www', 'api', 'admin', 'app', 'mail', 'email', 'smtp', 'pop', 'imap',
    'ftp', 'sftp', 'ssh', 'vpn', 'cdn', 'static', 'assets', 'media',
    'blog', 'news', 'help', 'support', 'docs', 'status', 'health',
    'test', 'staging', 'dev', 'demo', 'sandbox', 'beta', 'alpha',
    'portal', 'dashboard', 'console', 'panel', 'control', 'manage',
    'secure', 'ssl', 'tls', 'auth', 'login', 'signup', 'register',
    'billing', 'payment', 'invoice', 'account', 'profile', 'settings'
  ]

  /**
   * Validate subdomain format
   */
  static validateSubdomainFormat(subdomain: string): {
    valid: boolean
    errors: string[]
  } {
    const errors: string[] = []

    // Check length (3-63 characters)
    if (subdomain.length < 3) {
      errors.push('Subdomain must be at least 3 characters long')
    }
    if (subdomain.length > 63) {
      errors.push('Subdomain must be no more than 63 characters long')
    }

    // Check format (alphanumeric and hyphens, no consecutive hyphens)
    if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(subdomain)) {
      errors.push('Subdomain can only contain lowercase letters, numbers, and hyphens')
    }

    // Check for consecutive hyphens
    if (subdomain.includes('--')) {
      errors.push('Subdomain cannot contain consecutive hyphens')
    }

    // Check start/end characters
    if (subdomain.startsWith('-') || subdomain.endsWith('-')) {
      errors.push('Subdomain cannot start or end with a hyphen')
    }

    // Check reserved words
    if (this.RESERVED_SUBDOMAINS.includes(subdomain.toLowerCase())) {
      errors.push('This subdomain is reserved and cannot be used')
    }

    return {
      valid: errors.length === 0,
      errors
    }
  }

  /**
   * Check if subdomain is available
   */
  static async checkSubdomainAvailability(subdomain: string): Promise<{
    available: boolean
    suggestions?: string[]
  }> {
    // First validate format
    const validation = this.validateSubdomainFormat(subdomain)
    if (!validation.valid) {
      return { available: false }
    }

    // Check if subdomain exists in database
    const existingTenant = await prisma.tenant.findUnique({
      where: { subdomain: subdomain.toLowerCase() }
    })

    if (existingTenant) {
      // Generate suggestions
      const suggestions = await this.generateSubdomainSuggestions(subdomain)
      return { available: false, suggestions }
    }

    return { available: true }
  }

  /**
   * Generate subdomain suggestions
   */
  private static async generateSubdomainSuggestions(baseSubdomain: string): Promise<string[]> {
    const suggestions: string[] = []
    const base = baseSubdomain.toLowerCase()

    // Try with numbers
    for (let i = 1; i <= 5; i++) {
      const suggestion = `${base}${i}`
      const available = await this.checkSubdomainAvailability(suggestion)
      if (available.available) {
        suggestions.push(suggestion)
      }
    }

    // Try with common suffixes
    const suffixes = ['app', 'portal', 'health', 'care', 'med']
    for (const suffix of suffixes) {
      const suggestion = `${base}-${suffix}`
      if (suggestion.length <= 63) {
        const available = await this.checkSubdomainAvailability(suggestion)
        if (available.available) {
          suggestions.push(suggestion)
        }
      }
    }

    return suggestions.slice(0, 3) // Return top 3 suggestions
  }

  /**
   * Reserve subdomain for a tenant
   */
  static async reserveSubdomain(tenantId: string, subdomain: string): Promise<void> {
    const availability = await this.checkSubdomainAvailability(subdomain)
    if (!availability.available) {
      throw new Error('Subdomain is not available')
    }

    await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        subdomain: subdomain.toLowerCase(),
        subdomainStatus: 'reserved',
        subdomainReservedAt: new Date()
      }
    })
  }

  /**
   * Activate reserved subdomain
   */
  static async activateSubdomain(tenantId: string): Promise<void> {
    await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        subdomainStatus: 'active'
      }
    })
  }
}
```

## UI Components

### Enhanced Database Config Step

```typescript
// components/super-admin/wizard-steps/database-config-step.tsx
export function DatabaseConfigStep({ data, onUpdate }: DatabaseConfigStepProps) {
  const [subdomain, setSubdomain] = useState(data.subdomain || '')
  const [subdomainStatus, setSubdomainStatus] = useState<'checking' | 'available' | 'taken' | 'invalid'>('checking')
  const [suggestions, setSuggestions] = useState<string[]>([])

  // Debounced subdomain availability check
  const checkAvailability = useCallback(
    debounce(async (value: string) => {
      if (!value) {
        setSubdomainStatus('checking')
        return
      }

      try {
        const response = await fetch(`/api/subdomains/check?subdomain=${value}`)
        const result = await response.json()

        if (result.available) {
          setSubdomainStatus('available')
          setSuggestions([])
        } else {
          setSubdomainStatus('taken')
          setSuggestions(result.suggestions || [])
        }
      } catch (error) {
        setSubdomainStatus('invalid')
      }
    }, 500),
    []
  )

  useEffect(() => {
    checkAvailability(subdomain)
  }, [subdomain, checkAvailability])

  return (
    <div className="space-y-6">
      {/* Subdomain Section */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium">Tenant Portal URL</h3>
        
        <div className="space-y-2">
          <Label htmlFor="subdomain">Subdomain</Label>
          <div className="flex items-center space-x-2">
            <Input
              id="subdomain"
              value={subdomain}
              onChange={(e) => setSubdomain(e.target.value.toLowerCase())}
              placeholder="hospital-name"
              className="flex-1"
            />
            <span className="text-sm text-gray-500">.healthai.com</span>
          </div>
          
          {/* Subdomain Status */}
          {subdomain && (
            <div className="mt-2">
              {subdomainStatus === 'checking' && (
                <div className="flex items-center text-sm text-gray-500">
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Checking availability...
                </div>
              )}
              
              {subdomainStatus === 'available' && (
                <div className="flex items-center text-sm text-green-600">
                  <CheckCircle className="w-4 h-4 mr-2" />
                  {subdomain}.healthai.com is available!
                </div>
              )}
              
              {subdomainStatus === 'taken' && (
                <div className="space-y-2">
                  <div className="flex items-center text-sm text-red-600">
                    <XCircle className="w-4 h-4 mr-2" />
                    {subdomain}.healthai.com is not available
                  </div>
                  {suggestions.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-sm text-gray-600">Try these instead:</p>
                      <div className="flex flex-wrap gap-2">
                        {suggestions.map((suggestion) => (
                          <button
                            key={suggestion}
                            onClick={() => setSubdomain(suggestion)}
                            className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                          >
                            {suggestion}.healthai.com
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          
          {/* Preview */}
          {subdomain && subdomainStatus === 'available' && (
            <div className="p-3 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">
                Your tenant portal will be available at:{' '}
                <strong>https://{subdomain}.healthai.com</strong>
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Database Configuration Section (existing) */}
      {data.deploymentModel === 'isolated' && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium">Database Configuration</h3>
          {/* Existing database configuration fields */}
        </div>
      )}
    </div>
  )
}
```

## API Endpoints

### Subdomain Availability Check

```typescript
// app/api/subdomains/check/route.ts
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const subdomain = searchParams.get('subdomain')

    if (!subdomain) {
      return NextResponse.json(
        { error: 'Subdomain parameter is required' },
        { status: 400 }
      )
    }

    const result = await SubdomainService.checkSubdomainAvailability(subdomain)
    
    return NextResponse.json(result)
  } catch (error) {
    console.error('Error checking subdomain availability:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
```

### Enhanced Tenant Creation

```typescript
// app/api/tenants/route.ts (enhanced)
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { subdomain, ...tenantData } = body

    // Validate subdomain if provided
    if (subdomain) {
      const availability = await SubdomainService.checkSubdomainAvailability(subdomain)
      if (!availability.available) {
        return NextResponse.json(
          { error: 'Subdomain is not available' },
          { status: 400 }
        )
      }
    }

    // Create tenant with subdomain
    const tenant = await prisma.tenant.create({
      data: {
        ...tenantData,
        subdomain: subdomain?.toLowerCase(),
        subdomainStatus: subdomain ? 'active' : null,
        subdomainReservedAt: subdomain ? new Date() : null
      }
    })

    return NextResponse.json(tenant)
  } catch (error) {
    console.error('Error creating tenant:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
```

## Benefits of This Approach

### 1. Future-Proof Foundation
- Captures subdomain data needed for future routing
- No breaking changes to current functionality
- Smooth migration path to subdomain-based authentication

### 2. User Experience
- Tenants can choose their branded subdomain during onboarding
- Real-time availability checking
- Helpful suggestions when subdomain is taken
- Clear preview of final portal URL

### 3. Data Integrity
- Unique constraint prevents subdomain conflicts
- Reserved subdomain list prevents system conflicts
- Proper validation ensures DNS-compatible subdomains

### 4. Operational Benefits
- Easy to identify tenants by subdomain
- Clear tenant branding in URLs
- Simplified support and troubleshooting

## Migration Strategy

### Current State (Phase 1)
```
Tenant Creation:
1. Enter tenant details
2. Choose deployment model
3. Enter subdomain (new)
4. Configure database (if isolated)
5. Create tenant with subdomain stored

Authentication:
- Still uses TENANT_ID environment variable
- Subdomain stored but not used for routing
```

### Future State (Phase 2)
```
Tenant Creation:
1. Enter tenant details
2. Choose deployment model  
3. Enter subdomain
4. Configure database (if isolated)
5. Create tenant with subdomain

Authentication:
- Extract tenant from subdomain
- Query Super Admin API for tenant config
- Route to appropriate database
```

## Testing Strategy

### Unit Tests
```typescript
describe('SubdomainService', () => {
  it('should validate subdomain format correctly', () => {
    expect(SubdomainService.validateSubdomainFormat('valid-name')).toEqual({
      valid: true,
      errors: []
    })
    
    expect(SubdomainService.validateSubdomainFormat('www')).toEqual({
      valid: false,
      errors: ['This subdomain is reserved and cannot be used']
    })
  })

  it('should check subdomain availability', async () => {
    const result = await SubdomainService.checkSubdomainAvailability('test-hospital')
    expect(result).toHaveProperty('available')
  })
})
```

### Integration Tests
```typescript
describe('Subdomain API', () => {
  it('should return availability status', async () => {
    const response = await fetch('/api/subdomains/check?subdomain=test')
    const result = await response.json()
    
    expect(result).toHaveProperty('available')
  })

  it('should create tenant with subdomain', async () => {
    const tenant = await createTenant({
      name: 'Test Hospital',
      subdomain: 'test-hospital'
    })
    
    expect(tenant.subdomain).toBe('test-hospital')
    expect(tenant.subdomainStatus).toBe('active')
  })
})
```

## Conclusion

This subdomain foundation approach provides:

- ✅ **Progressive Implementation**: Lays groundwork without breaking changes
- ✅ **User-Friendly**: Intuitive subdomain selection during onboarding
- ✅ **Future-Ready**: Enables smooth migration to subdomain routing
- ✅ **Robust Validation**: Prevents conflicts and ensures DNS compatibility
- ✅ **Operational Benefits**: Improved tenant identification and branding

The foundation is ready to support future subdomain-based authentication routing while providing immediate value through branded tenant URLs.