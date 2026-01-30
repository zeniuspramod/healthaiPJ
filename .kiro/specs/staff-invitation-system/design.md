# Staff Invitation System - Design Document

## Architecture Overview

This design implements an email invitation system for staff member creation that mirrors the existing tenant administrator invitation process. The system removes password input from the staff creation form and instead sends an email invitation with an activation link.

## Design Principles

1. **Consistency**: Follow the same patterns used for tenant administrator invitations
2. **Security**: Use secure token generation and proper password handling
3. **User Experience**: Provide clear feedback and intuitive activation process
4. **Reliability**: Handle email failures gracefully without blocking staff creation
5. **Maintainability**: Reuse existing infrastructure and services

## Component Design

### 1. Staff Creation Form Updates

#### Current Implementation
```typescript
// apps/tenant/components/staff/staff-form.tsx
{!staffToEdit && (
    <FormField
        control={form.control}
        name="password"
        render={({ field }) => (
            <FormItem>
                <FormLabel>Password *</FormLabel>
                <FormControl>
                    <Input type="password" placeholder="********" {...field} />
                </FormControl>
                <FormMessage />
            </FormItem>
        )}
    />
)}
```

#### Proposed Changes
```typescript
// Remove password field entirely and add invitation notice
{!staffToEdit && (
    <div className="col-span-2 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-center gap-2 text-blue-700">
            <Mail className="h-4 w-4" />
            <span className="font-medium">Email Invitation</span>
        </div>
        <p className="text-sm text-blue-600 mt-1">
            An invitation email will be sent to {form.watch('email')} with instructions to set up their password.
        </p>
    </div>
)}
```

### 2. Validation Schema Updates

#### Current Implementation
```typescript
// apps/tenant/lib/validations/staff.ts
export const createStaffSchema = z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    // ... other fields
})
```

#### Proposed Changes
```typescript
// apps/tenant/lib/validations/staff.ts
export const createStaffSchema = z.object({
    email: z.string().email('Invalid email address'),
    // Remove password field entirely
    // ... other fields
})

// Create separate schema for password setup during activation
export const staffActivationSchema = z.object({
    token: z.string().min(1, 'Activation token is required'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(8, 'Password confirmation is required'),
}).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
})
```

### 3. Staff Creation API Updates

#### Current Flow
```
1. Validate request (including password)
2. Create user with provided password
3. Create staff member record
4. Return success
```

#### Proposed Flow
```
1. Validate request (excluding password)
2. Generate secure activation token
3. Create user with random placeholder password
4. Create staff member record
5. Store activation token
6. Send invitation email
7. Return success with invitation status
```

#### Implementation
```typescript
// apps/tenant/app/api/staff/route.ts
export async function POST(request: NextRequest) {
    // ... existing validation and setup

    // Generate activation token and placeholder password
    const activationToken = crypto.randomBytes(32).toString('hex')
    const placeholderPassword = crypto.randomBytes(32).toString('hex')
    const tokenExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

    try {
        // Create user with placeholder password
        const result = await UserCreationService.createUser({
            email: validatedData.email,
            password: placeholderPassword, // User won't know this
            firstName: validatedData.firstName,
            lastName: validatedData.lastName,
            role: validatedData.role,
            tenantId: session.user.tenantId,
            portal: "tenant",
            phone: validatedData.phone,
        })

        // Create staff member record
        const staffMember = await prisma.staffMember.create({
            // ... existing staff member creation logic
        })

        // Store activation token
        await storeStaffActivationToken(
            session.user.tenantId,
            validatedData.email,
            activationToken,
            tokenExpiresAt
        )

        // Send invitation email
        await sendStaffInvitationEmail(
            session.user.tenantId,
            validatedData.email,
            activationToken,
            validatedData.firstName,
            validatedData.lastName
        )

        return successResponse({
            ...staffMember,
            invitationSent: true,
            message: "Staff member created and invitation email sent"
        })

    } catch (error) {
        // Handle rollback if needed
        // ... error handling
    }
}
```

### 4. Email Invitation System

#### Email Template Design
```typescript
// New staff invitation email template
interface StaffInvitationEmailData {
    staffName: string
    tenantName: string
    activationLink: string
    expiresAt: Date
}

const staffInvitationTemplate = `
<!DOCTYPE html>
<html>
<head>
    <title>Welcome to ${tenantName} - Set Up Your Account</title>
</head>
<body>
    <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
        <h1>Welcome to ${tenantName}!</h1>
        
        <p>Hello ${staffName},</p>
        
        <p>You've been invited to join ${tenantName} as a staff member. To get started, please set up your account by clicking the button below:</p>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="${activationLink}" style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">
                Set Up My Account
            </a>
        </div>
        
        <p>This invitation link will expire on ${expiresAt.toLocaleDateString()} at ${expiresAt.toLocaleTimeString()}.</p>
        
        <p>If you have any questions, please contact your administrator.</p>
        
        <p>Best regards,<br>The ${tenantName} Team</p>
    </div>
</body>
</html>
`
```

#### Email Service Integration
```typescript
// apps/tenant/lib/services/staff-notification-service.ts
export async function sendStaffInvitationEmail(
    tenantId: string,
    email: string,
    activationToken: string,
    firstName: string,
    lastName: string
): Promise<void> {
    try {
        // Get tenant information
        const tenant = await getTenantInfo(tenantId)
        
        // Build activation link
        const authGatewayUrl = process.env.AUTH_GATEWAY_URL || 'http://localhost:3002'
        const activationLink = `${authGatewayUrl}/activate?token=${activationToken}&email=${encodeURIComponent(email)}&tenantId=${tenantId}&type=staff`
        
        // Send email using existing notification service
        await sendEmail({
            to: email,
            subject: `Welcome to ${tenant.name} - Set Up Your Account`,
            html: renderStaffInvitationTemplate({
                staffName: `${firstName} ${lastName}`,
                tenantName: tenant.name,
                activationLink,
                expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
            })
        })
        
        console.log(`Staff invitation email sent to ${email}`)
    } catch (error) {
        console.error('Failed to send staff invitation email:', error)
        // Don't throw - email failure shouldn't prevent staff creation
    }
}
```

