/**
 * Tenant Notification Service
 * Sends notifications to tenant administrators
 */

import { getManagementClient } from '../infrastructure/shared-database-client'
import { ManagementTypes } from '@healthai/database'
import { createResendProvider, createSendGridProvider } from '@healthai/integrations'
import type { ResendConfig, SendGridConfig, EmailOptions } from '@healthai/integrations'

/**
 * Email configuration for Super Admin Portal
 */
import { PlatformIntegrationService } from './platform-integration-service'

/**
 * Send email using configured provider
 */
async function sendEmail(options: EmailOptions): Promise<{ success: boolean; error?: string }> {
    try {
        const result = await PlatformIntegrationService.sendEmail(options)

        if (result.success) {
            console.log(`[EMAIL] Successfully sent email to ${options.to}`)
            return { success: true }
        } else {
            console.error(`[EMAIL] Failed to send email:`, result.error)
            return { success: false, error: result.error }
        }
    } catch (error) {
        console.error('[EMAIL] Error sending email:', error)
        return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
}

/**
 * Send welcome email to new tenant admin with credentials
 */
export async function sendTenantAdminWelcomeEmail(
    tenantId: string,
    adminEmail: string,
    credentials: {
        email: string
        password: string
        tenantName: string
        loginUrl: string
    }
) {
    try {
        console.log(`[NOTIFICATION] Sending welcome email to tenant admin: ${adminEmail}`)
        console.log(`  Tenant: ${credentials.tenantName}`)
        console.log(`  Login URL: ${credentials.loginUrl}`)

        const subject = `Welcome to HealthAI - Your Admin Account for ${credentials.tenantName}`
        const html = createTenantAdminWelcomeTemplate(credentials)

        const result = await sendEmail({
            to: adminEmail,
            subject,
            html,
        })

        if (result.success) {
            console.log(`[NOTIFICATION] Welcome email sent successfully to ${adminEmail}`)
        } else {
            console.error(`[NOTIFICATION] Failed to send welcome email to ${adminEmail}:`, result.error)
        }

        return result
    } catch (error) {
        console.error('Error sending tenant admin welcome email:', error)
        return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
}

/**
 * Send password reset email to tenant admin
 */
export async function sendTenantAdminPasswordResetEmail(
    tenantId: string,
    adminEmail: string,
    resetDetails: {
        adminName: string
        tenantName: string
        temporaryPassword: string
        loginUrl: string
        passwordExpiresAt: Date
    }
) {
    try {
        console.log(`[NOTIFICATION] Sending password reset email to tenant admin: ${adminEmail}`)
        console.log(`  Tenant: ${resetDetails.tenantName}`)
        console.log(`  Admin: ${resetDetails.adminName}`)

        const subject = `Password Reset - ${resetDetails.tenantName} Admin Account`
        const html = createPasswordResetTemplate(resetDetails)

        const result = await sendEmail({
            to: adminEmail,
            subject,
            html,
        })

        if (result.success) {
            console.log(`[NOTIFICATION] Password reset email sent successfully to ${adminEmail}`)
        } else {
            console.error(`[NOTIFICATION] Failed to send password reset email to ${adminEmail}:`, result.error)
        }

        return result
    } catch (error) {
        console.error('Error sending tenant admin password reset email:', error)
        return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
}

/**
 * Create HTML template for tenant admin welcome email
 */
function createTenantAdminWelcomeTemplate(credentials: {
    email: string
    password: string
    tenantName: string
    loginUrl: string
}): string {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome to HealthAI</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #1E3A5F 0%, #2C5F8D 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 28px;">Welcome to HealthAI</h1>
        <p style="color: #E0E7FF; margin: 10px 0 0 0; font-size: 16px;">Your Healthcare Management Platform</p>
    </div>
    
    <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
        <p style="font-size: 16px; margin-bottom: 20px;">Dear Administrator,</p>
        
        <p style="font-size: 16px; margin-bottom: 20px;">
            Welcome to <strong>${credentials.tenantName}</strong>! Your administrator account has been created successfully by the Super Admin.
        </p>
        
        <div style="background: white; padding: 25px; border-radius: 8px; margin: 25px 0; border-left: 4px solid #FF6B35;">
            <h2 style="color: #1E3A5F; margin-top: 0; font-size: 20px;">Your Login Credentials</h2>
            <p style="margin: 10px 0;"><strong>Email:</strong> ${credentials.email}</p>
            <p style="margin: 10px 0;"><strong>Temporary Password:</strong> <code style="background: #f0f0f0; padding: 5px 10px; border-radius: 4px; font-size: 14px;">${credentials.password}</code></p>
            <p style="margin: 10px 0;"><strong>Login URL:</strong> <a href="${credentials.loginUrl}" style="color: #2C5F8D;">${credentials.loginUrl}</a></p>
        </div>
        
        <div style="background: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 5px; margin: 25px 0;">
            <p style="color: #856404; margin: 0;">
                <strong>⚠️ Important Security Notice</strong><br>
                This is a temporary password that expires in 24 hours. Please change it immediately after your first login for security purposes.
            </p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="${credentials.loginUrl}" style="display: inline-block; background: #FF6B35; color: white; padding: 15px 40px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px;">Login to Your Account</a>
        </div>
        
        <div style="background: #e7f3ff; border: 1px solid #2196F3; padding: 15px; border-radius: 5px; margin: 25px 0;">
            <h3 style="color: #0c5460; margin-top: 0; font-size: 16px;">Getting Started</h3>
            <ul style="color: #0c5460; margin: 10px 0; padding-left: 20px;">
                <li>Complete your profile setup</li>
                <li>Configure your organization settings</li>
                <li>Add staff members and assign roles</li>
                <li>Set up your departments and services</li>
                <li>Explore the platform features</li>
            </ul>
        </div>
        
        <p style="font-size: 14px; color: #666; margin-top: 30px;">
            If you have any questions or need assistance, please contact the Super Admin or our support team.
        </p>
        
        <p style="font-size: 14px; color: #666; margin-top: 20px;">
            Best regards,<br>
            <strong>The HealthAI Team</strong>
        </p>
    </div>
    
    <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
        <p>This is an automated message from the Super Admin Portal. Please do not reply to this email.</p>
        <p>© ${new Date().getFullYear()} HealthAI. All rights reserved.</p>
    </div>
</body>
</html>
    `
}

/**
 * Create HTML template for Super Admin welcome email
 */
function createSuperAdminWelcomeTemplate(credentials: {
    firstName: string
    email: string
    password: string
    loginUrl: string
}): string {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome to HealthAI Super Admin</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #1E3A5F 0%, #0F172A 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 28px;">Welcome to HealthAI</h1>
        <p style="color: #94A3B8; margin: 10px 0 0 0; font-size: 16px;">Super Admin Access</p>
    </div>
    
    <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
        <p style="font-size: 16px; margin-bottom: 20px;">Dear ${credentials.firstName},</p>
        
        <p style="font-size: 16px; margin-bottom: 20px;">
            Your <strong>HealthAI Super Admin</strong> account has been created successfully.
        </p>
        
        <div style="background: white; padding: 25px; border-radius: 8px; margin: 25px 0; border-left: 4px solid #FF6B35;">
            <h2 style="color: #1E3A5F; margin-top: 0; font-size: 20px;">Your Login Credentials</h2>
            <p style="margin: 10px 0;"><strong>Email:</strong> ${credentials.email}</p>
            <p style="margin: 10px 0;"><strong>Password:</strong> <code style="background: #f0f0f0; padding: 5px 10px; border-radius: 4px; font-size: 14px;">${credentials.password}</code></p>
            <p style="margin: 10px 0;"><strong>Login URL:</strong> <a href="${credentials.loginUrl}" style="color: #FF6B35;">${credentials.loginUrl}</a></p>
        </div>
        
        <div style="background: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 5px; margin: 25px 0;">
            <p style="color: #856404; margin: 0;">
                <strong>⚠️ Security Notice</strong><br>
                For security reasons, we recommend changing your password after logging in.
            </p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="${credentials.loginUrl}" style="display: inline-block; background: #FF6B35; color: white; padding: 15px 40px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px;">Login to Portal</a>
        </div>
        
        <p style="font-size: 14px; color: #666; margin-top: 30px;">
            Best regards,<br>
            <strong>The HealthAI Team</strong>
        </p>
    </div>
    
    <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
        <p>This is a system generated message. Please do not reply.</p>
        <p>© ${new Date().getFullYear()} HealthAI. All rights reserved.</p>
    </div>
</body>
</html>
    `
}

/**
 * Send welcome email to new Super Admin
 */
export async function sendSuperAdminWelcomeEmail(
    admin: {
        firstName: string
        email: string
    },
    credentials: {
        password: string
        loginUrl: string
    }
) {
    try {
        console.log(`[NOTIFICATION] Sending welcome email to new Super Admin: ${admin.email}`)

        const subject = 'Welcome to HealthAI Super Admin Portal'
        const html = createSuperAdminWelcomeTemplate({
            firstName: admin.firstName,
            email: admin.email,
            password: credentials.password,
            loginUrl: credentials.loginUrl
        })

        const result = await sendEmail({
            to: admin.email,
            subject,
            html,
        })

        if (result.success) {
            console.log(`[NOTIFICATION] Super Admin welcome email sent successfully to ${admin.email}`)
        } else {
            console.error(`[NOTIFICATION] Failed to send Super Admin welcome email to ${admin.email}:`, result.error)
        }

        return result
    } catch (error) {
        console.error('Error sending Super Admin welcome email:', error)
        return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
}

/**
 * Create HTML template for password reset email
 */
function createPasswordResetTemplate(resetDetails: {
    adminName: string
    tenantName: string
    temporaryPassword: string
    loginUrl: string
    passwordExpiresAt: Date
}): string {
    const formattedExpiry = resetDetails.passwordExpiresAt.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    })

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Password Reset - HealthAI</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #1E3A5F 0%, #2C5F8D 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 28px;">Password Reset</h1>
        <p style="color: #E0E7FF; margin: 10px 0 0 0; font-size: 16px;">HealthAI Admin Account</p>
    </div>
    
    <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
        <p style="font-size: 16px; margin-bottom: 20px;">Dear ${resetDetails.adminName},</p>
        
        <p style="font-size: 16px; margin-bottom: 20px;">
            Your password for the <strong>${resetDetails.tenantName}</strong> admin account has been reset by the Super Admin.
        </p>
        
        <div style="background: white; padding: 25px; border-radius: 8px; margin: 25px 0; border-left: 4px solid #FF6B35;">
            <h2 style="color: #1E3A5F; margin-top: 0; font-size: 20px;">🔑 New Temporary Password</h2>
            <p style="margin: 10px 0;"><strong>Temporary Password:</strong> <code style="background: #f0f0f0; padding: 8px 15px; border-radius: 4px; font-size: 16px; font-weight: bold;">${resetDetails.temporaryPassword}</code></p>
            <p style="margin: 10px 0;"><strong>Expires:</strong> ${formattedExpiry}</p>
            <p style="margin: 10px 0;"><strong>Login URL:</strong> <a href="${resetDetails.loginUrl}" style="color: #2C5F8D;">${resetDetails.loginUrl}</a></p>
        </div>
        
        <div style="background: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 5px; margin: 25px 0;">
            <p style="color: #856404; margin: 0;">
                <strong>⚠️ Security Requirements</strong><br>
                • This temporary password expires in 24 hours<br>
                • You must change it immediately after logging in<br>
                • Do not share this password with anyone<br>
                • Use a strong, unique password when changing it
            </p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="${resetDetails.loginUrl}" style="display: inline-block; background: #FF6B35; color: white; padding: 15px 40px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px;">Login with New Password</a>
        </div>
        
        <div style="background: #e7f3ff; border: 1px solid #2196F3; padding: 15px; border-radius: 5px; margin: 25px 0;">
            <h3 style="color: #0c5460; margin-top: 0; font-size: 16px;">📋 Next Steps</h3>
            <ol style="color: #0c5460; margin: 10px 0; padding-left: 20px;">
                <li>Click the login button above or visit the login URL</li>
                <li>Enter your email and the temporary password</li>
                <li>You'll be prompted to create a new password</li>
                <li>Choose a strong password that you haven't used before</li>
                <li>Complete the password change process</li>
            </ol>
        </div>
        
        <div style="background: #f8d7da; border: 1px solid #dc3545; padding: 15px; border-radius: 5px; margin: 25px 0;">
            <p style="color: #721c24; margin: 0;">
                <strong>🚨 Didn't Request This Reset?</strong><br>
                If you didn't request a password reset, please contact the Super Admin immediately. Your account may have been compromised.
            </p>
        </div>
        
        <p style="font-size: 14px; color: #666; margin-top: 30px;">
            This password reset was initiated by the Super Admin. If you have any questions or concerns, please contact them directly.
        </p>
        
        <p style="font-size: 14px; color: #666; margin-top: 20px;">
            Best regards,<br>
            <strong>The HealthAI Team</strong>
        </p>
    </div>
    
    <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
        <p>This is an automated message from the Super Admin Portal. Please do not reply to this email.</p>
        <p>© ${new Date().getFullYear()} HealthAI. All rights reserved.</p>
    </div>
</body>
</html>
    `
}

/**
 * Send subscription expiration warning email
 */
export async function sendSubscriptionExpirationWarning(
    tenantId: string,
    tenantEmail: string,
    details: {
        tenantName: string
        planName: string
        expirationDate: Date
        daysRemaining: number
        renewalUrl: string
    }
) {
    try {
        console.log(`[NOTIFICATION] Subscription expiration warning: ${tenantEmail} `)
        console.log(`  Tenant: ${details.tenantName} `)
        console.log(`  Plan: ${details.planName} `)
        console.log(`  Days Remaining: ${details.daysRemaining} `)
        console.log(`  Expiration Date: ${details.expirationDate.toISOString()} `)

        // In production, this would send actual email

        return { success: true }
    } catch (error) {
        console.error('Error sending subscription expiration warning:', error)
        return { success: false, error }
    }
}

/**
 * Send tenant status change notification
 */
export async function sendTenantStatusChangeEmail(
    tenantId: string,
    tenantEmail: string,
    details: {
        tenantName: string
        oldStatus: string
        newStatus: string
        reason?: string
    }
) {
    try {
        console.log(`[NOTIFICATION] Tenant status change: ${tenantEmail} `)
        console.log(`  Tenant: ${details.tenantName} `)
        console.log(`  Status: ${details.oldStatus} → ${details.newStatus} `)
        if (details.reason) {
            console.log(`  Reason: ${details.reason} `)
        }

        // In production, this would send actual email

        return { success: true }
    } catch (error) {
        console.error('Error sending tenant status change email:', error)
        return { success: false, error }
    }
}

/**
 * Send license assignment notification
 */
export async function sendLicenseAssignmentEmail(
    tenantId: string,
    tenantEmail: string,
    details: {
        tenantName: string
        licenseName: string
        action: 'assigned' | 'revoked'
    }
) {
    try {
        console.log(`[NOTIFICATION] License ${details.action}: ${tenantEmail} `)
        console.log(`  Tenant: ${details.tenantName} `)
        console.log(`  License: ${details.licenseName} `)

        // In production, this would send actual email

        return { success: true }
    } catch (error) {
        console.error('Error sending license assignment email:', error)
        return { success: false, error }
    }
}

/**
 * Send integration assignment notification
 */
export async function sendIntegrationAssignmentEmail(
    tenantId: string,
    tenantEmail: string,
    details: {
        tenantName: string
        integrationName: string
        action: 'assigned' | 'revoked'
    }
) {
    try {
        console.log(`[NOTIFICATION] Integration ${details.action}: ${tenantEmail} `)
        console.log(`  Tenant: ${details.tenantName} `)
        console.log(`  Integration: ${details.integrationName} `)

        // In production, this would send actual email

        return { success: true }
    } catch (error) {
        console.error('Error sending integration assignment email:', error)
        return { success: false, error }
    }
}
