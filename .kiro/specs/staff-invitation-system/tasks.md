# Staff Invitation System - Implementation Tasks

## Task Overview

Replace the current staff member creation process with an email invitation system that follows the same pattern as tenant administrator invitations.

## Implementation Tasks

### 1. Update Staff Creation Form

- [ ] 1.1 Remove password field from StaffForm component
- [ ] 1.2 Add email invitation notice to form
- [ ] 1.3 Update form validation to exclude password
- [ ] 1.4 Update form submission success message

**Details for 1.1**:

- File: `apps/tenant/components/staff/staff-form.tsx`
- Remove the password FormField component (lines ~240-255)
- Remove password from form defaultValues
- Remove password handling in form reset logic
- Follow component-template.tsx structure

**Details for 1.2**:

- Add invitation notice component in place of password field
- Show dynamic email address from form using `form.watch('email')`
- Include Mail icon from lucide-react
- Style with blue background to indicate information
- Use @healthai/ui components only

**Details for 1.3**:

- File: `apps/tenant/lib/validations/staff.ts`
- Remove password field from createStaffSchema
- Keep updateStaffSchema unchanged (no password updates)
- Follow validation-template.ts structure
- Ensure all other validations remain intact

**Details for 1.4**:

- Update success toast message to mention invitation sent
- Consider showing email address in success message
- Update form description text for new staff creation

### 2. Update Staff Creation API

- [ ] 2.1 Remove password from API validation schema
- [ ] 2.2 Generate activation token and placeholder password
- [ ] 2.3 Store activation token using existing VerificationTokenService
- [ ] 2.4 Send staff invitation email using TenantNotificationService
- [ ] 2.5 Update API response to include invitation status

**Details for 2.1**:

- File: `apps/tenant/app/api/staff/route.ts`
- Update validation to use modified createStaffSchema
- Remove password from validatedData destructuring
- Follow api-template.ts structure
- Use withRateLimit and RateLimitPresets.userManagement

**Details for 2.2**:

- Use existing `AuthIdentityService.generateActivationToken()` method
- Generate random placeholder password for user account
- Set token expiration to 24 hours from creation
- Use crypto.randomBytes for secure token generation

**Details for 2.3**:

- Use existing `AuthIdentityService.storeVerificationToken()` method
- Store with type 'STAFF_ACTIVATION'
- Include tenantId and email identifier
- Hash token before storing (SHA-256)

**Details for 2.4**:

