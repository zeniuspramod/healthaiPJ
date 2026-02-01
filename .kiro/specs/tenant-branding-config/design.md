# Tenant Branding & Configuration - Design Document

**Feature Name**: Tenant Branding & Configuration  
**Date**: February 1, 2026  
**Status**: Draft  
**Priority**: High

---

## Overview

This feature enables diagnostic centers to manage their business branding information (logo, legal name, address, GSTIN, contact details) through a self-service settings page. The branding information will be displayed on all lab and imaging reports, providing professional appearance and compliance with Indian tax regulations.

The implementation extends the existing `TenantConfig` model in the diagnostic schema, adds a new settings page in the diagnostic center app, provides API endpoints for configuration management and logo uploads, and updates report viewer dialogs to display branding information.

---

## Architecture

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                    Diagnostic Center App                     │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Settings Page (/dashboard/settings/branding)        │  │
│  │  - BrandingConfigForm Component                      │  │
│  │  - Logo Upload Component                             │  │
│  │  - Form Validation (Zod)                             │  │
│  └──────────────────────────────────────────────────────┘  │
│                          │                                   │
│                          ▼                                   │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  API Routes                                           │  │
│  │  - GET  /api/settings/branding                       │  │
│  │  - PUT  /api/settings/branding                       │  │
│  │  - POST /api/settings/branding/logo                  │  │
│  │  - DELETE /api/settings/branding/logo                │  │
│  └──────────────────────────────────────────────────────┘  │
│                          │                                   │
└──────────────────────────┼───────────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                    Service Layer                             │
│  (@healthai/services)                                        │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────┐  │
│  │  DiagnosticConfigService (Extended)                  │  │
│  │  - getBrandingConfig()                               │  │
│  │  - updateBrandingConfig()                            │  │
│  │  - uploadLogo()                                      │  │
│  │  - deleteLogo()                                      │  │
│  └──────────────────────────────────────────────────────┘  │
│                          │                                   │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  StorageService                                       │  │
│  │  - uploadFile()                                       │  │
│  │  - deleteFile()                                       │  │
│  │  - getSignedUrl()                                     │  │
│  └──────────────────────────────────────────────────────┘  │
└──────────────────────────┼───────────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                    Data Layer                                │
│  (@healthai/database)                                        │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────┐  │
│  │  TenantConfig (Diagnostic Schema)                    │  │
│  │  - Extended with branding fields                     │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                    Report Viewers                            │
├─────────────────────────────────────────────────────────────┤
│  - ReportReviewDialog (Lab Reports)                         │
│  - ImagingReportReviewDialog (Imaging Reports)              │
│  - Display: Logo, Legal Name, Address, GSTIN, Contact      │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow

**Configuration Retrieval:**

1. User navigates to `/dashboard/settings/branding`
2. Page component calls `GET /api/settings/branding`
3. API route calls `DiagnosticConfigService.getBrandingConfig(tenantId)`
4. Service queries `TenantConfig` table via Prisma
5. Configuration returned to UI

**Configuration Update:**

1. User edits form and clicks "Save Changes"
2. Form validates data using Zod schema
3. Component calls `PUT /api/settings/branding` with validated data
4. API route validates request and calls `DiagnosticConfigService.updateBrandingConfig()`
5. Service updates `TenantConfig` record
6. Success response returned to UI

**Logo Upload:**

1. User selects image file (PNG/JPG/SVG, max 2MB)
2. Component validates file size and type
3. Component calls `POST /api/settings/branding/logo` with FormData
4. API route extracts file, validates, converts to Buffer
5. API calls `DiagnosticConfigService.uploadLogo()`
6. Service calls `StorageService.uploadFile()` with path `tenants/{tenantId}/branding/logo.{ext}`
7. Storage service uploads to cloud provider (S3/GCS)
8. Service updates `TenantConfig.logoUrl` with cloud URL
9. Logo URL returned to UI

**Logo Deletion:**

