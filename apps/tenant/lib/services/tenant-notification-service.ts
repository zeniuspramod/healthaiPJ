/**
 * Tenant Notification Service
 * Sends email notifications for tenant management events
 */

import { createResendProvider } from '@/lib/integrations/providers/resend'
import { createSendGridProvider } from '@/lib/integrations/providers/sendgrid'
import { decryptConfig } from '@/lib/integrations/encryption'
import type { ResendConfig, SendGridConfig } from '@/lib/integrations/types'
import { getBestIntegration } from '@/lib/integrations/manager'

/**
 * Send welcome email to new tenant admin with credentials
 * Validates: Requirements 3.5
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
        const subject = `Welcome to HealthAI - Your Admin Account`
        const html = createTenantAdminWelcomeTemplate(credentials)

        await sendEmail(tenantId, adminEmail, subject, html)

        console.log(`Welcome email sent to tenant admin: ${adminEmail}`)
        return { success: true }
    } catch (error) {
        console.error('Error sending tenant admin welcome email:', error)
        return { success: false, error }
    }
}

/**
 * Send subscription expiration warning email
 * Validates: Requirements 8.5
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
        const subject = `Subscription Expiring Soon - ${details.daysRemaining} Days Remaining`
        const html = createSubscriptionExpirationTemplate(details)

        await sendEmail(tenantId, tenantEmail, subject, html)

        console.log(`Expiration warning sent to tenant: ${tenantEmail} (${details.daysRemaining} days)`)
        return { success: true }
    } catch (error) {
        console.error('Error sending subscription expiration warning:', error)
        return { success: false, error }
    }
}

/**
 * Send tenant status change notification
 * Validates: Requirements 8.5
 */
