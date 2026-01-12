import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

// POST - Validate and apply coupon code
export async function POST(req: Request) {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const body = await req.json()
        const { couponCode } = body

        if (!couponCode) {
            return new NextResponse("Coupon code is required", { status: 400 })
        }

        const prisma = await getDbClient()

        // Find coupon
        const coupon = await prisma.medicationDiscount.findUnique({
            where: {
                couponCode: couponCode.toUpperCase(),
            },
            include: {
                medication: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
        })

        if (!coupon) {
            return NextResponse.json(
                { valid: false, message: "Invalid coupon code" },
                { status: 404 }
            )
        }

        // Check if coupon is active
        if (!coupon.isActive) {
            return NextResponse.json(
                { valid: false, message: "This coupon is no longer active" },
                { status: 400 }
            )
        }

        // Check date validity
        const currentDate = new Date()
        if (new Date(coupon.startDate) > currentDate) {
            return NextResponse.json(
                { valid: false, message: "This coupon is not yet valid" },
                { status: 400 }
            )
        }

        if (new Date(coupon.endDate) < currentDate) {
            return NextResponse.json(
                { valid: false, message: "This coupon has expired" },
                { status: 400 }
            )
        }

        // Check usage limit
        if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
            return NextResponse.json(
                { valid: false, message: "This coupon has reached its usage limit" },
                { status: 400 }
            )
        }

        // Coupon is valid
        return NextResponse.json({
            valid: true,
            coupon: {
                id: coupon.id,
                code: coupon.couponCode,
                discountType: coupon.discountType,
                discountValue: coupon.discountValue,
                minQuantity: coupon.minQuantity,
                maxQuantity: coupon.maxQuantity,
                description: coupon.description,
                medicationId: coupon.medicationId,
                medication: coupon.medication,
            },
            message: `Coupon applied! ${coupon.description}`,
        })
    } catch (error) {
        console.error("[COUPON_VALIDATE]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}