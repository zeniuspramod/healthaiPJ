
import { NextResponse } from 'next/server'
import { getDbClient } from '@/lib/db'
import { hash } from 'bcryptjs'

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const { firstName, lastName, email, password, phone, dob, gender } = body

        // 1. Resolve Tenant Context
        let tenantId = body.tenantId

        if (!tenantId) {
            const host = request.headers.get('host') || ''
            // Try to resolve from host subdomain
            const parts = host.split('.')
            let subdomain = ''
            if (parts.length > 1) {
                if (host.includes('localhost')) {
                    if (parts.length >= 2 && parts[0] !== 'localhost') subdomain = parts[0]
                } else {
                    if (parts[0] !== 'www') subdomain = parts[0]
                }
            }

            if (subdomain) {
                try {
                    const superAdminBase = process.env.SUPER_ADMIN_API_BASE_URL || 'http://localhost:3000'
                    const baseUrl = superAdminBase.replace(/\/$/, '').replace(/\/api$/, '')
                    const res = await fetch(`${baseUrl}/api/tenants/by-subdomain/${subdomain}`, {
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${process.env.SUPER_ADMIN_API_KEY || ''}`
                        }
                    })
                    if (res.ok) {
                        const data = await res.json()
                        if (data.tenantId) {
                            tenantId = data.tenantId
                        }
                    }
                } catch (e) {
                    console.error('Failed to resolve subdomain in register', e)
                }
            }

            if (!tenantId) {
                return NextResponse.json(
                    { error: 'Tenant context missing. Please ensure you are accessing the correct clinic URL.' },
                    { status: 400 }
                )
            }
        }

        // 2. Get Database Connection for Tenant
        const prisma = await getDbClient(tenantId)

        if (!prisma) {
            return NextResponse.json(
                { error: 'Invalid tenant or configuration' },
                { status: 404 }
            )
        }

        // 3. Check existing user
        const existingUser = await prisma.user.findUnique({
            where: { email }
        })

        if (existingUser) {
            return NextResponse.json(
                { error: 'User already exists with this email' },
                { status: 409 }
            )
        }

        // 4. Create Patient Record
        // We'll generate an MRN or use a temp one
        const mrn = `P-${Date.now().toString().slice(-6)}`

        const patient = await prisma.patient.create({
            data: {
                firstName,
                lastName,
                email,
                phone,
                dateOfBirth: new Date(dob),
                gender: gender || 'other',
                mrn,
                tenantId: tenantId,
                // Required schema fields defaults:
                address: "Not Provided",
                emergencyContactName: "Not Provided",
                emergencyContactRelationship: "Other",
                emergencyContactPhone: "0000000000"
            }
        })

        // 5. Create User Record and Auth Identity via Service
        // We use the centralized service to ensure AuthIdentity is created in Management DB
        const { UserCreationService } = await import('@healthai/services')

        try {
            await UserCreationService.createUser({
                email,
                password, // Will be hashed by service
                firstName,
                lastName,
                role: 'patient',
                tenantId: tenantId,
                portal: 'patient',
                phone: phone,
                patientId: patient.id // Link to patient
            })

            // Fetch the user ID from the created user to return it?
            // UserCreationService returns { identityId, userId }
            // Let's optimize return usage if needed.
            // But we can just query it or trust the service.
            // Wait, createUser returns { identityId, userId }.

            // To be safe regarding return types, let's capture the result
            // const { userId } = ...

        } catch (authError) {
            console.error('Auth Identity Creation Failed, Rolling back Patient record', authError)
            // Rollback Patient
            await prisma.patient.delete({ where: { id: patient.id } })
            throw authError
        }

        // Return success matching previous response format
        // We need the userId.
        // Let's verify UserCreationService return type.
        // It returns { identityId, userId }.

        // Re-writing the call to capture userId
        const { userId } = await UserCreationService.createUser({
            email,
            password,
            firstName,
            lastName,
            role: 'patient',
            tenantId: tenantId,
            portal: 'patient',
            phone: phone,
            patientId: patient.id
        })

        return NextResponse.json({
            success: true,
            userId: userId,
            mrn: patient.mrn,
            message: 'Registration successful'
        })

    } catch (error: any) {
        console.error('Patient Registration Error:', error)
        return NextResponse.json(
            { error: error.message || 'Registration failed' },
            { status: 500 }
        )
    }
}
