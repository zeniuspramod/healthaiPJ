import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"
import { withLicense } from "@/lib/middleware/license-validation"

export const GET = withLicense('inpatient', async (req: Request) => {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const tenantId = session.user.tenantId
        const prisma = await getDbClient(tenantId)

        const wards = await prisma.ward.findMany({
            where: {
                tenantId: tenantId,
            },
            include: {
                beds: {
                    orderBy: {
                        bedNumber: "asc",
                    },
                },
            },
            orderBy: {
                name: "asc",
            },
        })

        // Transform wards to include occupiedBeds count
        const wardsWithOccupancy = wards.map(ward => ({
            ...ward,
            occupiedBeds: ward.beds.filter(bed => bed.status === "occupied").length,
        }))

        return NextResponse.json(wardsWithOccupancy)
    } catch (error) {
        console.error("[WARDS_GET]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
})

export const POST = withLicense('inpatient', async (req: Request) => {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const tenantId = session.user.tenantId
        const prisma = await getDbClient(tenantId)

        const body = await req.json()
        const { name, type, floor, capacity, nurseInCharge, phone, defaultDailyRate, amenities } = body

        if (!name || !type || !capacity) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        // Check for duplicate ward name
        const existingWard = await prisma.ward.findFirst({
            where: {
                tenantId: tenantId,
                name: name,
            },
        })

        if (existingWard) {
            return new NextResponse("Ward name already exists", { status: 409 })
        }

        const ward = await prisma.ward.create({
            data: {
                tenantId: tenantId,
                name,
                type,
                floor: parseInt(floor),
                capacity: parseInt(capacity),
                nurseInCharge,
                phone,
            },
        })

        // Auto-create beds based on capacity
        const bedPromises = []
        const dailyRate = defaultDailyRate ? parseFloat(defaultDailyRate) : 100

        for (let i = 1; i <= parseInt(capacity); i++) {
            bedPromises.push(
                prisma.bed.create({
                    data: {
                        tenantId: tenantId,
                        wardId: ward.id,
                        bedNumber: `${ward.name.substring(0, 3).toUpperCase()}-${i.toString().padStart(2, "0")}`,
                        status: "available",
                        dailyRate: dailyRate,
                    },
                })
            )
        }
        const beds = await Promise.all(bedPromises)

        // Return ward with beds and occupiedBeds count for UI consistency
        const wardWithBeds = {
            ...ward,
            beds,
            occupiedBeds: 0, // New ward has no occupied beds
        }

        return NextResponse.json(wardWithBeds)
    } catch (error) {
        console.error("[WARDS_POST]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
})


