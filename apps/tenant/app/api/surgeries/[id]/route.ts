import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/db"
import { updateSurgerySchema } from "@/lib/validations/surgery"
import { auth } from "@/auth"
import { withLicense } from "@/lib/middleware/license-validation"

export const GET = withLicense('surgery', async (
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) => {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const surgery = await prisma.surgery.findFirst({
            where: {
                id,
                tenantId: session.user.tenantId,
            },
            include: {
                patient: true,
                surgeon: true,
                operationTheater: true,
                teamMembers: {
                    include: {
                        user: true,
                    },
                },
            },
        })

        if (!surgery) {
            return NextResponse.json({ error: "Surgery not found" }, { status: 404 })
        }

        return NextResponse.json(surgery)
    } catch (error) {
        console.error("Error fetching surgery:", error)
        return NextResponse.json({ error: "Failed to fetch surgery" }, { status: 500 })
    }
})

export const PUT = withLicense('surgery', async (
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) => {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()
        const validatedData = updateSurgerySchema.parse(body)

        const existing = await prisma.surgery.findFirst({
            where: {
                id,
                tenantId: session.user.tenantId,
            },
        })

        if (!existing) {
            return NextResponse.json({ error: "Surgery not found" }, { status: 404 })
        }

        const surgery = await prisma.surgery.update({
            where: { id },
            data: {
                ...validatedData,
                scheduledDate: validatedData.scheduledDate
                    ? new Date(validatedData.scheduledDate)
                    : undefined,
                startTime: validatedData.startTime
                    ? new Date(validatedData.startTime)
                    : validatedData.startTime === null
                        ? null
                        : undefined,
                endTime: validatedData.endTime
                    ? new Date(validatedData.endTime)
                    : validatedData.endTime === null
                        ? null
                        : undefined,
            },
            include: {
                patient: true,
                surgeon: true,
                operationTheater: true,
                teamMembers: {
                    include: {
                        user: true,
                    },
                },
            },
        })

        return NextResponse.json(surgery)
    } catch (error) {
        console.error("Error updating surgery:", error)
        return NextResponse.json({ error: "Failed to update surgery" }, { status: 500 })
    }
})

export const DELETE = withLicense('surgery', async (
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) => {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const existing = await prisma.surgery.findFirst({
            where: {
                id,
                tenantId: session.user.tenantId,
            },
        })

        if (!existing) {
            return NextResponse.json({ error: "Surgery not found" }, { status: 404 })
        }

        await prisma.surgery.delete({
            where: { id },
        })

        return NextResponse.json({ message: "Surgery deleted successfully" })
    } catch (error) {
        console.error("Error deleting surgery:", error)
        return NextResponse.json({ error: "Failed to delete surgery" }, { status: 500 })
    }
})