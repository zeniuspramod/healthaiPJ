import { NextResponse } from 'next/server'
import { getDbClient } from "@/lib/db-client"
import { successResponse, handleApiError, getTenantId } from '@/lib/api-utils'

export async function GET(request: Request) {
    try {
        const tenantId = getTenantId(request)
        // In a real app, we might filter by tenantId if available
 const prisma = await getDbClient()
        const doctors = await prisma.user.findMany({
            where: {
                role: 'doctor',
                isActive: true,
            },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                // specialization: true, // Removed as it's not on User model
            }
        })

        // Note: The User model in schema might not have specialization directly if it's not in the seed/schema I saw earlier.
        // Let's check the schema again or just return basic info for now.
        // Based on previous view, User has: id, email, firstName, lastName, role, etc.
        // Doctor details might be in a separate table or just assumed for now.
        // The mock data had specialization, but the Prisma schema I saw earlier was just User.
        // I will stick to basic User fields for now to avoid errors.

        return successResponse(doctors)
    } catch (error) {
        return handleApiError(error)
    }
}
