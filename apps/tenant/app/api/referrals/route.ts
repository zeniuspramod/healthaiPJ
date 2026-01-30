import { NextRequest, NextResponse } from "next/server"
import { getDbClient } from "@/lib/db-client"
import { createReferralSchema } from "@/lib/validations/referral"
import { auth } from "@/auth"
import { withLicense } from "@/lib/middleware/license-validation"

export const GET = withLicense('referrals', async (request: Request) => {
    try {
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const status = searchParams.get("status")
        const patientId = searchParams.get("patientId")
        const priority = searchParams.get("priority")

        const where: any = {
            tenantId: session.user.tenantId,
        }

        if (status) {
            where.status = status
        }

        if (patientId) {
            where.patientId = patientId
        }

        if (priority) {
            where.priority = priority
        }

        const db = await getDbClient();

        const referrals = await db.referral.findMany({
            where,
            include: {
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        mrn: true,
                        dateOfBirth: true,
                    },
                },
            },
            orderBy: {
                createdAt: "desc",
            },
        })

        return NextResponse.json(referrals)
    } catch (error) {
        console.error("Error fetching referrals:", error)
        return NextResponse.json({ error: "Failed to fetch referrals" }, { status: 500 })
    }
})

export const POST = withLicense('referrals', async (request: Request) => {
    try {
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()
        const validatedData = createReferralSchema.parse(body)

        const db = await getDbClient();

        const referral = await db.referral.create({
            data: {
                tenantId: session.user.tenantId,
                patientId: validatedData.patientId,
                referringDoctorId: session.user.id,
                specialtyRequired: "General", // Default as not in validation
                reason: validatedData.reason,
                urgency: validatedData.priority,
                status: "pending",
                referralDate: new Date(),
                notes: validatedData.clinicalNotes,
                appointmentDate: validatedData.appointmentDate
                    ? new Date(validatedData.appointmentDate)
                    : null,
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

        return NextResponse.json(referral, { status: 201 })
    } catch (error) {
        console.error("Error creating referral:", error)
        if (error instanceof Error && error.name === "ZodError") {
            return NextResponse.json({ error: "Invalid request data", details: error }, { status: 400 })
        }
        return NextResponse.json({ error: "Failed to create referral" }, { status: 500 })
    }
})