export async function sendTenantStatusChangeEmail(
    tenantId: string,
    tenantEmail: string,
    details: {
        tenantName: string
        oldStatus: string
        newStatus: string
        reason?: string
        contactUrl: string
    }
) {
    try {
        const subject = `Account Status Update - ${details.tenantName}`
        const html = createTenantStatusChangeTemplate(details)

        await sendEmail(tenantId, tenantEmail, subject, html)

        console.log(`Status change email sent to tenant: ${tenantEmail} (${details.oldStatus} → ${details.newStatus})`)
        return { success: true }
    } catch (error) {
        console.error('Error sending tenant status change email:', error)
        return { success: false, error }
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
            Welcome to <strong>${credentials.tenantName}</strong>! Your administrator account has been created successfully.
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
                This is a temporary password. Please change it immediately after your first login for security purposes.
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
            If you have any questions or need assistance, please don't hesitate to contact our support team.
        </p>
        
        <p style="font-size: 14px; color: #666; margin-top: 20px;">
            Best regards,<br>
            <strong>The HealthAI Team</strong>
        </p>
    </div>
    
    <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
        <p>This is an automated message. Please do not reply to this email.</p>
        <p>© ${new Date().getFullYear()} HealthAI. All rights reserved.</p>
    </div>
</body>
</html>
    `
}

/**
 * Create HTML template for subscription expiration warning
 */
function createSubscriptionExpirationTemplate(details: {
    tenantName: string
    planName: string
    expirationDate: Date
    daysRemaining: number
    renewalUrl: string
}): string {
    const formattedDate = details.expirationDate.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    })

    const urgencyColor = details.daysRemaining <= 7 ? '#dc3545' : details.daysRemaining <= 14 ? '#ffc107' : '#ff6b35'
    const urgencyText = details.daysRemaining <= 7 ? 'URGENT' : details.daysRemaining <= 14 ? 'Important' : 'Notice'

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Subscription Expiring Soon</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #1E3A5F 0%, #2C5F8D 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 28px;">Subscription Expiring Soon</h1>
        <p style="color: #E0E7FF; margin: 10px 0 0 0; font-size: 16px;">${urgencyText}: Action Required</p>
    </div>
    
    <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
        <p style="font-size: 16px; margin-bottom: 20px;">Dear ${details.tenantName} Team,</p>
        
        <div style="background: ${urgencyColor}; color: white; padding: 20px; border-radius: 8px; margin: 25px 0; text-align: center;">
            <h2 style="margin: 0; font-size: 36px; font-weight: bold;">${details.daysRemaining}</h2>
            <p style="margin: 5px 0 0 0; font-size: 18px;">Days Remaining</p>
        </div>
        
        <p style="font-size: 16px; margin-bottom: 20px;">
            Your <strong>${details.planName}</strong> subscription will expire on <strong>${formattedDate}</strong>.
        </p>
        
        <div style="background: white; padding: 25px; border-radius: 8px; margin: 25px 0; border-left: 4px solid ${urgencyColor};">
            <h2 style="color: #1E3A5F; margin-top: 0; font-size: 20px;">What Happens When Your Subscription Expires?</h2>
            <ul style="margin: 10px 0; padding-left: 20px; color: #555;">
                <li style="margin: 8px 0;">Access to all platform features will be suspended</li>
                <li style="margin: 8px 0;">Your team members will be unable to log in</li>
                <li style="margin: 8px 0;">Patient data will be preserved but inaccessible</li>
                <li style="margin: 8px 0;">Scheduled appointments and operations will be affected</li>
            </ul>
        </div>
        
        <div style="background: #e7f3ff; border: 1px solid #2196F3; padding: 15px; border-radius: 5px; margin: 25px 0;">
            <p style="color: #0c5460; margin: 0;">
                <strong>💡 Don't Lose Access!</strong><br>
                Renew your subscription now to ensure uninterrupted service for your healthcare operations.
            </p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="${details.renewalUrl}" style="display: inline-block; background: #FF6B35; color: white; padding: 15px 40px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px;">Renew Subscription Now</a>
        </div>
        
        <p style="font-size: 14px; color: #666; margin-top: 30px;">
            If you have any questions about your subscription or need assistance with renewal, please contact our support team immediately.
        </p>
        
        <p style="font-size: 14px; color: #666; margin-top: 20px;">
            Best regards,<br>
            <strong>The HealthAI Team</strong>
        </p>
    </div>
    
    <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
        <p>This is an automated message. Please do not reply to this email.</p>
        <p>© ${new Date().getFullYear()} HealthAI. All rights reserved.</p>
    </div>
</body>
</html>
    `
}

/**
 * Create HTML template for tenant status change notification
 */
function createTenantStatusChangeTemplate(details: {
    tenantName: string
    oldStatus: string
    newStatus: string
    reason?: string
    contactUrl: string
}): string {
    const statusColors: Record<string, string> = {
        active: '#28a745',
        suspended: '#ffc107',
        trial: '#17a2b8',
        deactivated: '#dc3545',
    }

    const statusMessages: Record<string, { title: string; message: string; icon: string }> = {
        active: {
            title: 'Account Activated',
            message: 'Your account has been activated and all features are now available.',
            icon: '✅',
        },
        suspended: {
            title: 'Account Suspended',
            message: 'Your account has been temporarily suspended. Access to the platform is currently restricted.',
            icon: '⚠️',
        },
        trial: {
            title: 'Trial Period Active',
            message: 'Your account is in trial mode. Explore all features during your trial period.',
            icon: '🎯',
        },
        deactivated: {
            title: 'Account Deactivated',
            message: 'Your account has been deactivated. All access to the platform has been disabled.',
            icon: '🚫',
        },
    }

    const statusInfo = statusMessages[details.newStatus] || {
        title: 'Status Updated',
        message: 'Your account status has been updated.',
        icon: 'ℹ️',
    }

    const statusColor = statusColors[details.newStatus] || '#6c757d'

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Account Status Update</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #1E3A5F 0%, #2C5F8D 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 28px;">Account Status Update</h1>
        <p style="color: #E0E7FF; margin: 10px 0 0 0; font-size: 16px;">${details.tenantName}</p>
    </div>
    
    <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
        <p style="font-size: 16px; margin-bottom: 20px;">Dear ${details.tenantName} Team,</p>
        
        <div style="background: white; padding: 25px; border-radius: 8px; margin: 25px 0; border-left: 4px solid ${statusColor};">
            <div style="text-align: center; margin-bottom: 20px;">
                <span style="font-size: 48px;">${statusInfo.icon}</span>
            </div>
            <h2 style="color: #1E3A5F; margin-top: 0; font-size: 24px; text-align: center;">${statusInfo.title}</h2>
            <p style="font-size: 16px; text-align: center; color: #555;">${statusInfo.message}</p>
        </div>
        
        <div style="background: white; padding: 20px; border-radius: 8px; margin: 25px 0; border: 1px solid #e0e0e0;">
            <h3 style="color: #1E3A5F; margin-top: 0; font-size: 18px;">Status Change Details</h3>
            <table style="width: 100%; border-collapse: collapse;">
                <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #e0e0e0;"><strong>Previous Status:</strong></td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #e0e0e0; text-align: right;">
                        <span style="background: #f0f0f0; padding: 5px 15px; border-radius: 20px; text-transform: capitalize;">${details.oldStatus}</span>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #e0e0e0;"><strong>New Status:</strong></td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #e0e0e0; text-align: right;">
                        <span style="background: ${statusColor}; color: white; padding: 5px 15px; border-radius: 20px; text-transform: capitalize;">${details.newStatus}</span>
                    </td>
                </tr>
                ${details.reason ? `
                <tr>
                    <td style="padding: 10px 0;"><strong>Reason:</strong></td>
                    <td style="padding: 10px 0; text-align: right;">${details.reason}</td>
                </tr>
                ` : ''}
            </table>
        </div>
        
        ${details.newStatus === 'suspended' || details.newStatus === 'deactivated' ? `
        <div style="background: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 5px; margin: 25px 0;">
            <p style="color: #856404; margin: 0;">
                <strong>⚠️ Action Required</strong><br>
                ${details.newStatus === 'suspended' 
                    ? 'Your account access is temporarily restricted. Please contact support to resolve any outstanding issues.'
                    : 'Your account has been deactivated. Please contact support if you believe this is an error or wish to reactivate your account.'}
            </p>
        </div>
        ` : ''}
        
        ${details.newStatus === 'active' ? `
        <div style="background: #d4edda; border: 1px solid #28a745; padding: 15px; border-radius: 5px; margin: 25px 0;">
            <p style="color: #155724; margin: 0;">
                <strong>✅ Full Access Restored</strong><br>
                Your team can now access all platform features and continue normal operations.
            </p>
        </div>
        ` : ''}
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="${details.contactUrl}" style="display: inline-block; background: #FF6B35; color: white; padding: 15px 40px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px;">Contact Support</a>
        </div>
        
        <p style="font-size: 14px; color: #666; margin-top: 30px;">
            If you have any questions about this status change or need assistance, please contact our support team.
        </p>
        
        <p style="font-size: 14px; color: #666; margin-top: 20px;">
            Best regards,<br>
            <strong>The HealthAI Team</strong>
        </p>
    </div>
    
    <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
        <p>This is an automated message. Please do not reply to this email.</p>
        <p>© ${new Date().getFullYear()} HealthAI. All rights reserved.</p>
    </div>
</body>
</html>
    `
}

/**
 * Send email using tenant's configured email integration
 */
async function sendEmail(
    tenantId: string,
    toEmail: string,
    subject: string,
    html: string
) {
    try {
        const emailIntegration = await getBestIntegration(tenantId, 'email')
        const emailConfig = decryptConfig(emailIntegration.config as string)

        let emailProvider: any
        if (emailIntegration.provider === 'resend') {
            emailProvider = createResendProvider(emailConfig as ResendConfig)
        } else if (emailIntegration.provider === 'sendgrid') {
            emailProvider = createSendGridProvider(emailConfig as SendGridConfig)
        } else {
            throw new Error(`Unsupported email provider: ${emailIntegration.provider}`)
        }

        await emailProvider.sendEmail({
            to: toEmail,
            subject,
            html,
        })
    } catch (error) {
        console.error('Failed to send email:', error)
        throw error
    }
}
