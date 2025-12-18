import { NextResponse } from 'next/server'

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const { organization, admin, deployment } = body

        // 1. Construct the payload for Super Admin API
        // Mapping frontend signup form to Super Admin Tenant Tenant structure
        const tenantPayload = {
            name: organization.name,
            type: organization.type,
            email: organization.email,
            phone: organization.phone,
            street: organization.street,
            city: organization.city,
            state: organization.state,
            zipCode: organization.zipCode,
            country: organization.country || 'USA',
            timezone: organization.timezone || 'UTC',

            // Deployment
            deploymentModel: deployment.model, // 'shared' or 'isolated'
            subdomain: deployment.subdomain,
            // Pass subscription plan (will be resolved by type on backend)
            subscriptionPlanId: deployment.subscriptionPlanId,

            // Database provisioning for isolated (default to auto-provisioning)
            databaseProvisioningMode: deployment.model === 'isolated' ? 'new' : undefined,

            // Admin User (passed as administrators array)
            administrators: [{
                firstName: admin.firstName,
                lastName: admin.lastName,
                email: admin.email,
                phone: admin.phone,
                role: 'admin',
                password: admin.password // Pass manual password
            }],

            // Default settings for public signup
            status: 'trial',
            maxUsers: 5,

            // Map Admin to Primary Contact
            primaryContactName: `${admin.firstName} ${admin.lastName}`,
            primaryContactEmail: admin.email,
            primaryContactPhone: admin.phone,
            primaryContactTitle: 'Administrator',

            adminContactName: `${admin.firstName} ${admin.lastName}`,
            adminContactEmail: admin.email,
            adminContactPhone: admin.phone,
            adminContactTitle: 'Administrator',
        }

        const superAdminUrl = process.env.SUPER_ADMIN_API_BASE_URL || 'http://localhost:3000/api'
        const superAdminKey = process.env.SUPER_ADMIN_API_KEY || 'development-super-admin-key'

        // 2. Call Super Admin API
        const response = await fetch(`${superAdminUrl}/tenants`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-super-admin-key': superAdminKey
            },
            body: JSON.stringify(tenantPayload)
        })

        // Check response type
        const contentType = response.headers.get('content-type')
        console.log('Super Admin Response Status:', response.status)
        console.log('Super Admin Response Content-Type:', contentType)

        const responseText = await response.text()
        console.log('Super Admin Response Body Preview:', responseText.substring(0, 500))

        if (!response.ok) {
            let errorMessage = 'Failed to register tenant'
            try {
                // Try parsing as JSON
                const errorJson = JSON.parse(responseText)
                errorMessage = errorJson.error?.message || errorMessage
            } catch (e) {
                // If not JSON, use text or generic message
                console.error('Failed to parse error response as JSON. It is likely HTML.')
                if (responseText.includes('<!DOCTYPE html>')) {
                    errorMessage = `Server returned HTML (Login Page or Error Page). Status: ${response.status}`
                } else {
                    errorMessage = `Server returned: ${responseText.substring(0, 100)}`
                }
            }

            return NextResponse.json(
                { error: errorMessage },
                { status: response.status }
            )
        }

        const result = JSON.parse(responseText)

        // 3. Return success
        return NextResponse.json({
            success: true,
            tenantId: result.id,
            message: 'Tenant registered successfully'
        })

    } catch (error: any) {
        console.error('Registration error details:', error)
        console.error('Registration error stack:', error.stack)
        return NextResponse.json(
            { error: `Internal server error during registration: ${error.message}` },
            { status: 500 }
        )
    }
}
