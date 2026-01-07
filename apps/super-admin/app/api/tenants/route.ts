import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { managementDb } from '@healthai/database'
import {
    TenantService,
    TenantHierarchyService,
    AdministratorProvisioningService,
    AuditService,
    DatabaseConfigurationService
} from '@healthai/services'
import { prisma } from '@/lib/db'

// GET /api/super-admin/tenants - List/search tenants with enhanced filtering
export const GET = withSuperAdmin(async (request: Request) => {
    try {
        const url = new URL(request.url)
        const searchParams = url.searchParams
        const search = searchParams.get('search') || undefined
        const organizationType = searchParams.get('organizationType') || searchParams.get('type') || undefined
        const status = searchParams.get('status') || undefined
        const parentId = searchParams.get('parentId') || undefined
        const deploymentModel = searchParams.get('deploymentModel') || undefined
        const specialtyIdsParam = searchParams.get('specialtyIds')
        const specialtyIds = specialtyIdsParam ? specialtyIdsParam.split(',') : undefined
        const page = parseInt(searchParams.get('page') || '1')
        const pageSize = parseInt(searchParams.get('pageSize') || '20')

        // Validate organizationType if provided
        if (organizationType && !['hospital', 'clinic', 'practice', 'diagnostic_center'].includes(organizationType)) {
            return NextResponse.json(
                { error: { code: 'VALIDATION_ERROR', message: 'Invalid organization type' } },
                { status: 400 }
            )
        }

        // Validate deploymentModel if provided
        if (deploymentModel && !['shared', 'isolated'].includes(deploymentModel)) {
            return NextResponse.json(
                { error: { code: 'VALIDATION_ERROR', message: 'Invalid deployment model' } },
                { status: 400 }
            )
        }

        const result = await TenantHierarchyService.searchTenants({
            search,
            organizationType: organizationType as 'hospital' | 'clinic' | 'practice' | 'diagnostic_center' | undefined,
            status,
            parentId,
            deploymentModel: deploymentModel as 'shared' | 'isolated' | undefined,
            specialtyIds,
            page,
            pageSize,
        })

        // Fetch dynamic user counts for the retrieved tenants
        const tenantIds = result.tenants.map(t => t.id)

        // Single efficient query to get counts for all tenants in this page
        const userCounts = await prisma.authIdentity.groupBy({
            by: ['tenantId'],
            where: {
                tenantId: { in: tenantIds }
            },
            _count: {
                _all: true
            }
        })

        // Create a map for quick lookup
        const countMap = new Map()
        userCounts.forEach(count => {
            if (count.tenantId) {
                countMap.set(count.tenantId, count._count._all)
            }
        })

        // Inject dynamic counts into the tenant objects
        const enrichedTenants = result.tenants.map(tenant => ({
            ...tenant,
            currentUserCount: countMap.get(tenant.id) || 0 // Usage is now dynamic
        }))

        // Transform to match frontend expectations
        return NextResponse.json({
            tenants: enrichedTenants,
            total: result.pagination.total,
            page: result.pagination.page,
            pageSize: result.pagination.pageSize,
            totalPages: result.pagination.totalPages,
        })
    } catch (error) {
        console.error('Error searching tenants:', error)
        return NextResponse.json(
            { error: { code: 'INTERNAL_ERROR', message: 'Failed to search tenants' } },
            { status: 500 }
        )
    }
})

