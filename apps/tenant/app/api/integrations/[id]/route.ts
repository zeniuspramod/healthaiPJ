import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/db"
import { encryptConfig, decryptConfig } from "@/lib/integrations/encryption"

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        if (!["admin", "super_admin"].includes(session.user.role)) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        const integration = await prisma.integration.findUnique({
            where: {
                id: id,
                tenantId: session.user.tenantId,
            },
        })

        if (!integration) {
            return NextResponse.json({ error: "Integration not found" }, { status: 404 })
        }

        // Decrypt config for editing
        const decryptedConfig = decryptConfig(integration.config as string)

        return NextResponse.json({
            integration: {
                ...integration,
                config: decryptedConfig,
            },
        })
    } catch (error) {
        console.error("Failed to fetch integration:", error)
        return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
}

export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        if (!["admin", "super_admin"].includes(session.user.role)) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        const body = await req.json()
        const { name, config, status, isPrimary, priority } = body

        const existing = await prisma.integration.findUnique({
            where: {
                id: id,
                tenantId: session.user.tenantId,
            },
        })

        if (!existing) {
            return NextResponse.json({ error: "Integration not found" }, { status: 404 })
        }

        // If setting as primary, unset other primary integrations in the same category
        if (isPrimary && !existing.isPrimary) {
            await prisma.integration.updateMany({
                where: {
                    tenantId: session.user.tenantId,
                    category: existing.category,
                    isPrimary: true,
                },
                data: {
                    isPrimary: false,
                },
            })
        }

        const updateData: any = {}
        if (name) updateData.name = name
        if (status) updateData.status = status
        if (typeof isPrimary === "boolean") updateData.isPrimary = isPrimary
        if (typeof priority === "number") updateData.priority = priority

        if (config) {
            updateData.config = encryptConfig(config)
        }

        const integration = await prisma.integration.update({
            where: { id: id },
            data: updateData,
        })

        return NextResponse.json({ integration: { ...integration, config: {} } })
    } catch (error) {
        console.error("Failed to update integration:", error)
        return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
}

export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        if (!["admin", "super_admin"].includes(session.user.role)) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        await prisma.integration.delete({
            where: {
                id: id,
                tenantId: session.user.tenantId,
            },
        })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error("Failed to delete integration:", error)
        return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
}
