# Tenant Branding & Configuration - Requirements

**Feature Name**: Tenant Branding & Configuration  
**Date**: February 1, 2026  
**Status**: Draft  
**Priority**: High

---

## 1. Overview

Enable diagnostic centers to configure their business information (logo, address, GSTIN) that appears on lab and imaging reports. This information is currently managed from super-admin portal but needs to be editable by tenants themselves and properly displayed on all reports.

---

## 2. Problem Statement

**Current Issues**:

- Tenant config table has basic information set by super-admin
- No way for tenants to update their own business details
- Reports don't show proper branding (logo, address, GSTIN)
- No centralized place to manage tenant branding

**Impact**:

- Reports look unprofessional without proper branding
- Tenants can't update their own business information
- Missing GSTIN on reports (required for compliance)
- No logo on reports (poor brand identity)

---

## 3. User Stories

### US-1: View Tenant Configuration

**As a** diagnostic center administrator  
**I want to** view my center's current business information  
**So that** I can verify what appears on reports

**Acceptance Criteria**:

- Display current tenant name
- Display current address (full address with city, state, postal code)
- Display current GSTIN
- Display current logo (if uploaded)
- Display current contact information (phone, email)
- Show when information was last updated

### US-2: Update Business Information

**As a** diagnostic center administrator  
**I want to** update my center's business information  
**So that** reports show accurate details

**Acceptance Criteria**:

- Edit tenant name (legal name)
- Edit address fields:
  - Address Line 1 (required)
  - Address Line 2 (optional)
  - City (required)
  - State (required)
  - Postal Code (required)
- Edit GSTIN (required, validated format)
- Edit contact information:
  - Phone number (required)
  - Email (required)
- Save button with validation
- Success/error feedback
- Changes reflect immediately on new reports

### US-3: Upload Logo

**As a** diagnostic center administrator  
**I want to** upload my center's logo  
**So that** it appears on all reports

**Acceptance Criteria**:

- Upload logo image (PNG, JPG, SVG)
- Maximum file size: 2MB
- Recommended dimensions: 200x200px or 400x100px
- Preview uploaded logo before saving
- Replace existing logo
- Remove logo option
- Logo appears on all lab and imaging reports

### US-4: View Reports with Branding

**As a** diagnostic center staff  
**I want to** see proper branding on all reports  
**So that** reports look professional

**Acceptance Criteria**:

- Lab reports show:
  - Tenant logo (top-left or center)
  - Tenant name (legal name)
  - Full address
  - GSTIN
  - Contact information
- Imaging reports show same information
- Report preview shows branding
- Printed reports show branding
- PDF exports include branding

---

## 4. Functional Requirements

### FR-1: Tenant Configuration Page

- Create new page: `/dashboard/settings/branding`
- Display current configuration
- Form to edit all fields
- Logo upload component
- Save/Cancel buttons
- Validation on all fields

### FR-2: Logo Management

- Upload logo to cloud storage (S3 or similar)
- Store logo URL in database
- Serve logo via CDN
- Support PNG, JPG, SVG formats
- Validate file size (max 2MB)
- Optimize images on upload

### FR-3: GSTIN Validation

- Validate GSTIN format: `^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$`
- Show format example: "22AAAAA0000A1Z5"
- Real-time validation feedback
- Required field

### FR-4: Report Template Updates

- Update lab report template to include:
  - Logo (if available)
  - Tenant name
  - Full address
  - GSTIN
  - Contact info
- Update imaging report template similarly
- Maintain professional layout
- Ensure printable format

### FR-5: Data Storage

- Store in `TenantConfig` table (diagnostic schema)
- Fields to add/update:
  - `legalName` (string)
  - `addressLine1` (string)
  - `addressLine2` (string, nullable)
  - `city` (string)
  - `state` (string)
  - `postalCode` (string)
  - `gstin` (string)
  - `phone` (string)
  - `email` (string)
  - `logoUrl` (string, nullable)
  - `updatedAt` (datetime)

---

## 5. Non-Functional Requirements

### NFR-1: Performance

- Page load time < 1 second
- Logo upload < 3 seconds
- Form save < 500ms

### NFR-2: Security

- Only admin users can edit configuration
- Validate all inputs server-side
- Sanitize file uploads
- Prevent XSS in text fields

