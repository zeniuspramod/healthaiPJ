import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"
import { 
    logError, 
    logInfo, 
    createErrorResponse, 
    createSuccessResponse,
    createLogContext 
} from "@/lib/utils/api-utils"

export async function GET(req: Request) {
    const logContext = createLogContext(req, null, 'GET_DOCTORS_WITH_RECORDS', 'user')
    
    try {
        const session = await auth()
        if (!session) {
            return createErrorResponse("Unauthorized", 401)
        }

        // Update log context with session info
        Object.assign(logContext, {
            tenantId: session.user.tenantId,
            userId: session.user.id,
        })

        const prisma = await getDbClient()

        // Get unique doctors who have created medical records
        const doctors = await prisma.user.findMany({
            where: {
                tenantId: session.user.tenantId,
                medicalRecords: {
                    some: {}
                }
            },
            select: {
                id: true,
                firstName: true,
                lastName: true,
            },
            orderBy: {
                firstName: "asc"
            }
        })

        await logInfo('DOCTORS_WITH_RECORDS_FETCHED', `Fetched ${doctors.length} doctors with medical records`, {
            ...logContext,
            doctorCount: doctors.length,
        })

        return createSuccessResponse(doctors)
    } catch (error) {
        await logError('DOCTORS_FETCH_ERROR', error, logContext)
        return createErrorResponse("Internal Error", 500)
    }
}
