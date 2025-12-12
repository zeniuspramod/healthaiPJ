import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/db"
import { encryptConfig } from "@/lib/integrations/encryption"
import { IntegrationInheritanceService } from "@/lib/services/integration-inheritance-service"
import { IntegrationConfigurationService } from "@/lib/services/integration-configuration-service"

export async function GET(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        // Only admins can manage integrations
        if (!["admin", "super_admin"].includes(session.user.role)) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        const { searchParams } = new URL(req.url)
        const category = searchParams.get("category") || undefined
        const includeAvailable = searchParams.get("includeAvailable") === "true"

        // Get effective integrations (configured instances with source info)
        const effectiveIntegrations = await IntegrationInheritanceService.getEffectiveIntegrations(
            session.user.tenantId,
            category
        )

        // Sanitize - remove encrypted config
        const sanitizedEffective = effectiveIntegrations.map(ei => ({
            ...ei.integration,
            config: {}, // Remove config from response
            source: ei.source, // direct, inherited, override
            parentTenantId: ei.parentTenantId,
            assignmentId: ei.assignment.id,
            templateName: ei.assignment.template.name,
            templateProvider: ei.assignment.template.provider,
            // Include deprecation info
            isDeprecated: ei.assignment.template.isDeprecated,
            deprecatedAt: ei.assignment.template.deprecatedAt,
            deprecationReason: ei.assignment.template.deprecationReason,
            recommendedAlternative: ei.assignment.template.recommendedAlternative,
            endOfLifeDate: ei.assignment.template.endOfLifeDate,
        }))

        // Optionally include available (assigned but not configured) integrations
        let availableIntegrations: any[] = []
        if (includeAvailable) {
            const available = await IntegrationConfigurationService.getAvailableIntegrations(
                session.user.tenantId
            )
            availableIntegrations = available
                .filter(a => !a.isConfigured && (!category || a.template.category === category))
                .map(a => ({
                    assignmentId: a.assignment.id,
                    templateId: a.template.id,
                    templateName: a.template.name,
                    templateProvider: a.template.provider,
                    templateCategory: a.template.category,
                    source: a.source, // assigned or inherited
                    isConfigured: false,
                    // Include deprecation info
                    isDeprecated: a.template.isDeprecated,
                    deprecatedAt: a.template.deprecatedAt,
                    deprecationReason: a.template.deprecationReason,
                    recommendedAlternative: a.template.recommendedAlternative,
                    endOfLifeDate: a.template.endOfLifeDate,
                }))
        }

        return NextResponse.json({
            integrations: sanitizedEffective,
            available: availableIntegrations,
        })
    } catch (error) {
        console.error("Failed to fetch integrations:", error)
        return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
}

export async function POST(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        if (!["admin", "super_admin"].includes(session.user.role)) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        const body = await req.json()
        const { assignmentId, name, config, isPrimary, priority } = body

        if (!assignmentId || !config) {
            return NextResponse.json({ error: "Missing required fields: assignmentId and config" }, { status: 400 })
        }

        // Validate that the assignment exists and belongs to this tenant
        const assignment = await prisma.integrationAssignment.findUnique({
            where: { id: assignmentId },
            include: {
                template: true,
            },
        })

        if (!assignment) {
            return NextResponse.json({ error: "Integration assignment not found" }, { status: 404 })
        }

        if (assignment.tenantId !== session.user.tenantId) {
            return NextResponse.json({ error: "Integration not assigned to your tenant" }, { status: 403 })
        }

        // Validate config against template schema
        const template = assignment.template
        const configSchema = template.configSchema as any

        if (Array.isArray(configSchema)) {
            for (const field of configSchema) {
                if (field.required && !config[field.key]) {
                    return NextResponse.json(
                        { error: `Missing required field: ${field.label || field.key}` },
                        { status: 400 }
                    )
                }
            }
        }

        // Encrypt the configuration
        const encryptedConfig = encryptConfig(config)

        // If setting as primary, unset other primary integrations in the same category
        if (isPrimary) {
            await prisma.integration.updateMany({
                where: {
                    tenantId: session.user.tenantId,
                    category: template.category,
                    isPrimary: true,
                },
                data: {
                    isPrimary: false,
                },
            })
        }

        const integration = await prisma.integration.create({
            data: {
                tenantId: session.user.tenantId,
                assignmentId,
                name: name || template.name,
                provider: template.provider,
                category: template.category,
                config: encryptedConfig,
                isPrimary: isPrimary || false,
                priority: priority || 0,
                status: "inactive", // Start as inactive until tested
                isOverride: false,
            },
        })

        return NextResponse.json({ integration: { ...integration, config: {} } }, { status: 201 })
    } catch (error: any) {
        console.error("Failed to create integration:", error)

        if (error.code === "P2002") {
            return NextResponse.json({ error: "Integration with this name already exists" }, { status: 409 })
        }

        return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
}
