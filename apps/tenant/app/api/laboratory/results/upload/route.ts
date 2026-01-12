import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"
import { 
    validateFileUpload, 
    logError, 
    logInfo, 
    createErrorResponse, 
    createSuccessResponse,
    createLogContext 
} from "@/lib/utils/api-utils"

// POST /api/laboratory/results/upload - Upload lab report attachment
export async function POST(request: NextRequest) {
    const logContext = createLogContext(request, null, 'UPLOAD_LAB_REPORT', 'lab_report_attachment')
    
    try {
        const session = await auth()
        if (!session?.user) {
            return createErrorResponse("Unauthorized", 401)
        }

        // Update log context with session info
        Object.assign(logContext, {
            tenantId: session.user.tenantId,
            userId: session.user.id,
        })

        const body = await request.json()
        const { labResultId, fileName, fileType, fileSize, fileData } = body

        // Validation using platform configuration
        const fileValidation = await validateFileUpload(fileName, fileType, fileSize, session.user.tenantId)
        
        if (!labResultId || typeof labResultId !== 'string') {
            fileValidation.errors.push("Lab result ID is required")
        }

        if (!fileData || typeof fileData !== 'string') {
            fileValidation.errors.push("File data is required")
        } else {
            // Validate base64 format
            const base64Pattern = /^data:[a-z]+\/[a-z0-9+.-]+;base64,/i
            if (!base64Pattern.test(fileData)) {
                fileValidation.errors.push("Invalid file data format. Expected base64 encoded data")
            }
        }

        if (!fileValidation.valid) {
            return createErrorResponse({
                code: 'VALIDATION_ERROR',
                message: 'Validation failed',
                details: fileValidation.errors,
                statusCode: 400,
            })
        }

        const prisma = await getDbClient()

        const labResult = await prisma.labResult.findFirst({
            where: {
                id: labResultId,
                tenantId: session.user.tenantId
            }
        })

        if (!labResult) {
            return createErrorResponse("Lab result not found", 404)
        }

        // Create attachment
        const attachment = await prisma.labReportAttachment.create({
            data: {
                labResultId,
                fileName,
                fileType: fileType.toLowerCase(),
                fileSize,
                fileData,
                uploadedBy: session.user.name || session.user.email,
            }
        })

        // Log successful upload
        await logInfo('LAB_REPORT_UPLOADED', `Lab report uploaded for result ${labResultId}`, {
            ...logContext,
            entityId: attachment.id,
            fileName,
            fileSize,
            labResultId,
        })

        return createSuccessResponse({
            attachment: {
                id: attachment.id,
                fileName: attachment.fileName,
                fileType: attachment.fileType,
                fileSize: attachment.fileSize,
                uploadedAt: attachment.uploadedAt,
            }
        }, 201)

    } catch (error) {
        await logError('LAB_REPORT_UPLOAD_ERROR', error, {
            ...logContext,
            labResultId: body?.labResultId,
            fileName: body?.fileName,
        })
        
        return createErrorResponse("Failed to upload attachment", 500)
    }
}

// GET /api/laboratory/results/upload - Get attachments for a lab result
export async function GET(request: NextRequest) {
    const logContext = createLogContext(request, null, 'GET_LAB_ATTACHMENTS', 'lab_report_attachment')
    
    try {
        const session = await auth()
        if (!session?.user) {
            return createErrorResponse("Unauthorized", 401)
        }

        // Update log context with session info
        Object.assign(logContext, {
            tenantId: session.user.tenantId,
            userId: session.user.id,
        })

        const { searchParams } = new URL(request.url)
        const labResultId = searchParams.get("labResultId")

        if (!labResultId) {
            return createErrorResponse("Lab result ID is required", 400)
        }

        const prisma = await getDbClient()

        // Verify lab result exists and belongs to tenant
        const labResult = await prisma.labResult.findFirst({
            where: {
                id: labResultId,
                tenantId: session.user.tenantId
            }
        })

        if (!labResult) {
            return createErrorResponse("Lab result not found", 404)
        }

        // Get attachments
        const attachments = await prisma.labReportAttachment.findMany({
            where: {
                labResultId
            },
            orderBy: {
                uploadedAt: 'desc'
            },
            select: {
                id: true,
                fileName: true,
                fileType: true,
                fileSize: true,
                fileData: true,
                uploadedBy: true,
                uploadedAt: true,
            }
        })

        return createSuccessResponse({ attachments })

    } catch (error) {
        await logError('LAB_ATTACHMENTS_FETCH_ERROR', error, {
            ...logContext,
            labResultId: new URL(request.url).searchParams.get("labResultId"),
        })
        
        return createErrorResponse("Failed to fetch attachments", 500)
    }
}

// DELETE /api/laboratory/results/upload - Delete an attachment
export async function DELETE(request: NextRequest) {
    const logContext = createLogContext(request, null, 'DELETE_LAB_ATTACHMENT', 'lab_report_attachment')
    
    try {
        const session = await auth()
        if (!session?.user) {
            return createErrorResponse("Unauthorized", 401)
        }

        // Update log context with session info
        Object.assign(logContext, {
            tenantId: session.user.tenantId,
            userId: session.user.id,
        })

        const { searchParams } = new URL(request.url)
        const attachmentId = searchParams.get("id")

        if (!attachmentId) {
            return createErrorResponse("Attachment ID is required", 400)
        }

        const prisma = await getDbClient()

        // Verify attachment exists and belongs to tenant
        const attachment = await prisma.labReportAttachment.findFirst({
            where: {
                id: attachmentId
            },
            include: {
                labResult: true
            }
        })

        if (!attachment) {
            return createErrorResponse("Attachment not found", 404)
        }

        if (attachment.labResult.tenantId !== session.user.tenantId) {
            return createErrorResponse("Forbidden", 403)
        }

        // Delete attachment
        await prisma.labReportAttachment.delete({
            where: {
                id: attachmentId
            }
        })

        // Log successful deletion
        await logInfo('LAB_ATTACHMENT_DELETED', `Lab attachment deleted: ${attachment.fileName}`, {
            ...logContext,
            entityId: attachmentId,
            fileName: attachment.fileName,
            labResultId: attachment.labResultId,
        })

        return createSuccessResponse({ message: "Attachment deleted successfully" })

    } catch (error) {
        await logError('LAB_ATTACHMENT_DELETE_ERROR', error, {
            ...logContext,
            attachmentId: new URL(request.url).searchParams.get("id"),
        })
        
        return createErrorResponse("Failed to delete attachment", 500)
    }
}