// POST /api/super-admin/tenants - Create new tenant
export const POST = withSuperAdmin(async (request: Request, context: any) => {
    try {
        const body = await request.json()

        // Validate required fields (including new organizational fields)
        const requiredFields = ['name', 'type', 'phone', 'email', 'timezone', 'deploymentModel']
        for (const field of requiredFields) {
            if (!body[field]) {
                return NextResponse.json(
                    { error: { code: 'VALIDATION_ERROR', message: `Missing required field: ${field}`, field } },
                    { status: 400 }
                )
            }
        }

        // Validate subdomain if provided
        if (body.subdomain) {
            const { SubdomainService } = await import('@healthai/services')

            const validation = SubdomainService.validateSubdomainFormat(body.subdomain)
            if (!validation.valid) {
                return NextResponse.json(
                    { error: { code: 'VALIDATION_ERROR', message: validation.errors[0], field: 'subdomain' } },
                    { status: 400 }
                )
            }

            const availability = await SubdomainService.checkSubdomainAvailability(body.subdomain)
            if (!availability.available) {
                return NextResponse.json(
                    { error: { code: 'VALIDATION_ERROR', message: 'Subdomain is not available', field: 'subdomain', suggestions: availability.suggestions } },
                    { status: 400 }
                )
            }
        }

        // Validate split address fields
        if (!body.street || !body.city || !body.state || !body.zipCode) {
            return NextResponse.json(
                { error: { code: 'VALIDATION_ERROR', message: 'Address is required. Provide street, city, state, and zipCode fields', field: 'address' } },
                { status: 400 }
            )
        }

        // Validate organization type
        if (!['hospital', 'clinic', 'practice', 'diagnostic_center'].includes(body.type)) {
            return NextResponse.json(
                { error: { code: 'VALIDATION_ERROR', message: 'Organization type must be hospital, clinic, practice, or diagnostic_center' } },
                { status: 400 }
            )
        }

        // Validate deployment model
        if (!['shared', 'isolated'].includes(body.deploymentModel)) {
            return NextResponse.json(
                { error: { code: 'VALIDATION_ERROR', message: 'Deployment model must be either "shared" or "isolated"' } },
                { status: 400 }
            )
        }

        // Validate parent tenant if provided
        if (body.parentTenantId) {
            if (body.parentTenantId === body.id) {
                return NextResponse.json(
                    { error: { code: 'VALIDATION_ERROR', message: 'A tenant cannot be its own parent' } },
                    { status: 400 }
                )
            }
        }

        // Extract integration template IDs from integrations array
        const integrationTemplateIds = body.integrations?.map((integration: any) => integration.templateId) || []

        // Extract administrators array
        const administrators = body.administrators || []

        // Use deploymentModel directly from request body
        const deploymentModel = body.deploymentModel

        // Validate database configuration for isolated deployments (but don't provision yet)
        if (deploymentModel === 'isolated') {
            if (!body.databaseProvisioningMode) {
                return NextResponse.json(
                    { error: { code: 'VALIDATION_ERROR', message: 'Database provisioning mode is required for isolated deployments', field: 'databaseProvisioningMode' } },
                    { status: 400 }
                )
            }

            // For existing database mode, validate connection configuration
            if (body.databaseProvisioningMode === 'existing') {
                if (!body.databaseConnectionConfig) {
                    return NextResponse.json(
                        { error: { code: 'VALIDATION_ERROR', message: 'Database connection configuration is required for existing database mode', field: 'databaseConnectionConfig' } },
                        { status: 400 }
                    )
                }

                const { host, port, username, password } = body.databaseConnectionConfig
                if (!host || !port || !username || !password) {
                    return NextResponse.json(
                        { error: { code: 'VALIDATION_ERROR', message: 'All database connection fields (host, port, username, password) are required', field: 'databaseConnectionConfig' } },
                        { status: 400 }
                    )
                }

                // Test database connection before proceeding
                try {
                    const testConfig = {
                        host,
                        port,
                        database: 'postgres', // Test connection to default database
                        username,
                        password,
                        ssl: body.databaseConnectionConfig.ssl ?? true,
                    }

                    const connectionTest = await DatabaseConfigurationService.testConnection(testConfig)
                    if (!connectionTest.success) {
                        return NextResponse.json(
                            { error: { code: 'CONNECTION_ERROR', message: `Database connection test failed: ${connectionTest.error || connectionTest.message}`, field: 'databaseConnectionConfig' } },
                            { status: 400 }
                        )
                    }
                } catch (error) {
                    return NextResponse.json(
                        { error: { code: 'CONNECTION_ERROR', message: `Failed to test database connection: ${error instanceof Error ? error.message : 'Unknown error'}`, field: 'databaseConnectionConfig' } },
                        { status: 400 }
                    )
                }
            }

            // For new database provisioning, no validation needed - will be handled post-creation
        }

        // Auto-generate orgCode if not provided using name (e.g. "City Hospital" -> "CITY-HOSPITAL")
        const orgCode = body.orgCode || body.name.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/(^-|-$)/g, '').substring(0, 20);

        const tenant = await TenantService.createTenant({
            name: body.name,
            type: body.type, // This should match OrganizationType code
            orgCode: orgCode,
            // Use split address fields
            street: body.street,
            city: body.city,
            state: body.state,
            zipCode: body.zipCode,
            country: body.country || 'USA',
            phone: body.phone,
            email: body.email,
            timezone: body.timezone,
            workingHoursStart: body.workingHoursStart,
            workingHoursEnd: body.workingHoursEnd,
            appointmentDuration: body.appointmentDuration,
            maxUsers: body.maxUsers,
            storageQuotaMB: body.storageQuotaMB,
            apiRateLimit: body.apiRateLimit,
            // @ts-ignore
            parentTenantId: body.parentTenantId,
            deploymentModel: deploymentModel,
            specialtyIds: body.specialtyIds,
            subscriptionPlanId: body.subscriptionPlanId,
            integrationTemplateIds: integrationTemplateIds,
            administrators: administrators,
            // Contact information
            primaryContactName: body.primaryContact?.name,
            primaryContactEmail: body.primaryContact?.email,
            primaryContactPhone: body.primaryContact?.phone,
            primaryContactTitle: body.primaryContact?.title,
            adminContactName: body.adminContact?.name,
            adminContactEmail: body.adminContact?.email,
            adminContactPhone: body.adminContact?.phone,
            adminContactTitle: body.adminContact?.title,
            billingContactName: body.billingContact?.name,
            billingContactEmail: body.billingContact?.email,
            billingContactPhone: body.billingContact?.phone,
            billingContactTitle: body.billingContact?.title,
            // Subdomain foundation
            subdomain: body.subdomain?.toLowerCase(),
        }, context.session.user.id)

        // Store database provisioning information for post-creation processing
        // Database provisioning will be handled separately after tenant creation
        if (deploymentModel === 'isolated') {
            // Store provisioning mode and connection config in tenant metadata for later use
            const provisioningMetadata = {
                databaseProvisioningMode: body.databaseProvisioningMode,
                databaseConnectionConfig: body.databaseConnectionConfig,
                provisioningPending: true,
            }

            // Update tenant with provisioning metadata
            await prisma.tenant.update({
                where: { id: tenant.id },
                data: {
                    // Store provisioning info in a JSON field or use existing fields
                    // For now, we'll use a simple flag to indicate provisioning is needed
                    databaseHost: body.databaseProvisioningMode === 'existing' ? body.databaseConnectionConfig?.host : null,
                    databasePort: body.databaseProvisioningMode === 'existing' ? body.databaseConnectionConfig?.port : null,
                }
            })
        }

        // Audit log is now handled within TenantService.createTenant

        return NextResponse.json(tenant, { status: 201 })
    } catch (error) {
        console.error('Error creating tenant:', error)
        const message = error instanceof Error ? error.message : 'Failed to create tenant'
        return NextResponse.json({ error: { code: 'CREATION_ERROR', message } }, { status: 400 })
    }
})
