import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { ReferringProviderService } from "@healthai/services"

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params

        const { provider, stats } = await ReferringProviderService.getProviderStats(
            session.user.tenantId,
            id
        )

        return NextResponse.json({ provider, stats })
    } catch (error: any) {
        console.error('Error fetching provider:', error)
        return NextResponse.json(
            { error: 'Internal Server Error', details: error.message },
            { status: 500 }
        )
    }
}

export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params
        const body = await req.json()

        await ReferringProviderService.updateProvider(
            session.user.tenantId,
            id,
            body
        )

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error('Error updating provider:', error)
        return NextResponse.json(
            { error: 'Internal Server Error', details: error.message },
            { status: 500 }
        )
    }
}

export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params

        await ReferringProviderService.deactivateProvider(
            session.user.tenantId,
            id
        )

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error('Error deactivating provider:', error)
        return NextResponse.json(
            { error: 'Internal Server Error', details: error.message },
            { status: 500 }
        )
    }
}
