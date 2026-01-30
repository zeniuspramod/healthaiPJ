import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

export async function GET(
    req: Request,
    props: { params: Promise<{ visitId: string }> }
) {
    const params = await props.params;
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const prisma = await getDbClient()

        const visit = await prisma.outpatientVisit.findUnique({
            where: {
                id: params.visitId,
                tenantId: session.user.tenantId,
            },
            include: {
                patient: true,
            },
        })

        if (!visit) {
            return new NextResponse("Visit not found", { status: 404 })
        }

        // Fetch doctor separately
        const doctor = await prisma.user.findUnique({
            where: { id: visit.doctorId },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true,
            },
        })

        return NextResponse.json({ ...visit, doctor })
    } catch (error) {
        console.error("[VISIT_GET]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

export async function PATCH(
    req: Request,
    props: { params: Promise<{ visitId: string }> }
) {
    const params = await props.params;
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const body = await req.json()
        console.log("[VISIT_PATCH] Received body:", body)
        
        const {
            status,
            diagnosis,
            notes,
            consultationStartTime,
            consultationEndTime,
            prescriptions,
            // Vital signs - store in notes for now since schema doesn't have these fields
            bloodPressure,
            heartRate,
            temperature,
            respiratoryRate,
            oxygenSaturation,
            weight,
        } = body

        const prisma = await getDbClient()

        // Build update data object with only fields that exist in schema
        const updateData: any = {}
        
        if (status !== undefined) updateData.status = status
        if (diagnosis !== undefined) updateData.diagnosis = diagnosis
        if (consultationStartTime !== undefined) updateData.consultationStartTime = new Date(consultationStartTime)
        if (consultationEndTime !== undefined) updateData.consultationEndTime = new Date(consultationEndTime)
        
        // Handle prescriptions - convert array to text
        if (prescriptions !== undefined) {
            if (Array.isArray(prescriptions)) {
                updateData.prescription = prescriptions.map((p: any) => p.medication || p).join('\n')
            } else {
                updateData.prescription = prescriptions
            }
        }
        
        // Store vital signs and other data in notes field
        let notesContent = notes || ""
        if (bloodPressure || heartRate || temperature || respiratoryRate || oxygenSaturation || weight) {
            const vitalSigns = []
            if (bloodPressure) vitalSigns.push(`BP: ${bloodPressure}`)
            if (heartRate) vitalSigns.push(`HR: ${heartRate} bpm`)
            if (temperature) vitalSigns.push(`Temp: ${temperature}°F`)
            if (respiratoryRate) vitalSigns.push(`RR: ${respiratoryRate}/min`)
            if (oxygenSaturation) vitalSigns.push(`SpO2: ${oxygenSaturation}%`)
            if (weight) vitalSigns.push(`Weight: ${weight} kg`)
            
            if (vitalSigns.length > 0) {
                notesContent = `VITAL SIGNS:\n${vitalSigns.join(', ')}\n\n${notesContent}`
            }
        }
        
        if (notesContent) {
            updateData.notes = notesContent
        }

        console.log("[VISIT_PATCH] Update data:", updateData)

        const visit = await prisma.outpatientVisit.update({
            where: {
                id: params.visitId,
                tenantId: session.user.tenantId,
            },
            data: updateData,
            include: {
                patient: true,
            },
        })

        // Fetch doctor separately
        const doctor = await prisma.user.findUnique({
            where: { id: visit.doctorId },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true,
            },
        })

        return NextResponse.json({ ...visit, doctor })
    } catch (error: any) {
        console.error("[VISIT_PATCH] Error:", error)
        console.error("[VISIT_PATCH] Error message:", error.message)
        console.error("[VISIT_PATCH] Error stack:", error.stack)
        return new NextResponse(JSON.stringify({ error: error.message }), { 
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        })
    }
}