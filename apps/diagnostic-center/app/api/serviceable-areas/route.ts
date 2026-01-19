import { NextRequest, NextResponse } from "next/server"
import { getDiagnosticTenantContext } from "@healthai/database/client-factory"
import { getCurrentUser } from "@/lib/auth"
import { withRateLimit, RateLimitPresets } from "@healthai/services"

async function getHandler(req: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { db } = await getDiagnosticTenantContext(user.tenantId)

        const areas = await db.serviceableArea.findMany({
            where: { tenantId: user.tenantId },
            orderBy: [
                { isActive: "desc" },
                { pincode: "asc" }
            ]
        })

        return NextResponse.json(areas)
    } catch (error) {
        console.error("Error fetching serviceable areas:", error)
        return NextResponse.json(
            { error: "Failed to fetch serviceable areas" },
            { status: 500 }
        )
    }
}

async function postHandler(req: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await req.json()
        const { pincode, areaName, city, state, homeCollectionFee } = body

        // Validation
        if (!pincode || pincode.length !== 6) {
            return NextResponse.json(
                { error: "Valid 6-digit pincode is required" },
                { status: 400 }
            )
        }

        if (!areaName || !areaName.trim()) {
            return NextResponse.json(
                { error: "Area name is required" },
                { status: 400 }
            )
        }

        const { db } = await getDiagnosticTenantContext(user.tenantId)

        // Check if pincode already exists
        const existing = await db.serviceableArea.findUnique({
            where: {
                tenantId_pincode: {
                    tenantId: user.tenantId,
                    pincode
                }
            }
        })

        if (existing) {
            return NextResponse.json(
                { error: "Pincode already exists" },
                { status: 409 }
            )
        }

        // Create serviceable area
        const area = await db.serviceableArea.create({
            data: {
                tenantId: user.tenantId,
                pincode,
                areaName: areaName.trim(),
                city: city?.trim() || null,
                state: state?.trim() || null,
                homeCollectionFee: homeCollectionFee || 100,
                isActive: true
            }
        })

        return NextResponse.json(area, { status: 201 })
    } catch (error) {
        console.error("Error creating serviceable area:", error)
        return NextResponse.json(
            { error: "Failed to create serviceable area" },
            { status: 500 }
        )
    }
}

export const GET = withRateLimit(getHandler, RateLimitPresets.general)
export const POST = withRateLimit(postHandler, RateLimitPresets.userManagement)
