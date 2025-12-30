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

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)
        const packageService = new PackageService(db)

        const packages = await packageService.getAllPackages(session.user.tenantId)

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
        const { code, name, category, description, mrp, individualPrice, discountPercent, testIds, isActive, isCorporate, b2bPrice } = body

        if (!code || !name || !testIds || testIds.length === 0) {
            return NextResponse.json(
                { error: "Missing required fields" },
                { status: 400 }
            )
        }

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)
        const packageService = new PackageService(db)

        const newPackage = await packageService.createPackage({
            tenantId: session.user.tenantId,
            code,
            name,
            category: category || "General",
            description,
            mrp,
            individualPrice,
            discountPercent: discountPercent || 0,
            isActive: isActive !== undefined ? isActive : true,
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
