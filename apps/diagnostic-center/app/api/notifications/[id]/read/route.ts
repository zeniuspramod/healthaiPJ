import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'


// In-memory notification storage
const notifications = new Map<string, any[]>()

export async function PUT(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const user = await getCurrentUser()
        if (!user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const userNotifications = notifications.get(user.id) || []
        const updated = userNotifications.map(n =>
            n.id === params.id ? { ...n, read: true } : n
        )
        notifications.set(user.id, updated)

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error("Error marking notification as read:", error)
        return NextResponse.json(
            { error: "Failed to update notification" },
            { status: 500 }
        )
    }
}
