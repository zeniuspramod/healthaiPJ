import { NextRequest, NextResponse } from "next/server"
import { getDbClient } from "@/lib/db-client"
import { updateReferralSchema } from "@/lib/validations/referral"
import { auth } from "@/auth"
import { withLicense } from "@/lib/middleware/license-validation"

export const GET = withLicense('referrals', async (
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) => {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const db = await getDbClient();

        const referral = await db.referral.findFirst({
            where: {
                id: id,
                tenantId: session.user.tenantId,
            },
            include: {
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        mrn: true,
                        dateOfBirth: true,
                        phone: true,
                        email: true,
                    },
                },
            },
        })

        if (!referral) {
            return NextResponse.json({ error: "Referral not found" }, { status: 404 })
        }

        return NextResponse.json(referral)
    } catch (error) {
        console.error("Error fetching referral:", error)
        return NextResponse.json({ error: "Failed to fetch referral" }, { status: 500 })
    }
})

export const PUT = withLicense('referrals', async (
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) => {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()
        const validatedData = updateReferralSchema.parse(body)

        const db = await getDbClient();

        // Check if referral exists and belongs to tenant
        const existing = await db.referral.findFirst({
            where: {
                id: id,
                tenantId: session.user.tenantId,
            },
        })

        if (!existing) {
            return NextResponse.json({ error: "Referral not found" }, { status: 404 })
        }

        const referral = await db.referral.update({
            where: { id: id },
            data: {
                ...validatedData,
                appointmentDate: validatedData.appointmentDate
                    ? new Date(validatedData.appointmentDate)
                    : validatedData.appointmentDate === null
                        ? null
                        : undefined,
            },
            include: {
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        mrn: true,
                    },
                },
            },
        })

        return NextResponse.json(referral)
    } catch (error) {
        console.error("Error updating referral:", error)
        if (error instanceof Error && error.name === "ZodError") {
            return NextResponse.json({ error: "Invalid request data", details: error }, { status: 400 })
        }
        return NextResponse.json({ error: "Failed to update referral" }, { status: 500 })
    }
})

export const DELETE = withLicense('referrals', async (
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) => {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const db = await getDbClient();

        // Check if referral exists and belongs to tenant
        const existing = await db.referral.findFirst({
            where: {
                id: id,
                tenantId: session.user.tenantId,
            },
        })

        if (!existing) {
            return NextResponse.json({ error: "Referral not found" }, { status: 404 })
        }

        await db.referral.delete({
            where: { id: id },
        })

        return NextResponse.json({ message: "Referral deleted successfully" })
    } catch (error) {
        console.error("Error deleting referral:", error)
        return NextResponse.json({ error: "Failed to delete referral" }, { status: 500 })
    }
})