### NFR-3: Usability

- Clear form labels
- Helpful validation messages
- Preview before save
- Undo changes option

### NFR-4: Compliance

- GSTIN format validation (Indian tax compliance)
- Store audit trail of changes
- Display legal name on reports

---

## 6. Technical Considerations

### Database Schema

```prisma
model TenantConfig {
  id            String   @id @default(cuid())
  tenantId      String   @unique
  tenantName    String   // Display name
  legalName     String?  // Legal business name
  addressLine1  String?
  addressLine2  String?
  city          String?
  state         String?
  postalCode    String?
  gstin         String?  // GST Identification Number
  phone         String?
  email         String?
  logoUrl       String?  // Cloud storage URL
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}
```

### API Endpoints

```
GET    /api/settings/branding          - Get current config
PUT    /api/settings/branding          - Update config
POST   /api/settings/branding/logo     - Upload logo
DELETE /api/settings/branding/logo     - Remove logo
```

### File Storage

- Use existing `StorageService` from `@healthai/services`
- Store in: `tenants/{tenantId}/branding/logo.{ext}`
- Generate thumbnails: 200x200, 400x100
- Serve via CDN

---

## 7. User Interface

### Page Layout

```
Settings > Branding & Configuration

┌─────────────────────────────────────────────────┐
│ Branding & Configuration                        │
│ Manage your center's business information      │
├─────────────────────────────────────────────────┤
│                                                 │
│ Logo                                            │
│ ┌─────────┐                                     │
│ │  [IMG]  │  Upload Logo                        │
│ └─────────┘  Remove                             │
│                                                 │
│ Business Information                            │
│ Legal Name:     [________________]              │
│ Display Name:   [________________]              │
│                                                 │
│ Address                                         │
│ Address Line 1: [________________]              │
│ Address Line 2: [________________]              │
│ City:           [________________]              │
│ State:          [________________]              │
│ Postal Code:    [________________]              │
│                                                 │
│ Tax Information                                 │
│ GSTIN:          [________________]              │
│                 Format: 22AAAAA0000A1Z5         │
│                                                 │
│ Contact Information                             │
│ Phone:          [________________]              │
│ Email:          [________________]              │
│                                                 │
│ [Cancel]  [Save Changes]                        │
└─────────────────────────────────────────────────┘
```

### Report Header Layout

```
┌─────────────────────────────────────────────────┐
│ [LOGO]    CENTER NAME                           │
│           Address Line 1, Address Line 2        │
│           City, State - Postal Code             │
│           GSTIN: 22AAAAA0000A1Z5                │
│           Phone: +91 1234567890                 │
│           Email: info@center.com                │
├─────────────────────────────────────────────────┤
│ LAB REPORT                                      │
│ ...                                             │
```

---

## 8. Success Metrics

- 100% of tenants can update their branding
- All reports show proper branding
- Logo upload success rate > 95%
- Form save success rate > 99%
- User satisfaction with report appearance

---

## 9. Dependencies

- Existing `TenantConfig` table in diagnostic schema
- `StorageService` for file uploads
- Report viewer dialogs (lab and imaging)
- Settings page navigation

---

## 10. Risks & Mitigation

### Risk 1: Large Logo Files

**Mitigation**: Enforce 2MB limit, auto-resize on upload

### Risk 2: Invalid GSTIN

**Mitigation**: Strict validation, clear error messages

### Risk 3: Report Layout Breaking

**Mitigation**: Test with various logo sizes, responsive design

---

## 11. Out of Scope

- Multi-language support
- Multiple logos (letterhead, stamp, etc.)
- Custom report templates
- Branding for other portals (patient, tenant)
- Email signature branding

---

## 12. Future Enhancements

- Custom color schemes
- Multiple logo variants (dark/light mode)
- Report template customization
- Watermark support
- Digital signature integration

---

## Questions for Stakeholders

1. Should logo be mandatory or optional?
2. What happens to existing reports when branding changes?
3. Should we support multiple addresses (branches)?
4. Do we need approval workflow for branding changes?
5. Should logo appear on all pages or just first page?

---

## Approval

- [ ] Product Owner
- [ ] Technical Lead
- [ ] UX Designer
- [ ] Compliance Team

---

**Next Steps**: Create design document with technical implementation details
