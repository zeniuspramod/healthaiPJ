import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

// GET - Fetch active discounts
export async function GET(req: Request) {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { searchParams } = new URL(req.url)
        const medicationId = searchParams.get("medicationId")
        const activeOnly = searchParams.get("activeOnly") !== "false"

        const currentDate = new Date()
        const prisma = await getDbClient()

        const whereClause: any = {
            tenantId: session.user.tenantId,
        }

        if (activeOnly) {
            whereClause.isActive = true
            whereClause.startDate = { lte: currentDate }
            whereClause.endDate = { gte: currentDate }
        }

        if (medicationId) {
            whereClause.OR = [
                { medicationId: medicationId },
                { medicationId: null }, // Store-wide discounts
            ]
        }

        const discounts = await prisma.medicationDiscount.findMany({
            where: whereClause,
            include: {
                medication: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
            orderBy: {
                createdAt: "desc",
            },
        })

        return NextResponse.json(discounts)
    } catch (error) {
        console.error("[DISCOUNTS_GET]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

// POST - Create new discount
export async function POST(req: Request) {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        // Only admins can create discounts
        if (session.user.role !== "admin") {
            return new NextResponse("Forbidden", { status: 403 })
        }

        const body = await req.json()
        const {
            medicationId,
            discountType,
            discountValue,
            minQuantity,
            maxQuantity,
            startDate,
            endDate,
            description,
        } = body

        if (!discountType || !discountValue || !startDate || !endDate) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        if (discountType !== "percentage" && discountType !== "fixed_amount") {
            return new NextResponse("Invalid discount type", { status: 400 })
        }

        if (discountType === "percentage" && (discountValue < 0 || discountValue > 100)) {
            return new NextResponse("Percentage must be between 0 and 100", { status: 400 })
        }

        const prisma = await getDbClient()

        const discount = await prisma.medicationDiscount.create({
            data: {
                tenantId: session.user.tenantId,
                medicationId: medicationId || null,
                discountType,
                discountValue: parseFloat(discountValue),
                minQuantity: minQuantity ? parseInt(minQuantity) : 1,
                maxQuantity: maxQuantity ? parseInt(maxQuantity) : null,
                startDate: new Date(startDate),
                endDate: new Date(endDate),
                description: description || null,
                isActive: true,
            },
        })

        return NextResponse.json(discount)
    } catch (error) {
        console.error("[DISCOUNTS_POST]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}