import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/auth"
import { PackageService } from "@healthai/services"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const packages = await PackageService.listPackages(session.user.tenantId, {
            isActive: true
        })

        return NextResponse.json(packages)
    } catch (error) {
        console.error("Error fetching packages:", error)
        return NextResponse.json(
            { error: "Failed to fetch packages" },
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
        const { code, name, category, description, discountPercent, testIds, isActive, isCorporate, b2bPrice } = body

        if (!code || !name || !testIds || testIds.length === 0) {
            return NextResponse.json(
                { error: "Missing required fields" },
                { status: 400 }
            )
        }

        const newPackage = await PackageService.createPackage({
            tenantId: session.user.tenantId,
            code,
            name,
            category: category || "General",
            description,
            discountPercent: discountPercent || 0,
            isCorporate: isCorporate || false,
            b2bPrice,
            testIds,
        })

        return NextResponse.json(newPackage, { status: 201 })
    } catch (error: any) {
        console.error("Error creating package:", error)
        return NextResponse.json(
            { error: error.message || "Failed to create package" },
            { status: 500 }
        )
    }
}
