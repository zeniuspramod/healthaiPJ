import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from "@/lib/auth"
import { UserService, withRateLimit, RateLimitPresets } from '@healthai/services'
import { CreateUserSchema } from '@/lib/validation/schemas'
import { ZodError } from 'zod'

// List Users Handler
async function listUsersHandler(req: NextRequest) {
    const user = await getCurrentUser()
    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    try {
        const { searchParams } = new URL(req.url)
        const role = searchParams.get('role') || undefined
        const search = searchParams.get('search') || undefined

        const users = await UserService.listUsers(user.tenantId, { role, search })

        return NextResponse.json(users)
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        return NextResponse.json({ error: 'Error fetching users', details: errorMessage }, { status: 500 })
    }
}

// Create User Handler
async function createUserHandler(req: NextRequest) {
    const user = await getCurrentUser()
    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    try {
        const body = await req.json()

        // Validate input
        const validated = CreateUserSchema.parse(body)

        // Extract password if provided (though schema might not have it, strictly speaking create user usually sets temp password or it's handled separately)
        // Assuming body includes password for now based on previous code
        const { ...details } = validated as any // casting as schema might differ from exact implementation details needed 

        const createdUser = await UserService.createUser({
            tenantId: user.tenantId,
            ...details
        })

        return NextResponse.json(createdUser)
    } catch (error) {
        if (error instanceof ZodError) {
            return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
        }
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        return NextResponse.json({ error: 'Error creating user', details: errorMessage }, { status: 500 })
    }
}

export const GET = withRateLimit(listUsersHandler, RateLimitPresets.general)
export const POST = withRateLimit(createUserHandler, RateLimitPresets.userManagement)
