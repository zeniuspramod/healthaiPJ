import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"
import { withLicense } from "@/lib/middleware/license-validation"

export const GET = withLicense('pharmacy', async (req: Request) => {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { searchParams } = new URL(req.url)
        const status = searchParams.get("status")
        const category = searchParams.get("category")
        const search = searchParams.get("search")

        const whereClause: any = {
            tenantId: session.user.tenantId,
        }

        if (status) {
            whereClause.status = status
        }

        if (category) {
            whereClause.category = category
        }

        if (search) {
            whereClause.OR = [
                { name: { contains: search, mode: "insensitive" } },
                { genericName: { contains: search, mode: "insensitive" } },
            ]
        }

        const db = await getDbClient();
        const medications = await db.medication.findMany({
            where: whereClause,
            orderBy: {
                name: "asc",
            },
        })

        return NextResponse.json(medications)
    } catch (error) {
        console.error("[MEDICATIONS_GET]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
})

export const POST = withLicense('pharmacy', async (req: Request) => {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const body = await req.json()
        const {
            name,
            genericName,
            category,
            manufacturer,
            dosageForm,
            strength,
            unitPrice,
            stockQuantity,
            reorderLevel,
            expiryDate,
            batchNumber,
            description,
        } = body

        if (!name || !category || !unitPrice || !stockQuantity) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        // Determine initial status
        let status = "in-stock"
        if (parseInt(stockQuantity) === 0) {
            status = "out-of-stock"
        } else if (parseInt(stockQuantity) <= parseInt(reorderLevel)) {
            status = "low-stock"
        }

        // Check expiry
        if (new Date(expiryDate) < new Date()) {
            status = "expired"
        }

        const db = await getDbClient();
        const medication = await db.medication.create({
            data: {
                tenantId: session.user.tenantId,
                name,
                genericName,
                code: `MED-${Date.now()}-${Math.floor(Math.random() * 1000)}`, // Generate code
                category,
                manufacturer: manufacturer || "Unknown",
                dosageForm,
                strength,
                price: parseFloat(unitPrice),
                stock: parseInt(stockQuantity),
                reorderLevel: parseInt(reorderLevel),
                // expiryDate, batchNumber, status not in schema
            },
        })

        // Log initial stock movement
        await db.stockMovement.create({
            data: {
                tenantId: session.user.tenantId,
                medicationId: medication.id,
                movementType: "purchase",
                quantity: parseInt(stockQuantity),
                previousStock: 0,
                newStock: parseInt(stockQuantity),
                notes: "Initial stock",
            },
        })

        return NextResponse.json(medication)
    } catch (error) {
        console.error("[MEDICATIONS_POST]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
})