1. User clicks "Remove Logo"
2. Component calls `DELETE /api/settings/branding/logo`
3. API route calls `DiagnosticConfigService.deleteLogo()`
4. Service calls `StorageService.deleteFile()` to remove from cloud
5. Service sets `TenantConfig.logoUrl` to null
6. Success response returned to UI

**Report Display:**

1. Report viewer dialog opens (lab or imaging)
2. Dialog fetches report data including tenant config
3. Report header displays: logo (if available), legal name, address, GSTIN, contact info
4. Print/PDF generation includes branding

---

## Components and Interfaces

### Frontend Components

#### 1. BrandingConfigPage

**Location**: `apps/diagnostic-center/app/dashboard/settings/branding/page.tsx`

**Purpose**: Server component that renders the branding configuration page

**Responsibilities**:

- Fetch initial branding configuration
- Render page layout with BrandingConfigForm
- Handle authentication check

**Props**: None (uses server-side session)

**Example**:

```typescript
export default async function BrandingConfigPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  return (
    <div className="container mx-auto py-6">
      <h1>Branding & Configuration</h1>
      <BrandingConfigForm />
    </div>
  )
}
```

#### 2. BrandingConfigForm

**Location**: `apps/diagnostic-center/components/settings/branding-config-form.tsx`

**Purpose**: Client component for editing branding configuration

**Responsibilities**:

- Display current branding configuration
- Handle form input and validation
- Submit configuration updates
- Handle logo upload/delete
- Display success/error messages

**State**:

```typescript
interface BrandingFormData {
  legalName: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  gstin: string;
  phone: string;
  email: string;
  logoUrl: string | null;
}
```

**Key Methods**:

- `handleFieldChange(field, value)` - Update form field
- `handleSubmit()` - Validate and submit form
- `handleLogoUpload(file)` - Upload logo file
- `handleLogoDelete()` - Remove logo
- `validateGSTIN(gstin)` - Validate GSTIN format

#### 3. LogoUpload

**Location**: `apps/diagnostic-center/components/settings/logo-upload.tsx`

**Purpose**: Component for logo file upload with preview

**Responsibilities**:

- File input with drag-and-drop
- File validation (type, size)
- Image preview
- Upload progress indicator

**Props**:

```typescript
interface LogoUploadProps {
  currentLogoUrl?: string | null;
  onUpload: (file: File) => Promise<void>;
  onDelete: () => Promise<void>;
  isUploading: boolean;
}
```

### API Routes

#### 1. GET /api/settings/branding

**Purpose**: Retrieve current branding configuration

**Authentication**: Required (admin role)

**Response**:

```typescript
{
  legalName: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
  gstin: string;
  phone: string;
  email: string;
  logoUrl: string | null;
  updatedAt: string;
}
```

**Error Responses**:

- 401: Unauthorized
- 404: Configuration not found
- 500: Server error

#### 2. PUT /api/settings/branding

**Purpose**: Update branding configuration

**Authentication**: Required (admin role)

**Request Body**:

```typescript
{
  legalName: string
  addressLine1: string
  addressLine2?: string
  city: string
  state: string
  postalCode: string
  gstin: string  // Format: ^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$
  phone: string
  email: string
}
```

**Validation**:

- All required fields must be present
- GSTIN must match Indian tax format
- Email must be valid format
- Phone must be valid format
- Postal code must be 6 digits

**Response**: Updated configuration object

**Error Responses**:

- 400: Validation error
- 401: Unauthorized
- 404: Configuration not found
- 500: Server error

#### 3. POST /api/settings/branding/logo

**Purpose**: Upload logo image

**Authentication**: Required (admin role)

**Request**: multipart/form-data with file field

**Validation**:

- File type: PNG, JPG, JPEG, SVG
- Max size: 2MB
- File must be present

**Processing**:

