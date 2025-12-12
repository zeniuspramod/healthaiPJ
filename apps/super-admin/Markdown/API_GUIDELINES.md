# API Response Structure Guidelines

## Standard Response Formats

### List Endpoints

All list endpoints should return a consistent structure with resource-specific property names:

```typescript
{
  [resourceName]: Array<Resource>,  // e.g., "tenants", "subscriptions", "licenses"
  total?: number,                    // Total count for pagination
  page?: number,                     // Current page number
  pageSize?: number,                 // Items per page
  totalPages?: number                // Total number of pages
}
```

**Examples:**

```typescript
// GET /api/tenants
{
  tenants: [...],
  total: 100,
  page: 1,
  pageSize: 20,
  totalPages: 5
}

// GET /api/subscriptions
{
  subscriptions: [...],
  total: 50,
  page: 1,
  pageSize: 20,
  totalPages: 3
}

// GET /api/licenses
{
  licenses: [...],
  total: 25
}
```

### Single Resource Endpoints

Single resource endpoints should return the resource directly:

```typescript
// GET /api/tenants/[id]
{
  id: "...",
  name: "...",
  // ... other tenant fields
}

// POST /api/tenants
{
  id: "...",
  name: "...",
  // ... other tenant fields
}
```

### Error Responses

All error responses should follow this structure:

```typescript
{
  error: {
    code: string,        // e.g., "VALIDATION_ERROR", "NOT_FOUND", "INTERNAL_ERROR"
    message: string,     // Human-readable error message
    field?: string       // Optional: specific field that caused the error
  }
}
```

**Examples:**

```typescript
// Validation error
{
  error: {
    code: "VALIDATION_ERROR",
    message: "Missing required field: email",
    field: "email"
  }
}

// Not found error
{
  error: {
    code: "NOT_FOUND",
    message: "Tenant not found"
  }
}

// Internal error
{
  error: {
    code: "INTERNAL_ERROR",
    message: "Failed to fetch tenants"
  }
}
```

## Rationale

### Why Resource-Specific Names?

1. **Self-documenting**: `tenants` is more explicit than `data`
2. **Type safety**: TypeScript can infer the correct type more easily
3. **Consistency**: Each endpoint clearly indicates what resource it returns
4. **Frontend clarity**: Components know exactly what property to destructure

### Why Not Generic `data`?

While `{ data, total }` is simpler, it has drawbacks:
- Less explicit about what's being returned
- Harder to type correctly in TypeScript
- Can lead to confusion when dealing with multiple resources

## Migration Notes

### Old Portal (Deprecated)

The old portal at `/app/super-admin` uses `{ data, total }`. This will be deprecated and should not be used as a reference.

### New Portal (Current)

The new standalone portal at `/super-admin-portal` uses resource-specific names and should be the standard going forward.

## Implementation Checklist

- [x] Document standard response structure
- [ ] Update all tenant API routes to use `{ tenants, total }`
- [ ] Update all subscription API routes to use `{ subscriptions, total }`
- [ ] Update all license API routes to use `{ licenses, total }`
- [ ] Update frontend components to expect resource-specific names
- [ ] Add TypeScript types for standard responses
