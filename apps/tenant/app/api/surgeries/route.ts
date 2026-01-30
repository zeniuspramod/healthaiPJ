import { NextRequest, NextResponse } from "next/server"
import { getDbClient } from "@/lib/db-client"
import { createSurgerySchema } from "@/lib/validations/surgery"
import { auth } from "@/auth"
import { withLicense } from "@/lib/middleware/license-validation"

export const GET = withLicense('surgery', async (request: Request) => {
    try {
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }
        const { searchParams } = new URL(request.url)
        const status = searchParams.get("status")
        const surgeonId = searchParams.get("surgeonId")
        const date = searchParams.get("date")
        const where: any = {
            tenantId: session.user.tenantId,
        }
        if (status) where.status = status
        if (surgeonId) where.surgeonId = surgeonId
        if (date) {
            const startOfDay = new Date(date)
            startOfDay.setHours(0, 0, 0, 0)
            const endOfDay = new Date(date)
            endOfDay.setHours(23, 59, 59, 999)
            where.scheduledDate = {
                gte: startOfDay,
                lte: endOfDay,
            }
        }

        const db = await getDbClient();

        const surgeries = await db.surgery.findMany({
            where,
            include: {
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        mrn: true,
                    },
                },
                surgeon: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                operationTheater: {
                    select: {
                        id: true,
                        name: true,
                        location: true,
                    },
                },
                teamMembers: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                firstName: true,
                                lastName: true,
                            },
                        },
                    },
                },
            },
            orderBy: {
                scheduledDate: "asc",
            },
        })
        return NextResponse.json(surgeries)
    } catch (error) {
        console.error("Error fetching surgeries:", error)
        return NextResponse.json({ error: "Failed to fetch surgeries" }, { status: 500 })
    }
})

export const POST = withLicense('surgery', async (request: Request) => {
    try {
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }
        const body = await request.json()
        const validatedData = createSurgerySchema.parse(body)
        const { teamMembers, ...surgeryData } = validatedData

        const db = await getDbClient();

        const surgery = await db.surgery.create({
            data: {
                ...surgeryData,
                tenantId: session.user.tenantId,
                scheduledDate: new Date(surgeryData.scheduledDate),
                teamMembers: teamMembers?.length ? {
                    create: teamMembers.map((tm) => ({
                        userId: tm.userId,
                        role: tm.role,
                    })),
                } : undefined,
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
        return NextResponse.json(surgery, { status: 201 })
    } catch (error) {
        console.error("Error creating surgery:", error)
        return NextResponse.json({ error: "Failed to create surgery" }, { status: 500 })
    }
})