1. Extract file from FormData
2. Validate file type and size
3. Generate unique filename: `logo-{timestamp}.{ext}`
4. Convert to Buffer
5. Upload to storage: `tenants/{tenantId}/branding/logo-{timestamp}.{ext}`
6. Update TenantConfig.logoUrl
7. Return logo URL

**Response**:

```typescript
{
  logoUrl: string;
  message: string;
}
```

**Error Responses**:

- 400: Invalid file type or size
- 401: Unauthorized
- 500: Upload failed

#### 4. DELETE /api/settings/branding/logo

**Purpose**: Remove logo image

**Authentication**: Required (admin role)

**Processing**:

1. Get current logoUrl from TenantConfig
2. Delete file from storage
3. Set TenantConfig.logoUrl to null
4. Return success

**Response**:

```typescript
{
  message: string;
}
```

**Error Responses**:

- 401: Unauthorized
- 404: No logo to delete
- 500: Deletion failed

### Service Layer

#### DiagnosticConfigService Extensions

**New Methods**:

```typescript
class DiagnosticConfigService {
  /**
   * Get branding configuration
   * Returns all branding-related fields
   */
  static async getBrandingConfig(tenantId: string): Promise<BrandingConfig>;

  /**
   * Update branding configuration
   * Updates branding fields only
   */
  static async updateBrandingConfig(
    tenantId: string,
    data: UpdateBrandingInput,
  ): Promise<TenantConfig>;

  /**
   * Upload logo and update configuration
   * Handles file upload and database update
   */
  static async uploadLogo(
    tenantId: string,
    filename: string,
    fileBuffer: Buffer,
    contentType: string,
  ): Promise<string>;

  /**
   * Delete logo and update configuration
   * Removes file from storage and clears logoUrl
   */
  static async deleteLogo(tenantId: string): Promise<void>;
}
```

**Type Definitions**:

```typescript
interface BrandingConfig {
  legalName: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  gstin: string | null;
  phone: string | null;
  email: string | null;
  logoUrl: string | null;
  updatedAt: Date;
}

interface UpdateBrandingInput {
  legalName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  gstin: string;
  phone: string;
  email: string;
}
```

---

## Data Models

### Database Schema Changes

**Extend TenantConfig Model** (Diagnostic Schema):

```prisma
model TenantConfig {
  id         String @id @default(cuid())
  tenantId   String @unique
  tenantName String

  // Existing fields...
  deploymentModel          String  @default("shared")
  databaseConnectionString String?
  superAdminApiUrl         String
  superAdminApiKey         String
  timezone                 String  @default("UTC")
  workingHoursStart        String  @default("09:00")
  workingHoursEnd          String  @default("17:00")
  currency                 String  @default("INR")
  dateFormat               String  @default("DD/MM/YYYY")
  systemOfMeasurement      String  @default("metric")
  cachedLicenses           Json?
  cachedIntegrations       Json?
  lastLicenseSync          DateTime?
  lastIntegrationSync      DateTime?

  // NEW: Branding fields
  legalName     String?  // Legal business name for reports
  addressLine1  String?  // Primary address
  addressLine2  String?  // Secondary address (optional)
  city          String?  // City
  state         String?  // State
  postalCode    String?  // 6-digit postal code
  gstin         String?  // GST Identification Number (15 chars)
  phone         String?  // Contact phone
  email         String?  // Contact email
  logoUrl       String?  // Cloud storage URL for logo

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@map("tenant_config")
}
```

**Migration Steps**:

1. Add new fields to schema with nullable types
2. Generate Prisma client: `npm run db:generate`
3. Push schema changes: `npm run db:push`
4. Existing records will have null values for new fields
5. No data migration needed (fields are optional)

### Validation Schemas

**Zod Schema for Branding Configuration**:

