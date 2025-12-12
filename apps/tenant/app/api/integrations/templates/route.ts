import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { integrationTemplates } from "@/lib/integrations/templates"

export async function GET(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        if (!["admin", "super_admin"].includes(session.user.role)) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        const { searchParams } = new URL(req.url)
        const category = searchParams.get("category")

        const filtered = category
            ? integrationTemplates.filter(t => t.category === category)
            : integrationTemplates

        return NextResponse.json({ templates: filtered })
    } catch (error) {
        console.error("Failed to fetch templates:", error)
        return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
}
