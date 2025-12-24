import { ApplicationClient, ManagementClient, ApplicationTypes, ManagementTypes } from '@healthai/database'
import { getApplicationClient, getManagementClient } from '../infrastructure/shared-database-client'

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface EffectiveIntegration {
    integration: ApplicationTypes.Integration
    source: 'direct' | 'inherited' | 'override'
    parentTenantId?: string
    assignment: ManagementTypes.IntegrationAssignment & {
        template: ManagementTypes.IntegrationTemplate
    }
}

export interface SharedIntegrationUsage {
    integration: ApplicationTypes.Integration
    parentTenant: ManagementTypes.Tenant
    childUsage: Array<{
        tenant: ManagementTypes.Tenant
        isOverridden: boolean
        usageStats?: {
            requestCount: number
            errorCount: number
            lastUsed?: Date
        }
    }>
}

// ============================================
// SERVICE CLASS
// ============================================

export class IntegrationInheritanceService {
    /**
     * Get effective integrations for a tenant (including inherited from parent)
     * Combines direct assignments, inherited integrations, and overrides
     */
    static async getEffectiveIntegrations(
        tenantId: string,
        category?: string
    ): Promise<EffectiveIntegration[]> {
        const managementClient = getManagementClient()
        const applicationClient = getApplicationClient()

        // Get tenant with parent relationship from Management DB
        const tenant = await managementClient.tenant.findUnique({
            where: { id: tenantId },
            select: {
                id: true,
                parentTenantId: true,
            },
        })

        if (!tenant) {
            throw new Error('Tenant not found')
        }

        const effectiveIntegrations: EffectiveIntegration[] = []

        // 1. Get direct assignments and their configured instances
        const directAssignments = await managementClient.integrationAssignment.findMany({
            where: {
                tenantId,
                ...(category && {
                    template: {
                        category,
                    },
                }),
            },
            include: {
                template: true,
            },
        })

        if (directAssignments.length > 0) {
            const assignmentIds = directAssignments.map(a => a.id)

            // Fetch integrations from Application DB
            const directIntegrations = await applicationClient.integration.findMany({
                where: {
                    tenantId,
                    assignmentId: { in: assignmentIds },
                    isOverride: false,
                }
            })

            // Map them (One assignment might have multiple integrations? Usually 1:1 active/inactive, but let's iterate)
            for (const assignment of directAssignments) {
                const integrationsForAssignment = directIntegrations.filter(i => i.assignmentId === assignment.id)
                for (const integration of integrationsForAssignment) {
                    effectiveIntegrations.push({
                        integration,
                        source: 'direct',
                        assignment: {
                            ...assignment,
                            // template is already included
                        },
                    })
                }
            }
        }

        // 2. Get inherited integrations from parent (if tenant has a parent)
        if (tenant.parentTenantId) {
            // Get parent's shared assignments
            const parentSharedAssignments = await managementClient.integrationAssignment.findMany({
                where: {
                    tenantId: tenant.parentTenantId,
                    isShared: true,
                    ...(category && {
                        template: {
                            category,
                        },
                    }),
                },
                include: {
                    template: true,
                },
            })

            if (parentSharedAssignments.length > 0) {
                const parentAssignmentIds = parentSharedAssignments.map(a => a.id)

                // Fetch parent integrations (Must be Active)
                const parentIntegrations = await applicationClient.integration.findMany({
                    where: {
                        tenantId: tenant.parentTenantId,
                        assignmentId: { in: parentAssignmentIds },
                        status: 'active',
                    }
                })

                if (parentIntegrations.length > 0) {
                    const parentIntegrationIds = parentIntegrations.map(i => i.id)

                    // Check if child has overrides for any of these
                    const childOverrides = await applicationClient.integration.findMany({
                        where: {
                            tenantId,
                            isOverride: true,
                            overridesIntegrationId: { in: parentIntegrationIds },
                        },
                    })

                    const overrideMap = new Map(
                        childOverrides.map((o) => [o.overridesIntegrationId, o])
                    )

                    // Add inherited or overridden integrations
                    // Iterate over parent integrations, find their assignment
                    for (const parentIntegration of parentIntegrations) {
                        // Find assignment for this integration
                        const assignment = parentSharedAssignments.find(a => a.id === parentIntegration.assignmentId)

                        if (!assignment) continue; // Should not happen

                        const override = overrideMap.get(parentIntegration.id) // Key is parentIntegration.id (overridesIntegrationId)

                        if (override) {
                            // Child has an override
                            effectiveIntegrations.push({
                                integration: override,
                                source: 'override',
                                parentTenantId: tenant.parentTenantId,
                                assignment,
                            })
                        } else {
                            // Use parent's integration
                            effectiveIntegrations.push({
                                integration: parentIntegration,
                                source: 'inherited',
                                parentTenantId: tenant.parentTenantId,
                                assignment,
                            })
                        }
                    }
                }
            }
        }

        return effectiveIntegrations
    }

