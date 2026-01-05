import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from "@/lib/auth"
import { UserService } from '@healthai/services'

/**
 * PATCH /api/users/[id]
 * Update user details, password, or status
 */
export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const user = await getCurrentUser()
    if (!user) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params
        const body = await req.json()

        // Enforce update restricted to tenant
        const updatedUser = await UserService.updateUser(user.tenantId, id, body)

        return NextResponse.json(updatedUser)
    } catch (error: any) {
        console.error('Error updating user:', error)
        return new NextResponse(error.message, { status: 500 })
    }
}

/**
 * DELETE /api/users/[id]
 * Deactivate user (Soft Delete)
 */
export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const user = await getCurrentUser()
    if (!user) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params

        // Enforce deletion restricted to tenant
        const deletedUser = await UserService.deleteUser(user.tenantId, id)

        return NextResponse.json(deletedUser)
    } catch (error: any) {
        console.error('Error deleting user:', error)
        return new NextResponse(error.message, { status: 500 })
    }
}
