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
        const patientId = searchParams.get("patientId")
        const status = searchParams.get("status")

        const where: any = {}
        if (patientId) where.patientId = patientId
        if (status) where.status = status

        const db = await getDbClient();

        const reminders = await db.reminder.findMany({
            where,
            orderBy: { dueDate: "asc" },
            include: {
                patient: {
                    select: {
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        })

        return NextResponse.json(reminders)
    } catch (error) {
        console.error("[REMINDERS_GET]", error)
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
        const { patientId, title, description, type, priority, channel, recurrence, dueDate } = body

        if (!patientId || !title || !type || !dueDate) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        const db = await getDbClient();

        const reminder = await db.reminder.create({
            data: {
                patientId,
                title,
                description,
                type,
                priority: priority || "medium",
                channel: channel || "in-app",
                recurrence,
                dueDate: new Date(dueDate),
                status: "pending",
            },
        })

        return NextResponse.json(reminder)
    } catch (error) {
        console.error("[REMINDERS_POST]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

export async function PUT(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { searchParams } = new URL(req.url)
        const id = searchParams.get("id")

        if (!id) {
            return new NextResponse("Reminder ID required", { status: 400 })
        }

        const body = await req.json()
        const { title, description, type, priority, channel, recurrence, dueDate } = body

        if (!title || !type || !dueDate) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        const db = await getDbClient();

        const updatedReminder = await db.reminder.update({
            where: { id },
            data: {
                title,
                description,
                type,
                priority,
                channel,
                recurrence,
                dueDate: new Date(dueDate)
            }
        })

        return NextResponse.json(updatedReminder)
    } catch (error) {
        console.error("[REMINDERS_PUT]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { searchParams } = new URL(req.url)
        const id = searchParams.get("id")

        if (!id) {
            return new NextResponse("Reminder ID required", { status: 400 })
        }

        const db = await getDbClient();

        await db.reminder.delete({
            where: { id }
        })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error("[REMINDERS_DELETE]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
