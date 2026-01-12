import { NextResponse } from 'next/server'
import { 
    getEnvironmentConfig, 
    logError, 
    logInfo, 
    createErrorResponse, 
    createSuccessResponse 
} from "@/lib/utils/api-utils"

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

        // Get environment configuration
        const envConfig = getEnvironmentConfig()

        // 2. Call Super Admin API
        const response = await fetch(`${envConfig.superAdminApiUrl}/tenants`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-super-admin-key': envConfig.superAdminApiKey
            },
            body: JSON.stringify(tenantPayload)
        })

        // Check response type
        const contentType = response.headers.get('content-type')
        
        await logInfo('TENANT_REGISTRATION_REQUEST', 'Tenant registration request sent to super admin', {
            tenantName: tenant.name,
            adminEmail: admin.email,
            status: response.status,
            contentType,
        })

        const responseText = await response.text()

        if (!response.ok) {
            let errorMessage = 'Failed to register tenant'
            try {
                // Try parsing as JSON
                const errorJson = JSON.parse(responseText)
                errorMessage = errorJson.error?.message || errorMessage
            } catch (e) {
                // If not JSON, use text or generic message
                await logError('TENANT_REGISTRATION_PARSE_ERROR', 
                    'Failed to parse error response as JSON. It is likely HTML.', 
                    { 
                        responseText: responseText.substring(0, 200),
                        status: response.status,
                        contentType,
                    }
                )
                
                if (responseText.includes('<!DOCTYPE html>')) {
                    errorMessage = `Server returned HTML (Login Page or Error Page). Status: ${response.status}`
                } else {
                    errorMessage = `Server returned: ${responseText.substring(0, 100)}`
                }
            }

            await logError('TENANT_REGISTRATION_FAILED', errorMessage, {
                tenantName: tenantPayload.tenant?.name,
                adminEmail: tenantPayload.admin?.email,
                status: response.status,
                errorMessage,
            })

            return createErrorResponse(errorMessage, response.status)
        }

        const result = JSON.parse(responseText)

        // Log successful registration
        await logInfo('TENANT_REGISTRATION_SUCCESS', 'Tenant registered successfully', {
            tenantId: result.id,
            tenantName: tenantPayload.tenant?.name,
            adminEmail: tenantPayload.admin?.email,
        })

        // 3. Return success
        return createSuccessResponse({
            tenantId: result.id,
            message: 'Tenant registered successfully'
        })

    } catch (error: any) {
        await logError('TENANT_REGISTRATION_ERROR', error, {
            tenantName: body?.organization?.name,
            adminEmail: body?.admin?.email,
            errorMessage: error.message,
            errorStack: error.stack,
        })
        
        return createErrorResponse(
            `Internal server error during registration: ${error.message}`,
            500
        )
    }
}
