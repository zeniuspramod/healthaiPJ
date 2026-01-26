# Task 21 Analysis: Refactor POST /api/referring-providers

## Current Implementation Analysis

### API Route Location

`apps/diagnostic-center/app/api/referring-providers/route.ts`

### Current POST Handler Implementation

```typescript
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const body = await req.json();

    const provider = await ReferringProviderService.createProvider(
      user.tenantId,
      {
        type: body.type || "doctor",
        name: body.name,
        phone: body.phone,
        email: body.email,
        hospitalName: body.hospitalName,
        address: body.address,
        city: body.city,
        state: body.state,
        commissionType: body.commissionType || "percentage",
        commissionValue: body.commissionValue || 0,
        bankName: body.bankName,
        accountNumber: body.accountNumber,
        ifscCode: body.ifscCode,
        panNumber: body.panNumber,
      },
    );

    return NextResponse.json(provider);
  } catch (error: any) {
    console.error("Error creating provider:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 },
    );
  }
}
```

### Current Service Method

The service already has a `createProvider` method in `ReferringProviderService`:

```typescript
static async createProvider(tenantId: string, data: ReferringProviderCreateData) {
    const { db } = await getDiagnosticTenantContext(tenantId)

    const provider = await db.referringProvider.create({
        data: {
            tenantId,
            type: data.type,
            name: data.name,
            phone: data.phone,
            email: data.email,
            hospitalName: data.hospitalName,
            address: data.address,
            city: data.city,
            state: data.state,
            commissionType: data.commissionType,
            commissionValue: data.commissionValue,
            bankName: data.bankName,
            accountNumber: data.accountNumber,
            ifscCode: data.ifscCode,
            panNumber: data.panNumber,
            isActive: true
        }
    })

    return provider
}
```

## Request Schema

### Request Body Fields

- `type` (optional, defaults to 'doctor'): 'doctor' | 'hospital' | 'clinic'
- `name` (required): string
- `phone` (required): string
- `email` (optional): string
- `hospitalName` (optional): string
- `address` (optional): string
- `city` (optional): string
- `state` (optional): string
- `commissionType` (optional, defaults to 'percentage'): 'percentage' | 'fixed'
- `commissionValue` (optional, defaults to 0): number
- `bankName` (optional): string
- `accountNumber` (optional): string
- `ifscCode` (optional): string
- `panNumber` (optional): string

### Validation Rules

- No explicit validation in current implementation
- Defaults: type='doctor', commissionType='percentage', commissionValue=0
- Required fields enforced by database schema: name, phone

## Response Schema

### Success Response (200)

Returns the created provider object with all fields:

```typescript
{
  id: string;
  tenantId: string;
  type: string;
  name: string;
  phone: string;
  email: string | null;
  hospitalName: string | null;
  hospitalId: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  commissionType: string;
  commissionValue: number;
  bankName: string | null;
  accountNumber: string | null;
  ifscCode: string | null;
  panNumber: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

### Error Responses

- **401 Unauthorized**: User not authenticated or no tenantId
  - Response: `"Unauthorized"` (plain text via `new NextResponse`)
- **500 Internal Server Error**: Database or validation errors
  - Response: `{ error: 'Internal Server Error', details: error.message }`

## Database Operations

### Prisma Schema Fields (Verified)

From `packages/database/prisma/diagnostic/schema.prisma`:

- ✅ id (String, @id, @default(cuid()))
- ✅ tenantId (String)
- ✅ type (String)
- ✅ name (String)
- ✅ phone (String)
- ✅ email (String?)
- ✅ hospitalName (String?)
- ✅ hospitalId (String?)
- ✅ address (String?)
- ✅ city (String?)
- ✅ state (String?)
- ✅ commissionType (String)
- ✅ commissionValue (Float)
- ✅ bankName (String?)
- ✅ accountNumber (String?)
- ✅ ifscCode (String?)
- ✅ panNumber (String?)
- ✅ isActive (Boolean, @default(true))
- ✅ createdAt (DateTime, @default(now()))
- ✅ updatedAt (DateTime, @updatedAt)

All fields used in the service method exist in the schema.

### Database Query

Single `create` operation - no transaction needed as it's a single record creation.

## Current Issues

### API Route Issues

1. ❌ **Inconsistent error response format**: Uses `new NextResponse("Unauthorized", { status: 401 })` instead of `NextResponse.json()`
2. ❌ **Not following api-template.ts structure**: Missing proper sections and JSDoc comments
3. ❌ **No input validation**: No schema validation for request body
4. ❌ **Inconsistent authentication pattern**: Uses `getCurrentUser()` instead of `getDiagnosticTenantContext()`
5. ❌ **No rate limiting**: POST handler doesn't have rate limiting like GET handler

### Service Method Issues

The service method is already well-structured and follows proper patterns:

- ✅ Uses `getDiagnosticTenantContext()` for connection management
- ✅ Associates with tenant context
- ✅ Uses only schema fields
- ✅ Returns created provider

However, it could be improved:

- Could add input validation
- Could use the typed `CreateReferringProviderInput` interface more explicitly
- Method name could be more consistent: `createProvider` vs `createReferringProvider`

## Refactoring Plan

### Step 1: Enhance Service Method (Optional)

The existing `createProvider` method is already functional. We can:

1. Rename it to `createReferringProvider` for consistency (or keep as-is for backward compatibility)
2. Add input validation
3. Add JSDoc comments following template

**Decision**: Keep the existing method name `createProvider` for backward compatibility, but enhance with validation and JSDoc.

### Step 2: Refactor API Route

1. Follow api-template.ts structure exactly
2. Add proper validation schema using Zod
3. Use consistent error response format with `NextResponse.json()`
4. Add proper JSDoc comments
5. Add rate limiting
6. Organize imports properly (all at top)
7. Use 5-step handler pattern

### Step 3: Maintain Backward Compatibility

- Keep exact request/response schemas
- Maintain default values (type='doctor', commissionType='percentage', commissionValue=0)
- Keep same error messages and status codes
- Return same response structure

## Impacted Pages

Based on the API endpoint, this affects:

- **Referring Providers Settings Page**: Where new providers are created
- **Provider Management Interface**: Any forms that create new referring providers
- **Order Creation Flows**: Where providers might be created inline

## Testing Scenarios

### Test 1: Create provider with all fields

```bash
POST /api/referring-providers
Body: {
  "type": "doctor",
  "name": "Dr. John Smith",
  "phone": "9876543210",
  "email": "john.smith@example.com",
  "hospitalName": "City Hospital",
  "address": "123 Main St",
  "city": "Mumbai",
  "state": "Maharashtra",
  "commissionType": "percentage",
  "commissionValue": 10,
  "bankName": "HDFC Bank",
  "accountNumber": "1234567890",
  "ifscCode": "HDFC0001234",
  "panNumber": "ABCDE1234F"
}
Expected: 200 OK with created provider
```

### Test 2: Create provider with minimal fields

```bash
POST /api/referring-providers
Body: {
  "name": "Dr. Jane Doe",
  "phone": "9876543211"
}
Expected: 200 OK with defaults applied (type='doctor', commissionType='percentage', commissionValue=0)
```

### Test 3: Create hospital provider

```bash
POST /api/referring-providers
Body: {
  "type": "hospital",
  "name": "Apollo Hospital",
  "phone": "9876543212",
  "hospitalName": "Apollo Hospital",
  "commissionType": "fixed",
  "commissionValue": 500
}
Expected: 200 OK with created hospital provider
```

### Test 4: Unauthorized access

```bash
POST /api/referring-providers (no auth token)
Body: { "name": "Test", "phone": "1234567890" }
Expected: 401 Unauthorized
```

### Test 5: Invalid data

```bash
POST /api/referring-providers
Body: { "phone": "1234567890" } // missing required name
Expected: 400 Bad Request or 500 with validation error
```

## Summary

**Current State**: The API route already uses the service layer method `createProvider`, but doesn't follow the api-template.ts structure and has inconsistent error handling.

**Required Changes**:

1. Refactor API route to follow api-template.ts structure
2. Add proper validation schema
3. Add rate limiting
4. Fix error response format consistency
5. Add proper JSDoc comments
6. Optionally enhance service method with validation and better documentation

**Service Method Status**: ✅ Already exists and is functional, minor enhancements recommended

**Complexity**: Low - mainly template compliance and error handling improvements
