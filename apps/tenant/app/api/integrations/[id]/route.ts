import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { auth } from '@/auth';

export async function PUT(req: Request, props: { params: Promise<{ id: string }> }) {
    const params = await props.params;
    const session = await auth();
    if (!session?.user?.tenantId) {
        return new NextResponse('Unauthorized', { status: 401 });
    }

    try {
        const body = await req.json();
        const { name, config, priority, isEnabled } = body;

        const integration = await prisma.integration.update({
            where: {
                id: params.id,
                tenantId: session.user.tenantId,
            },
            data: {
                name,
                config,
                priority: parseInt(priority),
                status: isEnabled ? 'active' : 'inactive',
            },
        });

        return NextResponse.json(integration);
    } catch (error) {
        console.error('[INTEGRATION_UPDATE]', error);
        return new NextResponse('Internal Error', { status: 500 });
    }
}

export async function DELETE(req: Request, props: { params: Promise<{ id: string }> }) {
    const params = await props.params;
    const session = await auth();
    if (!session?.user?.tenantId) {
        return new NextResponse('Unauthorized', { status: 401 });
    }

    try {
        await prisma.integration.delete({
            where: {
                id: params.id,
                tenantId: session.user.tenantId,
            },
        });

        return new NextResponse(null, { status: 204 });
    } catch (error) {
        console.error('[INTEGRATION_DELETE]', error);
        return new NextResponse('Internal Error', { status: 500 });
    }
}
