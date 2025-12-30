import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/auth"
import { DiscountService } from "@healthai/services"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)
        const discountService = new DiscountService(db)

        const discounts = await discountService.getAllDiscounts(session.user.tenantId)

        return NextResponse.json(discounts)
    } catch (error) {
        console.error("Error fetching discounts:", error)
        return NextResponse.json(
            { error: "Failed to fetch discounts" },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()
        const { name, type, value, minOrderValue, applicableTests, validFrom, validTo, isActive, maxUsagePerPatient } = body

        if (!name || !type || !value || !validFrom || !validTo) {
            return NextResponse.json(
                { error: "Missing required fields" },
                { status: 400 }
            )
        }

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)
        const discountService = new DiscountService(db)

        const newDiscount = await discountService.createDiscount({
            tenantId: session.user.tenantId,
            name,
            type,
            value,
            minOrderValue,
            applicableTests: applicableTests || ["ALL"],
            validFrom: new Date(validFrom),
            validTo: new Date(validTo),
            isActive: isActive !== undefined ? isActive : true,
            maxUsagePerPatient,
        })

        return NextResponse.json(newDiscount, { status: 201 })
    } catch (error: any) {
        console.error("Error creating discount:", error)
        return NextResponse.json(
            { error: error.message || "Failed to create discount" },
            { status: 500 }
        )
    }
}

// Validate discount code
export async function PUT(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const action = searchParams.get("action")

        if (action === "validate") {
            const body = await request.json()
            const { code, orderAmount, testIds } = body

            const { db } = await getDiagnosticTenantContext(session.user.tenantId)
            const discountService = new DiscountService(db)

            const validation = await discountService.validateDiscount(
                session.user.tenantId,
                code,
                orderAmount,
                testIds
            )

            return NextResponse.json(validation)
        }

        return NextResponse.json({ error: "Invalid action" }, { status: 400 })
    } catch (error: any) {
        console.error("Error validating discount:", error)
        return NextResponse.json(
            { error: error.message || "Failed to validate discount" },
            { status: 500 }
        )
    }
}
