/**
 * User Provisioning Service
 * 
 * NOTE: This service is a stub for the Super Admin Portal.
 * User provisioning should be done through the Tenant Portal API,
 * as users are stored in the Tenant database, not the Super Admin database.
 * 
 * The Super Admin Portal can trigger user provisioning by calling
 * the Tenant Portal API with the appropriate credentials.
 */

import { prisma } from '@/lib/db'

import { sendTenantAdminWelcomeEmail } from '@healthai/services'

export interface CreateTenantAdminData {
    tenantId: string
    email: string
    password: string
    firstName: string
    lastName: string
    phone: string
}

export class UserProvisioningService {
    /**
     * Provision a tenant administrator
     * 
     * In production, this would:
     * 1. Call the Tenant Portal API to create the user
     * 2. Send welcome email with credentials
     * 3. Log the action in audit logs
     */
    static async provisionTenantAdmin(data: CreateTenantAdminData) {
        // Validate tenant exists
        const tenant = await prisma.tenant.findUnique({
            where: { id: data.tenantId },
        })

        if (!tenant) {
            throw new Error('Tenant not found')
        }

        console.log(`[USER PROVISIONING] Creating tenant admin for: ${tenant.name}`)
        console.log(`  Email: ${data.email}`)
        console.log(`  Name: ${data.firstName} ${data.lastName}`)

        // In production, this would call the Tenant Portal API:
        // const response = await fetch(`${tenant.tenantApiUrl}/api/users`, {
        //     method: 'POST',
        //     headers: {
        //         'Authorization': `Bearer ${tenant.tenantApiKey}`,
        //         'Content-Type': 'application/json',
        //     },
        //     body: JSON.stringify({
        //         email: data.email,
        //         password: data.password,
        //         firstName: data.firstName,
        //         lastName: data.lastName,
        //         phone: data.phone,
        //         role: 'admin',
        //     }),
        // })

        // Send welcome email
        const loginUrl = tenant.tenantApiUrl || process.env.TENANT_PORTAL_URL || 'http://localhost:3001'
        await sendTenantAdminWelcomeEmail(data.tenantId, data.email, {
            email: data.email,
            activationLink: loginUrl, // Using login URL as activation link for now
            tenantName: tenant.name,
        })

        // Return mock user object
        return {
            id: 'mock-user-id',
            tenantId: data.tenantId,
            email: data.email,
            firstName: data.firstName,
            lastName: data.lastName,
            phone: data.phone,
            role: 'admin',
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
        }
    }

    /**
     * Deprovision a tenant administrator
     */
    static async deprovisionTenantAdmin(tenantId: string, userId: string) {
        console.log(`[USER PROVISIONING] Deprovisioning user: ${userId} for tenant: ${tenantId}`)

        // In production, this would call the Tenant Portal API to deactivate the user

        return { success: true }
    }

    /**
     * Reset tenant administrator password
     */
    static async resetTenantAdminPassword(tenantId: string, userId: string, newPassword: string) {
        console.log(`[USER PROVISIONING] Resetting password for user: ${userId}`)

        // In production, this would call the Tenant Portal API to reset the password

        return { success: true }
    }
}
