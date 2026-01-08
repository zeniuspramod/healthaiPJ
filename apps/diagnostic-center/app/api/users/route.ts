import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from "@/lib/auth"
import { UserService } from '@healthai/services'

export async function GET(req: NextRequest) {
    const user = await getCurrentUser()
    if (!user) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { searchParams } = new URL(req.url)
        const role = searchParams.get('role') || undefined
        const search = searchParams.get('search') || undefined

        const users = await UserService.listUsers(user.tenantId, { role, search })

        return NextResponse.json(users)
    } catch (error: any) {
        console.error('Error fetching users:', error)
        return new NextResponse(error.message, { status: 500 })
    }
}

export async function POST(req: NextRequest) {
    const user = await getCurrentUser()
    if (!user) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const body = await req.json()
        const { password, ...details } = body

        const createdUser = await UserService.createUser({
            tenantId: user.tenantId,
            ...details
        })

        return NextResponse.json(createdUser)
    } catch (error: any) {
        console.error('Error creating user:', error)
        return new NextResponse(error.message, { status: 500 })
    }
}
