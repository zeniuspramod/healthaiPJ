import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function PUT(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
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

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)

        const equipment = await db.equipment.update({
            where: { id: params.id },
            data: {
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

        return NextResponse.json(equipment)
    } catch (error: any) {
        console.error("Error updating equipment:", error)
        return NextResponse.json(
            { error: error.message || "Failed to update equipment" },
            { status: 500 }
        )
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)

        await db.equipment.delete({
            where: { id: params.id },
        })

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error("Error deleting equipment:", error)
        return NextResponse.json(
            { error: error.message || "Failed to delete equipment" },
            { status: 500 }
        )
    }
}