```typescript
import { z } from "zod";

// GSTIN format: 22AAAAA0000A1Z5
// Pattern: 2 digits (state code) + 5 letters (PAN) + 4 digits + 1 letter + 1 alphanumeric + Z + 1 alphanumeric
const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const BrandingConfigSchema = z.object({
  legalName: z.string().min(1, "Legal name is required").max(200),
  addressLine1: z.string().min(1, "Address line 1 is required").max(200),
  addressLine2: z.string().max(200).optional(),
  city: z.string().min(1, "City is required").max(100),
  state: z.string().min(1, "State is required").max(100),
  postalCode: z.string().regex(/^[0-9]{6}$/, "Postal code must be 6 digits"),
  gstin: z
    .string()
    .regex(gstinRegex, "Invalid GSTIN format. Example: 22AAAAA0000A1Z5"),
  phone: z.string().min(10, "Phone number must be at least 10 digits").max(15),
  email: z.string().email("Invalid email format"),
});

export type BrandingConfigInput = z.infer<typeof BrandingConfigSchema>;
```

---

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property 1: Configuration Update Persistence

_For any_ valid branding configuration data (legal name, address fields, contact information), updating the tenant configuration should result in all provided fields being persisted and retrievable in subsequent queries.

**Validates: Requirements US-2.1, US-2.2, US-2.4, US-2.7**

**Rationale**: This property ensures that configuration updates are atomic and consistent. When a tenant updates their branding information, all changes must be saved together and immediately available for retrieval. This is critical for maintaining data integrity and ensuring reports display current information.

### Property 2: GSTIN Format Validation

_For any_ string, if it matches the Indian GSTIN format (2 digits + 5 letters + 4 digits + 1 letter + 1 alphanumeric + Z + 1 alphanumeric), it should be accepted as a valid GSTIN; otherwise, it should be rejected with a validation error.

**Validates: Requirements US-2.3**

**Rationale**: GSTIN validation is critical for Indian tax compliance. The format is strictly defined by the Indian tax authority, and reports with invalid GSTINs could cause legal issues. This property ensures that only properly formatted GSTINs are stored in the system.

### Property 3: Logo Upload Validation

_For any_ file, if it is a PNG, JPG, JPEG, or SVG file with size ≤ 2MB, the upload should succeed and return a valid storage URL; if the file type is unsupported or size > 2MB, the upload should be rejected with an appropriate error.

**Validates: Requirements US-3.1, US-3.2**

**Rationale**: File upload validation prevents storage abuse and ensures logos are in supported formats. The 2MB limit balances image quality with storage costs and page load performance. This property ensures consistent validation across all upload attempts.

### Property 4: Logo Replacement

_For any_ tenant with an existing logo, uploading a new logo should replace the old logoUrl in the configuration, and the old logo file should be removed from storage.

**Validates: Requirements US-3.5**

**Rationale**: Logo replacement must be atomic to prevent orphaned files in storage and ensure the configuration always points to a valid logo. This property ensures that logo updates don't leave behind unused files that consume storage space.

### Property 5: Logo Deletion

_For any_ tenant with a logo, deleting the logo should set the logoUrl field to null in the configuration and remove the logo file from storage.

**Validates: Requirements US-3.6**

**Rationale**: Logo deletion must clean up both the database reference and the storage file to prevent orphaned resources. This property ensures complete cleanup when a tenant removes their logo.

### Property 6: Branding Data Inclusion in Reports

_For any_ lab or imaging report request, the response should include all available branding fields (logo URL, legal name, address, GSTIN, contact information) from the tenant configuration.

**Validates: Requirements US-3.7, US-4.1, US-4.2**

**Rationale**: Reports must consistently display branding information to maintain professional appearance and compliance. This property ensures that report APIs always include branding data, regardless of which fields are populated in the configuration.

---

## Error Handling

### Validation Errors

**Client-Side Validation**:

- Form validation using Zod schema before submission
- Real-time GSTIN format validation with visual feedback
- File type and size validation before upload
- Display inline error messages for each field

**Server-Side Validation**:

- Re-validate all inputs using Zod schema
- Return 400 Bad Request with detailed error messages
- Error response format:

```typescript
{
  error: string,
  details: Array<{
    field: string,
    message: string
  }>
}
```

