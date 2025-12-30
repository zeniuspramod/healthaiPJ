import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/auth"

// In-memory notification storage (in production, use database)
const notifications = new Map<string, any[]>()

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const userNotifications = notifications.get(session.user.id) || []

        return NextResponse.json(userNotifications)
    } catch (error) {
        console.error("Error fetching notifications:", error)
        return NextResponse.json(
            { error: "Failed to fetch notifications" },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()
        const notification = {
            id: `notif-${Date.now()}`,
            ...body,
            timestamp: new Date(),
            read: false,
        }

        const userNotifications = notifications.get(session.user.id) || []
        userNotifications.unshift(notification)
        notifications.set(session.user.id, userNotifications)

        return NextResponse.json(notification, { status: 201 })
    } catch (error) {
        console.error("Error creating notification:", error)
        return NextResponse.json(
            { error: "Failed to create notification" },
            { status: 500 }
        )
    }
}
