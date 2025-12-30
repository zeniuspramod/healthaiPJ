import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { auth } from '@/auth';

export async function GET(req: Request) {
    const session = await auth();
    if (!session?.user?.tenantId) {
        return new NextResponse('Unauthorized', { status: 401 });
    }

    try {
        const { searchParams } = new URL(req.url);
        const includeAvailable = searchParams.get('includeAvailable') === 'true';

        // Fetch configured integrations
        const integrations = await prisma.integration.findMany({
            where: {
                tenantId: session.user.tenantId,
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        // If includeAvailable is requested, fetch available integrations
        if (includeAvailable) {
            const { IntegrationConfigurationService } = await import('@healthai/services');
            const availableIntegrations = await IntegrationConfigurationService.getAvailableIntegrations(
                session.user.tenantId
            );

            // Transform to match frontend expectations
            const available = availableIntegrations
                .filter(ai => !ai.isConfigured) // Only show unconfigured ones
                .map(ai => ({
                    assignmentId: ai.assignment.id,
                    templateId: ai.template.id,
                    templateName: ai.template.name,
                    templateProvider: ai.template.provider,
                    templateCategory: ai.template.category,
                    templateDescription: ai.template.description,
                    configFields: ai.template.configSchema,
                    source: ai.source,
                    isDeprecated: ai.template.isDeprecated,
                    deprecationReason: ai.template.deprecationReason,
                    recommendedAlternative: ai.template.recommendedAlternative,
                }));

            return NextResponse.json({
                integrations,
                available,
            });
        }

        // Default response (backward compatible)
        return NextResponse.json(integrations);
    } catch (error) {
        console.error('[INTEGRATIONS_GET]', error);
        return new NextResponse('Internal Error', { status: 500 });
    }
}

export async function POST(req: Request) {
    const session = await auth();
    if (!session?.user?.tenantId) {
        return new NextResponse('Unauthorized', { status: 401 });
    }

    try {
        const body = await req.json();
        const { assignmentId, name, config, isPrimary, priority } = body;

        if (!assignmentId) {
            return new NextResponse('Assignment ID is required', { status: 400 });
        }

        // Use the IntegrationConfigurationService to configure the integration
        const { IntegrationConfigurationService } = await import('@healthai/services');

        const integration = await IntegrationConfigurationService.configureIntegration(
            session.user.tenantId,
            assignmentId,
            config
        );

        // Update additional fields if provided
        if (name || isPrimary !== undefined || priority !== undefined) {
            const updated = await prisma.integration.update({
                where: { id: integration.id },
                data: {
                    ...(name && { name }),
                    ...(isPrimary !== undefined && { isPrimary }),
                    ...(priority !== undefined && { priority: parseInt(priority) || 0 }),
                },
            });
            return NextResponse.json(updated);
        }

        return NextResponse.json(integration);
    } catch (error: any) {
        console.error('[INTEGRATIONS_POST]', error);
        return new NextResponse(error.message || 'Internal Error', { status: 500 });
    }
}