### File Upload Errors

**Validation Failures**:

- Invalid file type → 400 with message "File type must be PNG, JPG, or SVG"
- File too large → 400 with message "File size must not exceed 2MB"
- Missing file → 400 with message "No file provided"

**Storage Failures**:

- Upload failure → 500 with message "Failed to upload logo. Please try again."
- Storage service unavailable → 500 with message "Storage service is not configured"

**Cleanup on Failure**:

- If storage upload succeeds but database update fails, delete uploaded file
- If database update succeeds but old logo deletion fails, log warning but continue

### Database Errors

**Configuration Not Found**:

- Return 404 with message "Tenant configuration not found"
- This should rarely happen as config is created during tenant onboarding

**Update Conflicts**:

- Use Prisma's optimistic locking (updatedAt field)
- If concurrent update detected, return 409 Conflict
- Client should refetch and retry

**Connection Errors**:

- Database unavailable → 500 with message "Database connection failed"
- Timeout → 500 with message "Request timeout. Please try again."

### Authentication & Authorization Errors

**Unauthorized Access**:

- No session → 401 with message "Unauthorized"
- Invalid tenant → 401 with message "Invalid tenant"

**Insufficient Permissions**:

- Non-admin user → 403 with message "Admin access required"

### Error Logging

**Log Levels**:

- Validation errors → INFO (expected user errors)
- Storage errors → ERROR (infrastructure issues)
- Database errors → ERROR (infrastructure issues)
- Authentication errors → WARN (potential security issues)

**Log Format**:

```typescript
console.error("[BrandingConfig] Error:", {
  operation: "updateConfig" | "uploadLogo" | "deleteLogo",
  tenantId: string,
  error: string,
  stack: string,
});
```

---

## Testing Strategy

### Dual Testing Approach

This feature requires both **unit tests** and **property-based tests** for comprehensive coverage:

**Unit Tests** focus on:

- Specific examples of valid configurations
- Edge cases (empty optional fields, minimum/maximum lengths)
- Error conditions (invalid GSTIN, oversized files)
- Integration points (API routes, service methods)

**Property Tests** focus on:

- Universal properties across all valid inputs
- GSTIN format validation with random valid/invalid inputs
- File upload validation with various file types and sizes
- Configuration persistence with random valid data
- Logo replacement and deletion with various states

### Property-Based Testing Configuration

**Library**: fast-check (already used in super-admin app)

**Configuration**:

- Minimum 100 iterations per property test
- Each test tagged with feature name and property number
- Tag format: `Feature: tenant-branding-config, Property {N}: {property_text}`

**Example Property Test**:

```typescript
import fc from "fast-check";

describe("Feature: tenant-branding-config, Property 2: GSTIN Format Validation", () => {
  it("should accept valid GSTIN formats", () => {
    fc.assert(
      fc.property(
        fc.tuple(
          fc.integer({ min: 10, max: 37 }), // State code
          fc.stringOf(fc.constantFrom(..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"), {
            minLength: 5,
            maxLength: 5,
          }), // PAN letters
          fc.integer({ min: 0, max: 9999 }), // 4 digits
          fc.constantFrom(..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"), // 1 letter
          fc.constantFrom(..."123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"), // 1 alphanumeric
          fc.constantFrom(..."0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"), // Last alphanumeric
        ),
        ([state, pan, digits, letter, alpha1, alpha2]) => {
          const gstin = `${state.toString().padStart(2, "0")}${pan}${digits.toString().padStart(4, "0")}${letter}${alpha1}Z${alpha2}`;
          const result = BrandingConfigSchema.safeParse({
            gstin /* other required fields */,
          });
          expect(result.success).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });
});
```

### Unit Test Coverage

**API Routes** (`apps/diagnostic-center/app/api/settings/branding/`):

