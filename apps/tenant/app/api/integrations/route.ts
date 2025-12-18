import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { auth } from '@/auth';

export async function GET(req: Request) {
    const session = await auth();
    if (!session?.user?.tenantId) {
        return new NextResponse('Unauthorized', { status: 401 });
    }

    try {
        const integrations = await prisma.integration.findMany({
            where: {
                tenantId: session.user.tenantId,
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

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
        const { name, type, provider, config, priority, isEnabled } = body;

        // VERIFICATION: Check if this tenant has an assignment for this provider
        const assignment = await prisma.integrationAssignment.findFirst({
            where: {
                tenantId: session.user.tenantId,
                template: {
                    provider: provider
                }
            }
        });

        if (!assignment) {
            console.error(`[INTEGRATIONS_POST] Blocked: Tenant ${session.user.tenantId} attempted to add unassigned provider ${provider}`);
            return new NextResponse('This integration is not available in your subscription plan.', { status: 403 });
        }

        const integration = await prisma.integration.create({
            data: {
                tenantId: session.user.tenantId,
                name,
                type,
                provider,
                config,
                priority: parseInt(priority) || 0,
                isEnabled,
            },
        });

        return NextResponse.json(integration);
    } catch (error) {
        console.error('[INTEGRATIONS_POST]', error);
        return new NextResponse('Internal Error', { status: 500 });
    }
}