    /**
     * Create an override for a shared parent integration
     * Allows child tenant to use different configuration
     */
    static async createOverride(
        tenantId: string,
        sharedIntegrationId: string,
        config: Record<string, any>
    ): Promise<ApplicationTypes.Integration> {
        const managementClient = getManagementClient()
        const applicationClient = getApplicationClient()

        // Get the shared integration from Application DB
        const sharedIntegration = await applicationClient.integration.findUnique({
            where: { id: sharedIntegrationId },
        })

        if (!sharedIntegration) {
            throw new Error('Shared integration not found')
        }

        if (!sharedIntegration.assignmentId) {
            throw new Error('Shared integration has no assignment')
        }

        // Verify assignment from Management DB
        const assignment = await managementClient.integrationAssignment.findUnique({
            where: { id: sharedIntegration.assignmentId },
            include: { template: true }
        })

        if (!assignment) {
            throw new Error('Integration assignment not found')
        }

        // Verify the integration is shared
        if (!assignment.isShared) {
            throw new Error('Integration is not marked as shared')
        }

        // Verify the tenant is a child of the parent
        // The sharedIntegration.tenantId MUST be the parentTenantId of current tenant
        const childTenant = await managementClient.tenant.findUnique({
            where: { id: tenantId },
            select: { parentTenantId: true }
        })

        if (childTenant?.parentTenantId !== sharedIntegration.tenantId) {
            throw new Error('Tenant is not a child of the parent tenant')
        }

        // Check if override already exists
        const existingOverride = await applicationClient.integration.findFirst({
            where: {
                tenantId,
                overridesIntegrationId: sharedIntegrationId,
            },
        })

        if (existingOverride) {
            throw new Error('Override already exists for this integration')
        }

        // Validate config is handled by caller or we duplicate generic validation here.
        // Assuming caller handles detailed validation or we trust the input for this migration step.
        // (Ideally, import validateTemplateConfig from ConfigurationService or similar, but avoid circular deps)

        // Create override integration
        const override = await applicationClient.integration.create({
            data: {
                name: sharedIntegration.name,
                provider: sharedIntegration.provider,
                category: sharedIntegration.category,
                config,
                status: 'inactive', // Start as inactive, needs testing
                tenantId,
                assignmentId: sharedIntegration.assignmentId,
                isOverride: true,
                overridesIntegrationId: sharedIntegrationId,
            },
        })

        return override
    }

    /**
     * Remove an override and revert to parent's shared integration
     */
    static async removeOverride(tenantId: string, integrationId: string): Promise<void> {
        const applicationClient = getApplicationClient()

        const override = await applicationClient.integration.findUnique({
            where: { id: integrationId },
        })

        if (!override) {
            throw new Error('Integration not found')
        }

        if (override.tenantId !== tenantId) {
            throw new Error('Integration does not belong to this tenant')
        }

        if (!override.isOverride) {
            throw new Error('Integration is not an override')
        }

        // Delete the override
        await applicationClient.integration.delete({
            where: { id: integrationId },
        })
    }

    /**
     * Share an integration with child tenants
     * Marks the assignment as shared
     */
    static async shareIntegrationWithChildren(integrationId: string): Promise<void> {
        const managementClient = getManagementClient()
        const applicationClient = getApplicationClient()

        const integration = await applicationClient.integration.findUnique({
            where: { id: integrationId },
        })

        if (!integration) {
            throw new Error('Integration not found')
        }

        if (!integration.assignmentId) {
            throw new Error('Integration does not have an assignment')
        }

        // Check if tenant has children
        const tenant = await managementClient.tenant.findUnique({
            where: { id: integration.tenantId },
            include: { childTenants: { select: { id: true } } }
        })

        if (!tenant || tenant.childTenants.length === 0) {
            throw new Error('Tenant has no child tenants')
        }

        // Update assignment to mark as shared
        await managementClient.integrationAssignment.update({
            where: { id: integration.assignmentId },
            data: { isShared: true },
        })
    }

    /**
     * Unshare an integration from child tenants
     * Removes shared flag and deletes child overrides
     */
    static async unshareIntegrationFromChildren(integrationId: string): Promise<void> {
        const managementClient = getManagementClient()
        const applicationClient = getApplicationClient()

        const integration = await applicationClient.integration.findUnique({
            where: { id: integrationId },
        })

        if (!integration) {
            throw new Error('Integration not found')
        }

        if (!integration.assignmentId) {
            throw new Error('Integration does not have an assignment')
        }

        const assignment = await managementClient.integrationAssignment.findUnique({
            where: { id: integration.assignmentId }
        })

        if (!assignment?.isShared) {
            throw new Error('Integration is not currently shared')
        }

        // Delete all child overrides
        await applicationClient.integration.deleteMany({
            where: {
                overridesIntegrationId: integrationId,
            },
        })

        // Update assignment to remove shared flag
        await managementClient.integrationAssignment.update({
            where: { id: integration.assignmentId },
            data: { isShared: false },
        })
    }
}