- GET: Returns configuration for authenticated user
- GET: Returns 401 for unauthenticated user
- PUT: Updates configuration with valid data
- PUT: Returns 400 for invalid GSTIN
- PUT: Returns 400 for missing required fields
- POST logo: Uploads valid PNG file
- POST logo: Rejects file > 2MB
- POST logo: Rejects unsupported file type
- DELETE logo: Removes existing logo
- DELETE logo: Returns 404 when no logo exists

**Service Layer** (`packages/services/src/diagnostic/config/`):

- getBrandingConfig: Returns all branding fields
- getBrandingConfig: Returns null values for unpopulated fields
- updateBrandingConfig: Updates all provided fields
- updateBrandingConfig: Preserves unprovided fields
- updateBrandingConfig: Throws error for non-existent tenant
- uploadLogo: Uploads file and updates logoUrl
- uploadLogo: Replaces existing logo
- uploadLogo: Cleans up on failure
- deleteLogo: Removes file and clears logoUrl
- deleteLogo: Handles missing logo gracefully

**Components** (`apps/diagnostic-center/components/settings/`):

- BrandingConfigForm: Displays current configuration
- BrandingConfigForm: Validates GSTIN format on blur
- BrandingConfigForm: Shows error for invalid postal code
- BrandingConfigForm: Submits valid form data
- BrandingConfigForm: Displays success message on save
- LogoUpload: Validates file type before upload
- LogoUpload: Validates file size before upload
- LogoUpload: Displays preview of uploaded logo
- LogoUpload: Handles upload errors gracefully

**Report Dialogs**:

- ReportReviewDialog: Displays logo when available
- ReportReviewDialog: Displays all branding fields
- ReportReviewDialog: Handles missing branding gracefully
- ImagingReportReviewDialog: Displays logo when available
- ImagingReportReviewDialog: Displays all branding fields

### Integration Tests

**End-to-End Flows**:

1. Complete configuration update flow (form → API → database → retrieval)
2. Logo upload flow (file selection → upload → storage → database → display)
3. Logo replacement flow (existing logo → new upload → old logo deleted)
4. Logo deletion flow (delete → storage cleanup → database update)
5. Report display flow (config update → report fetch → branding displayed)

**Test Data**:

- Valid GSTIN examples: "22AAAAA0000A1Z5", "09ABCDE1234F1Z5"
- Invalid GSTIN examples: "INVALID", "22AAAAA0000A1Z", "22aaaaa0000A1Z5"
- Valid addresses with all fields populated
- Valid addresses with optional fields empty
- Various logo file types and sizes

---

## Implementation Notes

### Database Migration

**Schema Update**:

```bash
# 1. Update schema file
# packages/database/prisma/diagnostic/schema.prisma

# 2. Generate Prisma client
npm run db:generate

# 3. Push schema changes (development)
npm run db:push

# 4. Create migration (production)
npx prisma migrate dev --name add_branding_fields
```

**Backward Compatibility**:

- All new fields are nullable
- Existing tenants will have null values
- Reports should handle null values gracefully
- No data migration required

### File Storage

**Storage Path Convention**:

```
tenants/{tenantId}/branding/logo-{timestamp}.{ext}
```

**File Naming**:

- Include timestamp to prevent caching issues
- Preserve original extension
- Example: `tenants/tenant_123/branding/logo-1704067200000.png`

**Storage Provider**:

- Use existing `StorageService` from `@healthai/services`
- Supports both AWS S3 and Google Cloud Storage
- Configured via platform integration settings

**CDN Serving**:

- Logos served via CDN for fast loading
- Public read access (logos are not sensitive)
- Cache-Control headers for optimal performance

### Security Considerations

**Input Sanitization**:

- All text inputs sanitized to prevent XSS
- GSTIN validated against strict regex
- Email and phone validated for format
- File uploads restricted to image types

**Access Control**:

- Only admin users can update branding
- Tenant isolation enforced at database level
- Logo URLs are public but unpredictable (CUID in path)

**File Upload Security**:

