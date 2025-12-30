import { NextRequest, NextResponse } from 'next/server'
import { managementDb, sharedDiagnosticDb } from '@healthai/database'
import bcrypt from 'bcryptjs'

export async function POST(req: NextRequest) {
    try {
        const body = await req.json()
        const {
            organizationName,
            subdomain,
            city,
            state,
            adminFirstName,
            adminLastName,
            adminEmail,
            adminPhone,
            adminPassword
        } = body

        console.log('[DiagnosticSignup] Starting registration for:', subdomain)

        // 1. Validate subdomain availability
        const existing = await managementDb.tenant.findUnique({
            where: { subdomain }
        })

        if (existing) {
            return NextResponse.json({ error: 'Subdomain already taken' }, { status: 400 })
        }

        // 2. Create Tenant in Management DB
        console.log('[DiagnosticSignup] Creating tenant in management DB')
        const tenant = await managementDb.tenant.create({
            data: {
                name: organizationName,
                subdomain,
                orgCode: subdomain, // Use subdomain as orgCode
                deploymentModel: 'shared',
                status: 'active',
                organizationType: {
                    connect: { code: 'diagnostic_center' } // Must exist in OrganizationType
                }
            }
        })

        console.log('[DiagnosticSignup] Tenant created:', tenant.id)

        // 3. Create TenantConfig in Diagnostic DB
        console.log('[DiagnosticSignup] Creating tenant config in diagnostic DB')
        await sharedDiagnosticDb.tenantConfig.create({
            data: {
                tenantId: tenant.id,
                tenantName: organizationName,
                deploymentModel: 'shared',
                superAdminApiUrl: process.env.SUPER_ADMIN_API_BASE_URL!,
                superAdminApiKey: process.env.SUPER_ADMIN_API_KEY!,
                timezone: 'Asia/Kolkata',
                currency: 'INR',
                dateFormat: 'DD/MM/YYYY',
                systemOfMeasurement: 'metric'
            }
        })

        // 4. Create Admin User in Diagnostic DB
        console.log('[DiagnosticSignup] Creating admin user in diagnostic DB')
        const hashedPassword = await bcrypt.hash(adminPassword, 10)
        await sharedDiagnosticDb.user.create({
            data: {
                tenantId: tenant.id,
                email: adminEmail,
                password: hashedPassword,
                firstName: adminFirstName,
                lastName: adminLastName,
                phone: adminPhone,
                role: 'admin',
                staffType: 'admin',
                isActive: true
            }
        })

        console.log('[DiagnosticSignup] Registration complete for:', subdomain)

        return NextResponse.json({
            success: true,
            subdomain,
            message: 'Diagnostic center created successfully'
        })

    } catch (error: any) {
        console.error('[DiagnosticSignup] Registration error:', error)
        return NextResponse.json({
            error: error.message || 'Registration failed'
        }, { status: 500 })
    }
}
