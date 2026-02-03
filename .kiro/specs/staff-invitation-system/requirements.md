# Staff Invitation System - Requirements

## Overview

Replace the current staff member creation process that requires setting a password during creation with an email invitation system similar to tenant administrator creation. Staff members should receive an email invitation and set their own password through an activation link.

## User Stories

### US-1: Staff Invitation Process

**As a** tenant administrator  
**I want** to invite staff members via email instead of setting their password  
**So that** staff members can securely set their own passwords and the process is more secure

### US-2: Email Activation

**As a** newly invited staff member  
**I want** to receive an email invitation with an activation link  
**So that** I can set my own password and access the system securely

### US-3: Secure Password Setup

**As a** newly invited staff member  
**I want** to set my own password through a secure activation process  
**So that** only I know my password and the system is secure

### US-4: Consistent User Experience

**As a** system user  
**I want** the staff invitation process to work the same way as tenant administrator invitations  
**So that** the system has a consistent and familiar user experience

## Acceptance Criteria

### AC-1: Remove Password Field from Staff Creation Form

- [ ] 1.1 Password field is removed from the "Add New Staff Member" form
- [ ] 1.2 Form validation no longer requires password input
- [ ] 1.3 Form submission works without password field
- [ ] 1.4 UI clearly indicates that an invitation will be sent

### AC-2: Update Staff Creation API

- [ ] 2.1 Staff creation API no longer requires password in request body
- [ ] 2.2 API generates a random placeholder password for the user account
- [ ] 2.3 API generates an activation token for the new staff member
- [ ] 2.4 API stores the activation token with expiration time
- [ ] 2.5 API sends invitation email with activation link

### AC-3: Email Invitation System

- [ ] 3.1 Invitation email is sent to new staff member's email address
- [ ] 3.2 Email contains activation link with secure token
- [ ] 3.3 Email includes tenant information and welcome message
- [ ] 3.4 Email template is professional and branded
- [ ] 3.5 Activation link expires after 24 hours

### AC-4: Activation Process

- [ ] 4.1 Activation link redirects to password setup page
- [ ] 4.2 Password setup page validates the activation token
- [ ] 4.3 Staff member can set their own password with strength requirements
- [ ] 4.4 Password setup process updates the user account
- [ ] 4.5 Activation token is invalidated after successful password setup

### AC-5: Error Handling

- [ ] 5.1 Expired activation tokens show appropriate error message
- [ ] 5.2 Invalid activation tokens show appropriate error message
- [ ] 5.3 Email sending failures are logged but don't prevent staff creation
- [ ] 5.4 Staff creation success message indicates invitation was sent

### AC-6: Backward Compatibility

- [ ] 6.1 Existing staff members are not affected by the changes
- [ ] 6.2 Staff update functionality continues to work without password changes
- [ ] 6.3 No breaking changes to existing staff management features

## Technical Requirements

### TR-1: Form Updates

- Remove password field from `StaffForm` component
- Update form validation schema to exclude password
- Update form submission logic
- Add UI indication that invitation will be sent

### TR-2: API Changes

- Update staff creation validation schema to exclude password
- Modify staff creation logic to generate activation token
- Integrate with existing email notification system
- Store activation tokens in verification_tokens table

### TR-3: Email Integration

- Use existing tenant notification service
- Create staff invitation email template
- Include activation link with proper token and tenant context
- Handle email sending errors gracefully

### TR-4: Activation Flow

- Use existing activation page infrastructure
- Support staff member activation tokens
- Implement password setup for staff members
- Validate tokens and handle expiration

## Business Rules

### BR-1: Token Security

- Activation tokens must be cryptographically secure (32 bytes)
- Tokens must expire after 24 hours
- Tokens can only be used once
- Tokens must be hashed when stored in database

### BR-2: Email Requirements

- Invitation emails must be sent immediately after staff creation
- Email failures should not prevent staff account creation
- Email should include clear instructions for activation
- Email should be branded with tenant information

### BR-3: Password Requirements

- Staff members must set passwords meeting strength requirements
- Password setup must follow existing security policies
- Password setup must update both User and AuthIdentity records
- Old placeholder password must be replaced

## Out of Scope

- Changes to existing staff member password reset functionality
- Bulk staff invitation features
- Custom email templates per tenant
- Integration with external identity providers
- Changes to other user creation processes (patients, etc.)

## Definition of Done

- Password field is removed from staff creation form
- Staff creation generates and sends activation email
- Staff members can successfully activate accounts via email link
- Password setup process works correctly
- All existing staff management features continue to work
- Email sending errors are handled gracefully
- Code follows existing patterns and conventions

## Risk Assessment

- **Low Risk**: Changes follow existing patterns used for tenant administrators
- **Email Dependency**: Staff cannot access system if email fails (mitigated by logging)
- **Token Security**: Proper token generation and storage is critical
- **User Experience**: Clear communication about invitation process is important

## Dependencies

- Existing tenant notification service
- Existing activation page infrastructure
- Existing verification token storage system
- Auth Gateway activation endpoint