- File type validation (magic number check, not just extension)
- File size limit enforced at API level
- Virus scanning (if available via platform integration)
- No executable file types allowed

### Performance Considerations

**Caching**:

- Branding configuration cached in report API responses
- Cache invalidation on configuration update
- Logo URLs include timestamp for cache busting

**Image Optimization**:

- Consider auto-resizing logos on upload (future enhancement)
- Recommended dimensions: 200x200px or 400x100px
- SVG files served as-is (vector format)

**Database Queries**:

- Branding fields included in existing tenant config queries
- No additional database round trips
- Use Prisma select to fetch only needed fields

### UI/UX Considerations

**Form Layout**:

- Group related fields (address, contact, tax)
- Clear labels and placeholders
- Inline validation feedback
- GSTIN format example displayed

**Logo Upload**:

- Drag-and-drop support
- Image preview before upload
- Upload progress indicator
- Clear error messages

**Report Display**:

- Logo positioned in header (top-left or center)
- Branding info in consistent format
- Graceful handling of missing fields
- Print-friendly layout

---

## Future Enhancements

### Phase 2 Features

**Multiple Logo Variants**:

- Light mode and dark mode logos
- Letterhead logo vs stamp logo
- Different sizes for different report types

**Custom Color Schemes**:

- Primary and secondary brand colors
- Apply to report headers and accents
- Color picker in settings

**Report Template Customization**:

- Choose header layout (centered, left-aligned, right-aligned)
- Toggle which fields to display
- Custom footer text

**Multi-Branch Support**:

- Different branding per branch/location
- Branch-specific addresses and contact info
- Branch selection in report generation

**Digital Signatures**:

- Upload signature image
- Display on verified reports
- Pathologist signature management

**Watermarks**:

- Custom watermark text or image
- Apply to draft reports
- Remove on verification

### Technical Debt

**Image Optimization**:

- Auto-resize logos on upload
- Generate multiple sizes (thumbnail, standard, high-res)
- Convert to WebP for better compression

**Audit Trail**:

- Track who changed branding configuration
- Log all changes with timestamps
- Display change history in UI

**Validation Improvements**:

- Real-time GSTIN verification via government API
- Address validation and autocomplete
- Phone number format validation per country

---

## Dependencies

### Existing Systems

**Database**:

- `TenantConfig` model in diagnostic schema
- Prisma client for database access
- `getDiagnosticTenantContext` for tenant isolation

**Storage**:

- `StorageService` from `@healthai/services`
- Platform integration for S3/GCS configuration
- CDN for serving uploaded files

**Authentication**:

- `getCurrentUser` from auth library
- Session management for tenant context
- Role-based access control

**UI Components**:

- `@healthai/ui` package for form components
- Radix UI primitives (Dialog, Button, Input, etc.)
- Tailwind CSS for styling

### External Dependencies

**Validation**:

- `zod` for schema validation
- Custom GSTIN regex pattern

**File Handling**:

- Next.js FormData API
- Buffer for file conversion
- MIME type detection

**Date Formatting**:

- `date-fns` for timestamp formatting
- Already used in report dialogs

---

## Risks and Mitigation

### Risk 1: Large Logo Files Impact Performance

**Impact**: High  
**Probability**: Medium  
**Mitigation**:

- Enforce 2MB file size limit
- Consider auto-resizing on upload (future)
- Use CDN for fast delivery
- Lazy load logos in report lists

### Risk 2: Invalid GSTIN Causes Compliance Issues

**Impact**: High  
**Probability**: Low  
**Mitigation**:

- Strict regex validation
- Display format example in UI
- Server-side validation as backup
- Consider government API verification (future)

### Risk 3: Logo Upload Failures Leave Orphaned Files

**Impact**: Medium  
**Probability**: Low  
**Mitigation**:

- Atomic operations (upload + database update)
- Cleanup on failure
- Periodic orphaned file cleanup job (future)

### Risk 4: Concurrent Updates Cause Data Loss

**Impact**: Medium  
**Probability**: Low  
**Mitigation**:

