import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { ReferringProviderService } from "@healthai/services"

export async function GET(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { searchParams } = new URL(req.url)
        const query = searchParams.get('q') || ''

        // If query exists and is >= 3 chars, search
        if (query && query.length >= 3) {
            const providers = await ReferringProviderService.searchProviders(
                session.user.tenantId,
                query
            )
            return NextResponse.json(providers)
        }

        // Otherwise, list all providers
        const providers = await ReferringProviderService.listProviders(
            session.user.tenantId
        )

        return NextResponse.json(providers)
    } catch (error: any) {
        console.error('Error fetching providers:', error)
        return NextResponse.json(
            { error: 'Internal Server Error', details: error.message },
            { status: 500 }
        )
    }
}

export async function POST(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const body = await req.json()

        const provider = await ReferringProviderService.createProvider(
            session.user.tenantId,
            {
                type: body.type || 'doctor',
                name: body.name,
                phone: body.phone,
                email: body.email,
                hospitalName: body.hospitalName,
                address: body.address,
                city: body.city,
                state: body.state,
                commissionType: body.commissionType || 'percentage',
                commissionValue: body.commissionValue || 0,
                bankName: body.bankName,
                accountNumber: body.accountNumber,
                ifscCode: body.ifscCode,
                panNumber: body.panNumber
            }
        )

        return NextResponse.json(provider)
    } catch (error: any) {
        console.error('Error creating provider:', error)
        return NextResponse.json(
            { error: 'Internal Server Error', details: error.message },
            { status: 500 }
        )
    }
}
