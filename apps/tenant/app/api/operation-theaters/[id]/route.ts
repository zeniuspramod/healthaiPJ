import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/db"
import { updateOperationTheaterSchema } from "@/lib/validations/operation-theater"
import { auth } from "@/auth"
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }
        const theater = await prisma.operationTheater.findFirst({
            where: {
                id,
                tenantId: session.user.tenantId,
            },
            include: {
                surgeries: {
                    where: {
                        status: {
                            in: ["scheduled", "in-progress"],
                        },
                    },
                    include: {
                        patient: true,
                        surgeon: true,
                    },
                    orderBy: {
                        scheduledDate: "asc",
                    },
                },
            },
        })
        if (!theater) {
            return NextResponse.json({ error: "Operation theater not found" }, { status: 404 })
        }
        return NextResponse.json(theater)
    } catch (error) {
        console.error("Error fetching operation theater:", error)
        return NextResponse.json({ error: "Failed to fetch operation theater" }, { status: 500 })
    }
}
export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }
        const body = await request.json()
        const validatedData = updateOperationTheaterSchema.parse(body)
        const existing = await prisma.operationTheater.findFirst({
            where: {
                id,
                tenantId: session.user.tenantId,
            },
        })
        if (!existing) {
            return NextResponse.json({ error: "Operation theater not found" }, { status: 404 })
        }
        const theater = await prisma.operationTheater.update({
            where: { id },
            data: validatedData,
        })
        return NextResponse.json(theater)
    } catch (error) {
        console.error("Error updating operation theater:", error)
        return NextResponse.json({ error: "Failed to update operation theater" }, { status: 500 })
    }
}
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }
        const existing = await prisma.operationTheater.findFirst({
            where: {
                id,
                tenantId: session.user.tenantId,
            },
        })
        if (!existing) {
            return NextResponse.json({ error: "Operation theater not found" }, { status: 404 })
        }
        await prisma.operationTheater.delete({
            where: { id },
        })
        return NextResponse.json({ message: "Operation theater deleted successfully" })
    } catch (error) {
        console.error("Error deleting operation theater:", error)
        return NextResponse.json({ error: "Failed to delete operation theater" }, { status: 500 })
    }
}