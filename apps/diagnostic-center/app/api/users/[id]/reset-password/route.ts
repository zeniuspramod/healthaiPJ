
import { NextRequest, NextResponse } from 'next/server'
import { UserService } from '@healthai/services'
import { getCurrentUser } from '../../../../../lib/auth'

export async function POST(
    req: NextRequest,
    context: { params: Promise<{ id: string }> } // Correct type for Next.js 15
) {
    const { id } = await context.params

    // 1. Authenticate Request
    const user = await getCurrentUser()
    if (!user) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        // 2. Authorize (Must be in same tenant)
        if (!user.tenantId) {
            return new NextResponse("Tenant context required", { status: 400 })
        }

        // 3. Initiate Reset
        // Important: UserService inside performs tenant verification (user must belong to tenantId)
        await UserService.initiatePasswordReset(user.tenantId, id)

        return NextResponse.json({ success: true, message: "Password reset initiated" })
    } catch (error: any) {
        console.error(`Error initiating password reset for user ${id}:`, error)

        // Handle specific errors
        if (error.message === 'User not found or unauthorized') {
            return new NextResponse("User not found", { status: 404 })
        }
        if (error.message === 'User is inactive') {
            return new NextResponse("Cannot reset password for inactive user", { status: 400 })
        }

        return new NextResponse(error.message || "Internal Server Error", { status: 500 })
    }
}
