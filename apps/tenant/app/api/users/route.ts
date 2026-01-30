import { NextRequest, NextResponse } from 'next/server'
import { getDbClient } from "@/lib/db-client"
import { auth } from '@/auth'
import { UserCreationService } from '@healthai/services'
import { successResponse, errorResponse, handleApiError } from '@/lib/api-utils'

export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const role = searchParams.get('role')
        const limit = parseInt(searchParams.get('limit') || '50')

        const where: any = {
            tenantId: session.user.tenantId,
            isActive: true,
        }

        if (role) {
            where.role = role
        }

        const prisma = await getDbClient()

        const users = await prisma.user.findMany({
            where,
            take: limit,
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                role: true,
                phone: true,
                avatar: true,
            },
            orderBy: {
                firstName: 'asc',
            },
        })

        return NextResponse.json({ success: true, data: users })
    } catch (error) {
        console.error('Error fetching users:', error)
        return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 })
    }
}

/**
 * POST /api/users
 * Create a new user using the unified user creation service
 */
export async function POST(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user?.tenantId) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        // Only admins can create users
        if (session.user.role !== 'admin') {
            return errorResponse('Forbidden: Only admins can create users', 403, 'FORBIDDEN')
        }

        const body = await request.json()
        
        // Validate required fields
        const requiredFields = ['email', 'password', 'firstName', 'lastName', 'role']
        for (const field of requiredFields) {
            if (!body[field]) {
                return errorResponse(`Missing required field: ${field}`, 400, 'MISSING_FIELD')
            }
        }

        // Validate platform-wide email uniqueness
        try {
            await UserCreationService.validateEmailUniqueness(body.email)
        } catch (error: any) {
            return errorResponse(error.message, 400, 'EMAIL_EXISTS')
        }

        // Create user using unified service
        try {
            const result = await UserCreationService.createUser({
                email: body.email,
                password: body.password,
                firstName: body.firstName,
                lastName: body.lastName,
                role: body.role,
                tenantId: session.user.tenantId,
                portal: 'tenant',
                phone: body.phone || '',
            })
 const prisma = await getDbClient()
            // Fetch the created user profile for response
            const user = await prisma.user.findUnique({
                where: { id: result.userId },
                select: {
                    id: true,
                    email: true,
                    firstName: true,
                    lastName: true,
                    role: true,
                    phone: true,
                    avatar: true,
                    isActive: true,
                }
            })

            return successResponse({
                user,
                identityId: result.identityId,
                message: 'User created successfully with unified authentication'
            })

        } catch (error: any) {
            console.error('[UserCreation] Failed to create user:', error)
            return errorResponse(error.message || 'Failed to create user', 500, 'CREATION_FAILED')
        }

    } catch (error) {
        return handleApiError(error)
    }
}
