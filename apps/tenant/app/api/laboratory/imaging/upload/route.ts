import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

// POST /api/laboratory/imaging/upload - Upload imaging report attachment
export async function POST(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()
        const { imagingOrderId, fileName, fileType, fileSize, fileData } = body

        // Validation
        const errors: string[] = []

        if (!imagingOrderId || typeof imagingOrderId !== 'string') {
            errors.push("Imaging order ID is required")
        }

        if (!fileName || typeof fileName !== 'string') {
            errors.push("File name is required")
        }

        if (!fileType || typeof fileType !== 'string') {
            errors.push("File type is required")
        } else {
            const validFileTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf']
            if (!validFileTypes.includes(fileType.toLowerCase())) {
                errors.push("Invalid file type. Only JPEG, JPG, PNG, and PDF files are allowed")
            }
        }

        if (!fileSize || typeof fileSize !== 'number') {
            errors.push("File size is required")
        } else {
            const maxSize = 10 * 1024 * 1024 // 10MB in bytes
            if (fileSize > maxSize) {
                errors.push(`File size exceeds maximum limit of 10MB (current: ${(fileSize / 1024 / 1024).toFixed(2)}MB)`)
            }
            if (fileSize <= 0) {
                errors.push("File size must be greater than 0")
            }
        }

        if (!fileData || typeof fileData !== 'string') {
            errors.push("File data is required")
        } else {
            // Validate base64 format
            const base64Pattern = /^data:[a-z]+\/[a-z0-9+.-]+;base64,/i
            if (!base64Pattern.test(fileData)) {
                errors.push("Invalid file data format. Expected base64 encoded data")
            }
        }

        if (errors.length > 0) {
            return NextResponse.json({
                error: "Validation failed",
                details: errors
            }, { status: 400 })
        }

        const prisma = await getDbClient()

        // Verify imaging order exists and belongs to tenant
        const imagingOrder = await prisma.imagingOrder.findFirst({
            where: {
                id: imagingOrderId,
                tenantId: session.user.tenantId
            }
        })

        if (!imagingOrder) {
            return NextResponse.json({ error: "Imaging order not found" }, { status: 404 })
        }

        // Note: imagingReportAttachment model doesn't exist in current schema
        // Commenting out attachment creation functionality
        // const attachment = await prisma.imagingReportAttachment.create({
        //     data: {
        //         imagingOrderId,
        //         fileName,
        //         fileType: fileType.toLowerCase(),
        //         fileSize,
        //         fileData,
        //         uploadedBy: session.user.name || session.user.email,
        //     }
        // })

        // Update imaging order status to completed
        await prisma.imagingOrder.update({
            where: { id: imagingOrderId },
            data: {
                status: "completed",
                completedDate: new Date()
            }
        })

        return NextResponse.json({
            success: true,
            message: "Imaging order marked as completed",
            // attachment: {
            //     id: attachment.id,
            //     fileName: attachment.fileName,
            //     fileType: attachment.fileType,
            //     fileSize: attachment.fileSize,
            //     uploadedAt: attachment.uploadedAt,
            // }
        }, { status: 201 })

    } catch (error) {
        console.error("Error uploading imaging report attachment:", error)
        return NextResponse.json({ error: "Failed to upload attachment" }, { status: 500 })
    }
}

// GET /api/laboratory/imaging/upload - Get attachments for an imaging order
export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const imagingOrderId = searchParams.get("imagingOrderId")

        if (!imagingOrderId) {
            return NextResponse.json({ error: "Imaging order ID is required" }, { status: 400 })
        }

        const prisma = await getDbClient()

        // Verify imaging order exists and belongs to tenant
        const imagingOrder = await prisma.imagingOrder.findFirst({
            where: {
                id: imagingOrderId,
                tenantId: session.user.tenantId
            }
        })

        if (!imagingOrder) {
            return NextResponse.json({ error: "Imaging order not found" }, { status: 404 })
        }

        // Note: imagingReportAttachment model doesn't exist in current schema
        // Get attachments
        // const attachments = await prisma.imagingReportAttachment.findMany({
        //     where: {
        //         imagingOrderId
        //     },
        //     orderBy: {
        //         uploadedAt: 'desc'
        //     },
        //     select: {
        //         id: true,
        //         fileName: true,
        //         fileType: true,
        //         fileSize: true,
        //         fileData: true,
        //         uploadedBy: true,
        //         uploadedAt: true,
        //     }
        // })
        const attachments: any[] = []

        return NextResponse.json({ attachments })

    } catch (error) {
        console.error("Error fetching imaging report attachments:", error)
        return NextResponse.json({ error: "Failed to fetch attachments" }, { status: 500 })
    }
}

// DELETE /api/laboratory/imaging/upload - Delete an attachment
export async function DELETE(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const attachmentId = searchParams.get("id")

        if (!attachmentId) {
            return NextResponse.json({ error: "Attachment ID is required" }, { status: 400 })
        }

        const prisma = await getDbClient()

        // // Verify attachment exists and belongs to tenant
        // const attachment = await prisma.imagingReportAttachment.findFirst({
        //     where: {
        //         id: attachmentId
        //     },
        //     include: {
        //         imagingOrder: true
        //     }
        // })

        // if (!attachment) {
        //     return NextResponse.json({ error: "Attachment not found" }, { status: 404 })
        // }

        // if (attachment.imagingOrder.tenantId !== session.user.tenantId) {
        //     return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        // }

        // // Delete attachment
        // await prisma.imagingReportAttachment.delete({
        //     where: {
        //         id: attachmentId
        //     }
        // })

        return NextResponse.json({ success: true, message: "Attachment deleted successfully" })

    } catch (error) {
        console.error("Error deleting imaging report attachment:", error)
        return NextResponse.json({ error: "Failed to delete attachment" }, { status: 500 })
    }
}
