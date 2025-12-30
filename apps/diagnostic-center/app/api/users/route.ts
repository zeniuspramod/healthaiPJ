import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { UserService } from '@healthai/services'

export async function GET(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { searchParams } = new URL(req.url)
        const role = searchParams.get('role') || undefined
        const search = searchParams.get('search') || undefined

        const users = await UserService.listUsers(session.user.tenantId, { role, search })

        return NextResponse.json(users)
    } catch (error: any) {
        console.error('Error fetching users:', error)
        return new NextResponse(error.message, { status: 500 })
    }
}

export async function POST(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const body = await req.json()
        const user = await UserService.createUser({
            tenantId: session.user.tenantId,
            ...body
        })

        return NextResponse.json(user)
    } catch (error: any) {
        console.error('Error creating user:', error)
        return new NextResponse(error.message, { status: 500 })
    }
}
