import { NextRequest, NextResponse } from "next/server"
import { getDbClient } from "@/lib/db-client"
import { auth } from "@/auth"

export async function GET(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { searchParams } = new URL(req.url)
        const threadId = searchParams.get("threadId")
        const patientId = searchParams.get("patientId")
        const userId = session.user.id

        let where: any = {
            OR: [
                { senderId: userId },
                { receiverId: userId }
            ]
        }

        // If patientId is provided, allow viewing patient messages
        // In a real app, check permissions here. For now assuming logged in user can view.
        if (patientId) {
            where = {
                OR: [
                    { senderId: patientId },
                    { receiverId: patientId }
                ]
            }
        }

        if (threadId) {
            where.threadId = threadId
        }

        const db = await getDbClient();

        const messages = await db.message.findMany({
            where,
            orderBy: { sentAt: "desc" },
            include: {
                // We can't easily include sender/receiver relations here because they are polymorphic (User or Patient)
                // For now, we'll fetch the raw data and let the client handle display logic or do separate lookups
            }
        })

        return NextResponse.json(messages)
    } catch (error) {
        console.error("[MESSAGES_GET]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

export async function POST(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const body = await req.json()
        const { receiverId, receiverType, content, subject, threadId, attachments } = body

        if (!receiverId || !content) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        const db = await getDbClient();

        const message = await db.message.create({
            data: {
                tenantId: session.user.tenantId,
                patientId: receiverId, // Assuming message is for a patient
                senderId: session.user.id,
                senderType: "user",
                receiverId,
                receiverType: receiverType || "patient",
                content,
                subject,
                threadId,
                attachments: attachments || [],
                channel: "in-app",
                status: "sent",
            }
        })

        return NextResponse.json(message)
    } catch (error) {
        console.error("[MESSAGES_POST]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