- Create new `sendStaffInvitationEmail` function in TenantNotificationService
- Build activation link with token, email, tenantId, and type=staff
- Use existing tenant notification service infrastructure
- Handle email sending errors gracefully (log but don't fail)

**Details for 2.5**:

- Return success response with invitationSent: true
- Include message about invitation being sent
- Maintain existing staff member data in response
- Log successful invitation sending

### 3. Extend Tenant Notification Service

- [ ] 3.1 Add sendStaffInvitationEmail function to TenantNotificationService
- [ ] 3.2 Create staff invitation email template
- [ ] 3.3 Add error handling and logging

**Details for 3.1**:

- File: `packages/services/src/platform/tenant-notification-service.ts`
- Add new export function following existing pattern
- Use existing sendEmail helper function
- Get tenant information for email context
- Follow service-template.ts structure

**Details for 3.2**:

- Create createStaffInvitationTemplate function
- Follow existing email template patterns in the file
- Include tenant branding and clear call-to-action
- Show activation link expiration time
- Make template responsive for mobile

**Details for 3.3**:

- Log successful email sends
- Log email failures with error details
- Don't throw errors on email failures
- Provide clear error messages for debugging

### 4. Update Auth Gateway Activation

- [ ] 4.1 Add staff activation support to existing activation API
- [ ] 4.2 Handle staff-specific activation flow in existing page
- [ ] 4.3 Update redirect logic for staff activation

**Details for 4.1**:

- File: `apps/auth-gateway/app/api/auth/activate/route.ts`
- Add support for type=staff parameter
- Use existing VerificationTokenService for token validation
- Handle STAFF_ACTIVATION token type
- Follow existing activation flow pattern

**Details for 4.2**:

- File: `apps/auth-gateway/app/activate/page.tsx`
- Add support for type=staff URL parameter
- Use existing activation page infrastructure
- Show appropriate messaging for staff activation
- Handle activation success and failure cases

**Details for 4.3**:

- Update redirect logic to handle staff activation
- Redirect to tenant portal login page with email parameter
- Use existing ServiceURLs.tenant.public for redirect
- Show success message about account activation

### 5. Property-Based Testing Implementation

- [ ] 5.1 Write property test for token generation security
- [ ] 5.2 Write property test for email invitation flow
- [ ] 5.3 Write property test for activation process integrity

**Details for 5.1**:

- **Validates: Requirements 1.1, 2.2, 2.3**
- Test that generated tokens are cryptographically secure
- Verify tokens are unique across multiple generations
- Test token hashing and storage consistency
- Test framework: Use existing vitest setup in tenant portal

**Details for 5.2**:

- **Validates: Requirements 2.4, 3.1, 3.2**
- Test email sending with various staff data inputs
- Verify activation links are properly formatted
- Test email template rendering with different data
- Ensure email failures don't prevent staff creation

**Details for 5.3**:

- **Validates: Requirements 4.1, 4.2, 4.3**
- Test complete activation flow from token to password setup
- Verify token validation works correctly
- Test token invalidation after successful use
- Ensure password updates work properly

### 6. Integration Testing and Verification

- [ ] 6.1 Test complete staff invitation flow end-to-end
- [ ] 6.2 Test error handling scenarios
- [ ] 6.3 Test email delivery and formatting
- [ ] 6.4 Verify existing staff management features still work

**Details for 6.1**:

- Create staff member through form
- Verify invitation email is sent
- Complete activation process
- Verify staff member can log in

**Details for 6.2**:

- Test expired token handling
- Test invalid token handling
- Test email sending failures
- Test database errors during creation

**Details for 6.3**:

- Verify email template renders correctly
- Test activation link functionality
- Check email formatting on different clients
- Verify email delivery to various providers

**Details for 6.4**:

- Test existing staff member updates
- Test staff member listing and filtering
- Test staff member deactivation
- Ensure no regression in existing features

### 7. Documentation and Cleanup

- [ ] 7.1 Update API documentation for staff creation
- [ ] 7.2 Add inline code comments for new functions
- [ ] 7.3 Clean up any temporary code or debug statements

**Details for 7.1**:

- Document new API request/response format
- Document new error codes and responses
- Include examples of invitation flow

**Details for 7.2**:

- Add JSDoc comments to new functions
- Document function parameters and return types
- Explain complex logic and security considerations
- Follow existing code documentation standards

**Details for 7.3**:

- Remove any console.log statements added during development
- Clean up commented-out password field code
- Ensure code follows existing style guidelines
- Remove any temporary test files

## Task Dependencies

```
1.1, 1.2, 1.3 → 1.4 (form updates must be complete before success message)
2.1 → 2.2 → 2.3, 2.4 → 2.5 (API changes are sequential)
3.1, 3.2 → 3.3 (email service components before error handling)
1.*, 2.*, 3.* → 4.* (backend complete before auth gateway)
4.* → 5.* (activation working before property tests)
5.* → 6.* (property tests before integration tests)
6.* → 7.* (verification complete before documentation)
```

## Acceptance Criteria Mapping

- Tasks 1.\* fulfill AC-1 (Remove Password Field from Staff Creation Form)
- Tasks 2.\* fulfill AC-2 (Update Staff Creation API)
- Tasks 3.\* fulfill AC-3 (Email Invitation System)
- Tasks 4.\* fulfill AC-4 (Activation Process)
- Tasks 6.2 fulfills AC-5 (Error Handling)
- Tasks 6.4 fulfills AC-6 (Backward Compatibility)

## Template Compliance

All implementation must follow the established templates:

- **API Routes**: Follow `documentation/templates/api-template.ts`
- **Components**: Follow `documentation/templates/component-template.tsx`
- **Services**: Follow `documentation/templates/service-template.ts`
- **Validation**: Follow `documentation/templates/validation-template.ts`
- **Types**: Follow `documentation/templates/types-template.ts`

## Key Infrastructure Already Available

- ✅ **VerificationTokenService**: Token storage and validation
- ✅ **AuthIdentityService**: Token generation and identity management
- ✅ **TenantNotificationService**: Email sending infrastructure
- ✅ **Auth Gateway Activation**: Existing activation page and API
- ✅ **Email Templates**: Pattern for creating professional emails
- ✅ **Rate Limiting**: Available for API protection

## Security Considerations

- All tokens must be generated using existing `AuthIdentityService.generateActivationToken()`
- Tokens must be hashed before storage using existing `AuthIdentityService.storeVerificationToken()`
- Activation links must use HTTPS in production
- Password setup must enforce strong password requirements
- Email sending failures must be logged for security monitoring