### 5. Activation Token Storage

#### Token Storage Implementation
```typescript
// apps/tenant/lib/services/staff-activation-service.ts
export async function storeStaffActivationToken(
    tenantId: string,
    email: string,
    token: string,
    expiresAt: Date
): Promise<void> {
    // Hash the token before storing
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
    
    await managementDb.verificationToken.create({
        data: {
            identifier: email,
            token: tokenHash,
            expires: expiresAt,
            type: 'STAFF_ACTIVATION',
            tenantId,
            createdBy: 'system' // or current user ID
        }
    })
}

export async function validateStaffActivationToken(
    email: string,
    token: string,
    tenantId: string
): Promise<boolean> {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
    
    const storedToken = await managementDb.verificationToken.findFirst({
        where: {
            identifier: email,
            token: tokenHash,
            type: 'STAFF_ACTIVATION',
            tenantId,
            expires: {
                gt: new Date()
            }
        }
    })
    
    return !!storedToken
}
```

### 6. Activation Page Integration

#### Activation Flow
```typescript
// Use existing activation page with staff-specific handling
// apps/auth-gateway/app/activate/page.tsx (existing)

// Add staff activation support
const handleStaffActivation = async (token: string, email: string, tenantId: string, password: string) => {
    // Validate token
    const isValid = await validateStaffActivationToken(email, token, tenantId)
    if (!isValid) {
        throw new Error('Invalid or expired activation token')
    }
    
    // Update user password
    await updateUserPassword(email, password, tenantId)
    
    // Invalidate token
    await invalidateActivationToken(email, token, tenantId)
    
    // Redirect to tenant portal login
    return { success: true, redirectUrl: `/login?email=${encodeURIComponent(email)}` }
}
```

## Data Flow

### Staff Creation Flow
```
1. Admin fills staff form (without password)
2. Form submits to /api/staff
3. API validates data (excluding password)
4. API generates activation token
5. API creates user with placeholder password
6. API creates staff member record
7. API stores activation token
8. API sends invitation email
9. API returns success response
10. UI shows success message with invitation status
```

### Staff Activation Flow
```
1. Staff member receives email
2. Staff member clicks activation link
3. Link opens activation page with token
4. Staff member enters new password
5. Activation page validates token
6. Activation page updates user password
7. Activation page invalidates token
8. Staff member redirected to login
```

## Error Handling

### Email Sending Failures
- Log error details for debugging
- Don't prevent staff creation
- Return success with email status
- Provide admin interface to resend invitations

### Token Validation Failures
- Show clear error messages for expired tokens
- Show clear error messages for invalid tokens
- Provide option to request new invitation
- Log security events for monitoring

### Password Setup Failures
- Validate password strength requirements
- Show specific validation errors
- Allow multiple attempts with same token
- Prevent token reuse after successful setup

## Security Considerations

### Token Security
- Use cryptographically secure random tokens (32 bytes)
- Hash tokens before storing in database
- Set reasonable expiration time (24 hours)
- Invalidate tokens after successful use

### Password Security
- Enforce strong password requirements
- Hash passwords using bcrypt
- Update both User and AuthIdentity records
- Clear placeholder password completely

### Email Security
- Use HTTPS for all activation links
- Include tenant context in links
- Validate email addresses before sending
- Rate limit invitation sending

## Performance Considerations

### Database Operations
- Use transactions for user and staff creation
- Index verification tokens table properly
- Clean up expired tokens periodically
- Optimize email template rendering

### Email Delivery
- Use asynchronous email sending
- Implement retry logic for failed sends
- Monitor email delivery rates
- Handle bounce notifications

## Monitoring and Observability

### Metrics to Track
- Staff invitation success rate
- Email delivery success rate
- Activation completion rate
- Token expiration rate
- Password setup success rate

### Logging Requirements
- Log all staff invitations sent
- Log activation attempts (success/failure)
- Log email sending failures
- Log security events (invalid tokens, etc.)

## Testing Strategy

### Unit Tests
- Test form validation without password
- Test API request/response handling
- Test token generation and validation
- Test email template rendering

### Integration Tests
- Test complete staff invitation flow
- Test activation process end-to-end
- Test error handling scenarios
- Test email sending integration

### Manual Testing
- Test user experience flow
- Test email delivery and formatting
- Test activation on different devices
- Test error scenarios and messages

## Migration Strategy

### Deployment Plan
1. Deploy backend changes first
2. Update form validation schemas
3. Deploy frontend form changes
4. Monitor invitation success rates
5. Provide admin tools for resending invitations

### Rollback Plan
- Keep password field code commented for quick rollback
- Maintain backward compatibility in API
- Monitor error rates after deployment
- Have manual staff creation process as backup

## Future Enhancements

### Potential Improvements
1. **Bulk Staff Invitations**: Allow inviting multiple staff members at once
2. **Custom Email Templates**: Allow tenants to customize invitation emails
3. **Invitation Management**: Admin interface to track and resend invitations
4. **Integration with HR Systems**: Sync with external HR/employee management systems
5. **Mobile App Support**: Deep linking for mobile app activation