- Use Prisma's optimistic locking
- Return 409 Conflict on concurrent update
- Client refetches and retries

### Risk 5: Report Layout Breaks with Long Text

**Impact**: Low  
**Probability**: Medium  
**Mitigation**:

- Test with various text lengths
- Apply CSS text truncation where needed
- Responsive design for different screen sizes
- Print stylesheet for proper formatting

---

## Success Criteria

### Functional Requirements Met

✅ Tenants can view current branding configuration  
✅ Tenants can update all branding fields  
✅ GSTIN validation enforces correct format  
✅ Logo upload supports PNG, JPG, SVG (max 2MB)  
✅ Logo appears on lab and imaging reports  
✅ Changes reflect immediately on new reports  
✅ Logo can be replaced or removed

### Non-Functional Requirements Met

✅ Page load time < 1 second  
✅ Logo upload < 3 seconds  
✅ Form save < 500ms  
✅ Only admin users can edit configuration  
✅ All inputs validated server-side  
✅ File uploads sanitized  
✅ XSS prevention in text fields

### Quality Metrics

✅ 100% of testable acceptance criteria have property tests  
✅ Unit test coverage > 80% for new code  
✅ All API routes follow template structure  
✅ All components follow template structure  
✅ No security vulnerabilities in file upload  
✅ Backward compatible with existing data

---

## Appendix

### GSTIN Format Reference

**Structure**: `XXYYYYYZZZZALZC`

- `XX`: 2-digit state code (01-37)
- `YYYYY`: 5-letter PAN (Permanent Account Number)
- `ZZZZ`: 4-digit entity number (0001-9999)
- `A`: 1-letter entity type (A-Z)
- `L`: 1 alphanumeric (1-9, A-Z)
- `Z`: Literal 'Z'
- `C`: 1 alphanumeric checksum (0-9, A-Z)

**Example**: `22AAAAA0000A1Z5`

- State: 22 (Chhattisgarh)
- PAN: AAAAA
- Entity: 0000
- Type: A
- Alphanumeric: 1
- Checksum: 5

**Regex**: `^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$`

### Indian State Codes

Common state codes for testing:

- 01: Jammu and Kashmir
- 09: Uttar Pradesh
- 22: Chhattisgarh
- 27: Maharashtra
- 29: Karnataka
- 32: Kerala
- 33: Tamil Nadu
- 36: Telangana

### File Type MIME Types

Supported logo file types:

- PNG: `image/png`
- JPG: `image/jpeg`
- JPEG: `image/jpeg`
- SVG: `image/svg+xml`

### API Response Examples

**GET /api/settings/branding** (Success):

```json
{
  "legalName": "ABC Diagnostic Center Pvt Ltd",
  "addressLine1": "123 MG Road",
  "addressLine2": "Near City Hospital",
  "city": "Bangalore",
  "state": "Karnataka",
  "postalCode": "560001",
  "gstin": "29AAAAA0000A1Z5",
  "phone": "+91 80 12345678",
  "email": "info@abcdiagnostics.com",
  "logoUrl": "https://cdn.healthai.com/tenants/tenant_123/branding/logo-1704067200000.png",
  "updatedAt": "2026-02-01T10:30:00.000Z"
}
```

**PUT /api/settings/branding** (Validation Error):

```json
{
  "error": "Validation error",
  "details": [
    {
      "field": "gstin",
      "message": "Invalid GSTIN format. Example: 22AAAAA0000A1Z5"
    },
    {
      "field": "postalCode",
      "message": "Postal code must be 6 digits"
    }
  ]
}
```

**POST /api/settings/branding/logo** (Success):

```json
{
  "logoUrl": "https://cdn.healthai.com/tenants/tenant_123/branding/logo-1704067200000.png",
  "message": "Logo uploaded successfully"
}
```

---

**Document Version**: 1.0  
**Last Updated**: February 1, 2026  
**Next Review**: After implementation completion
