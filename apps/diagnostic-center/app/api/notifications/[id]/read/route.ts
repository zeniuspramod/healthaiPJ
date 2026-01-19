import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { withRateLimit, RateLimitPresets } from '@healthai/services'


// In-memory notification storage
const notifications = new Map<string, any[]>()

async function putHandler(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await context.params
        const user = await getCurrentUser()
        if (!user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const userNotifications = notifications.get(user.id) || []
        const updated = userNotifications.map(n =>
            n.id === id ? { ...n, read: true } : n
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

// Apply rate limiting: 100 requests per 15 minutes for general operations
export const PUT = withRateLimit(putHandler, RateLimitPresets.general)
