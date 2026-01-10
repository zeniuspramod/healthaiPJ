import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from "@/lib/auth"
import { getDiagnosticTenantContext } from '@healthai/database'

// Force recompile - updated to use database package
export async function GET(req: NextRequest) {
    const user = await getCurrentUser()
    if (!user?.tenantId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        console.log('[INTEGRATIONS_GET] Getting context for tenant:', user.tenantId)
        const context = await getDiagnosticTenantContext(user.tenantId)
        console.log('[INTEGRATIONS_GET] Context received:', { hasDb: !!context.db, isIsolated: context.isIsolated })

        const { db } = context

        const searchParams = req.nextUrl.searchParams
        const includeAvailable = searchParams.get('includeAvailable') === 'true'

        // Fetch configured integrations from diagnostic database
        // Note: Integration model is now available in diagnostic schema
        console.log('[INTEGRATIONS_GET] Calling db.integration.findMany')
        const integrations = await db.integration.findMany({
            where: {
                tenantId: user.tenantId,
            },
            orderBy: {
                createdAt: 'desc',
            },
        })

        // If includeAvailable is requested, fetch available integrations
        if (includeAvailable) {
            const { IntegrationConfigurationService } = await import('@healthai/services')
            const availableIntegrations = await IntegrationConfigurationService.getAvailableIntegrations(
                user.tenantId,
                { dbClient: db }  // Pass diagnostic database client
            )

            // Transform to match frontend expectations
            const available = availableIntegrations
                .filter(ai => !ai.isConfigured) // Only show unconfigured ones
                .map(ai => {
                    let configFields = ai.template.configSchema;

                    // Normalize configSchema to array format
                    if (configFields && !Array.isArray(configFields) && typeof configFields === 'object') {
                        // Inherit from JSON Schema format
                        const schema = configFields as any;
                        if (schema.properties) {
                            configFields = Object.keys(schema.properties).map(key => {
                                const prop = schema.properties[key];
                                return {
                                    key: key,
                                    label: prop.title || prop.label || key, // Fallback to key
                                    type: prop.format === 'password' || key.toLowerCase().includes('key') || key.toLowerCase().includes('secret') ? 'password' : (prop.type || 'text'),
                                    required: schema.required ? schema.required.includes(key) : false,
                                    placeholder: prop.description || '', // Use description as placeholder if no explicit placeholder
                                    description: prop.description
                                };
                            });
                        } else {
                            // Handle direct Key-Value object format (Super Admin style)
                            configFields = Object.entries(schema).map(([key, config]: [string, any]) => ({
                                key: key,
                                label: config.label || key,
                                type: config.type === 'secret' ? 'password' :
                                    config.type === 'select' ? 'select' :
                                        config.type === 'number' ? 'number' :
                                            config.type === 'url' ? 'url' : 'text',
                                required: config.required || false,
                                placeholder: config.helpText || config.placeholder || '',
                                description: config.helpText || config.description || '',
                                options: config.options // Preserve options for select types
                            }));
                        }
                    }

                    // Fallback if still not an array (e.g. empty or malformed)
                    if (!Array.isArray(configFields)) {
                        configFields = [];
                    }

                    return {
                        assignmentId: ai.assignment.id,
                        templateId: ai.template.id,
                        templateName: ai.template.name,
                        templateProvider: ai.template.provider,
                        templateCategory: ai.template.category,
                        templateDescription: ai.template.description,
                        configFields: configFields,
                        source: ai.source,
                        isDeprecated: ai.template.isDeprecated,
                        deprecationReason: ai.template.deprecationReason,
                        recommendedAlternative: ai.template.recommendedAlternative,
                    };
                })

            return NextResponse.json({
                integrations,
                available,
            })
        }

        // Default response
        return NextResponse.json({ integrations })
    } catch (error) {
        console.error('[INTEGRATIONS_GET]', error)
        return NextResponse.json(
            { error: 'Internal error' },
            { status: 500 }
        )
    }
}

export async function POST(req: NextRequest) {
    const user = await getCurrentUser()
    if (!user?.tenantId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const { db } = await getDiagnosticTenantContext(user.tenantId)

        const body = await req.json()
        const { assignmentId, name, config, isPrimary, priority } = body

        if (!assignmentId) {
            return NextResponse.json(
                { error: 'Assignment ID is required' },
                { status: 400 }
            )
        }

        // Use the IntegrationConfigurationService to configure the integration
        const { IntegrationConfigurationService } = await import('@healthai/services')

        const integration = await IntegrationConfigurationService.configureIntegration(
            user.tenantId,
            assignmentId,
            config,
            { dbClient: db } // Pass diagnostic context DB
        )

        // Update additional fields if provided
        if (name || isPrimary !== undefined || priority !== undefined) {
            const updated = await db.integration.update({
                where: { id: integration.id },
                data: {
                    ...(name && { name }),
                    ...(isPrimary !== undefined && { isPrimary }),
                    ...(priority !== undefined && { priority: parseInt(priority) || 0 }),
                },
            })
            return NextResponse.json(updated)
        }

        return NextResponse.json(integration)
    } catch (error: any) {
        console.error('[INTEGRATIONS_POST]', error)
        return NextResponse.json(
            { error: error.message || 'Internal error' },
            { status: 500 }
        )
    }
}
