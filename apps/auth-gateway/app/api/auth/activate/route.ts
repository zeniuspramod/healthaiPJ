
import { NextRequest, NextResponse } from 'next/server'
import {
    AdministratorProvisioningService,
    VerificationTokenService,
    SuperAdminService,
    AuthIdentityService,
    TenantService,
    RateLimiter
} from '@healthai/services'
import { ServiceURLs } from '@healthai/config'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'

// Rate limiter: 5 activation attempts per minute per IP
const activateRateLimiter = new RateLimiter({
    maxRequests: 5,
    windowMs: 60 * 1000, // 1 minute
})

export async function POST(req: NextRequest) {
    try {
        // 1. Rate Limiting Check
        const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
        const rateLimit = activateRateLimiter.check(ip)

        if (!rateLimit.allowed) {
            return NextResponse.json(
                { success: false, error: 'Too many activation attempts. Please try again later.' },
                { status: 429 }
            )
        }

        const body = await req.json()
        const { token, email, password, tenantId } = body

        if (!token || !email || !password) {
            return NextResponse.json(
                { success: false, error: 'Missing required parameters' },
                { status: 400 }
            )
        }

        // 1. Verify Token
        const tokenHash = crypto.createHash('sha256').update(token).digest('hex')

        const verificationRecord = await VerificationTokenService.findValidToken(
            tokenHash,
            email
        )

        if (!verificationRecord) {
            return NextResponse.json(
                { success: false, error: 'Invalid or expired activation token' },
                { status: 400 }
            )
        }

        // 2. Hash New Password
        const hashedPassword = await bcrypt.hash(password, 12)

        // 3. Update User Status in Target Database (Set active)
        if (verificationRecord.tenantId) {
            await AdministratorProvisioningService.activateAdmin(
                verificationRecord.tenantId,
                email
            )
        } else {
            // Super Admin (No tenantId)
            // Just ensure account is active (password is managed by AuthIdentity)
            await SuperAdminService.activateSuperAdmin(email)
        }

        // 4. Update AuthIdentity (Centralized Auth)
        await AuthIdentityService.updateIdentity(email, {
            passwordHash: hashedPassword,
            isEmailVerified: true,
            isActive: true
        })

        // 5. Mark Token as Used
        await VerificationTokenService.markAsUsed(verificationRecord.id)

        // 6. Return Redirect URL
        let redirectUrl = '/'
        if (verificationRecord.tenantId) {
            // Replaced direct DB access with TenantService
            const tenant = await TenantService.getTenant(verificationRecord.tenantId)

            if (tenant) {
                // Priority:
                // 1. Tenant-specific URL (custom domain)
                // 2. Environment variable for portal type
                // 3. Hardcoded fallback (last resort)
                if (tenant.tenantPortalUrl) {
                    redirectUrl = tenant.tenantPortalUrl
                } else if (tenant.type === 'diagnostic_center') {
                    redirectUrl = ServiceURLs.diagnostic.public
                } else {
                    redirectUrl = ServiceURLs.tenant.public
                }
            }
        } else {
            redirectUrl = ServiceURLs.superAdmin.public
        }

        return NextResponse.json({
            success: true,
            redirectUrl
        })

    } catch (error: any) {
        console.error('Activation Error:', error)
        return NextResponse.json(
            { success: false, error: error.message || 'Activation failed' },
            { status: 500 }
        )
    }
}
