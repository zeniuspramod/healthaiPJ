import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { TestParameterService } from "@healthai/services"

export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ testId: string; id: string }> }
) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params
        const body = await req.json()

        const parameter = await TestParameterService.updateParameter(
            id,
            session.user.tenantId,
            {
                name: body.name,
                displayOrder: body.displayOrder,
                unit: body.unit,
                minValue: body.minValue,
                maxValue: body.maxValue,
                decimalPlaces: body.decimalPlaces,
                allowedValues: body.allowedValues,
                groupName: body.groupName,
                isMandatory: body.isMandatory,
                isCritical: body.isCritical
            }
        )

        return NextResponse.json(parameter)
    } catch (error: any) {
        console.error('Error updating parameter:', error)
        return NextResponse.json(
            { error: 'Internal Server Error', details: error.message },
            { status: 500 }
        )
    }
}

export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ testId: string; id: string }> }
) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params
        await TestParameterService.deleteParameter(id, session.user.tenantId)

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error('Error deleting parameter:', error)
        return NextResponse.json(
            { error: 'Internal Server Error', details: error.message },
            { status: 500 }
        )
    }
}
