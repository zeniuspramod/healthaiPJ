
import { NextRequest, NextResponse } from 'next/server'
import { managementDb } from '@healthai/database'
import { AdministratorProvisioningService } from '@healthai/services'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'

export async function POST(req: NextRequest) {
    try {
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

        const verificationRecord = await managementDb.verificationToken.findFirst({
            where: {
                identifier: email,
                token: tokenHash,
                isUsed: false,
                expires: {
                    gt: new Date()
                }
            }
        })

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
            await managementDb.superAdmin.update({
                where: { email: email },
                data: { isActive: true }
            })
        }

        // 4. Update AuthIdentity (Centralized Auth)
        await managementDb.authIdentity.update({
            where: { email: email },
            data: {
                passwordHash: hashedPassword,
                isEmailVerified: true,
                isActive: true
            }
        })

        // 5. Mark Token as Used
        await managementDb.verificationToken.update({
            where: { id: verificationRecord.id },
            data: {
                isUsed: true,
                usedAt: new Date()
            }
        })

        // 6. Return Redirect URL
        let redirectUrl = '/'
        if (verificationRecord.tenantId) {
            const tenant = await managementDb.tenant.findUnique({
                where: { id: verificationRecord.tenantId },
                select: { tenantPortalUrl: true, type: true }
            })
            if (tenant) {
                // Priority:
                // 1. Tenant-specific URL (custom domain)
                // 2. Environment variable for portal type
                // 3. Hardcoded fallback (last resort)
                if (tenant.tenantPortalUrl) {
                    redirectUrl = tenant.tenantPortalUrl
                } else if (tenant.type === 'diagnostic_center') {
                    redirectUrl = process.env.DIAGNOSTIC_PORTAL_URL || 'http://localhost:3003'
                } else {
                    redirectUrl = process.env.TENANT_PORTAL_URL || 'http://localhost:3001'
                }
            }
        } else {
            redirectUrl = process.env.SUPER_ADMIN_URL || 'http://localhost:3000'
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
