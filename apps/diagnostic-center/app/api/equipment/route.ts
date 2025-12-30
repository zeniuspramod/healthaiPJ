import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)

        const equipment = await db.equipment.findMany({
            where: {
                tenantId: session.user.tenantId,
            },
            orderBy: {
                createdAt: 'desc',
            },
        })

        return NextResponse.json(equipment)
    } catch (error) {
        console.error("Error fetching equipment:", error)
        return NextResponse.json(
            { error: "Failed to fetch equipment" },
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
        const {
            name,
            code,
            type,
            manufacturer,
            model,
            serialNumber,
            status,
            location,
            department,
            purchaseDate,
            warrantyExpiry,
            lastServiceDate,
            nextServiceDate,
            requiresCalibration,
            calibrationFrequency,
            lastCalibrationDate,
            notes,
            isActive,
        } = body

        if (!name || !type) {
            return NextResponse.json(
                { error: "Name and type are required" },
                { status: 400 }
            )
        }

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)

        const equipment = await db.equipment.create({
            data: {
                tenantId: session.user.tenantId,
                name,
                code: code || null,
                type,
                manufacturer: manufacturer || null,
                model: model || null,
                serialNumber: serialNumber || null,
                status: status || "ACTIVE",
                location: location || null,
                department: department || null,
                purchaseDate: purchaseDate ? new Date(purchaseDate) : null,
                warrantyExpiry: warrantyExpiry ? new Date(warrantyExpiry) : null,
                lastServiceDate: lastServiceDate ? new Date(lastServiceDate) : null,
                nextServiceDate: nextServiceDate ? new Date(nextServiceDate) : null,
                requiresCalibration: requiresCalibration || false,
                calibrationFrequency: calibrationFrequency || null,
                lastCalibrationDate: lastCalibrationDate ? new Date(lastCalibrationDate) : null,
                notes: notes || null,
                isActive: isActive ?? true,
            },
        })

        return NextResponse.json(equipment, { status: 201 })
    } catch (error: any) {
        console.error("Error creating equipment:", error)
        return NextResponse.json(
            { error: error.message || "Failed to create equipment" },
            { status: 500 }
        )
    }
}
