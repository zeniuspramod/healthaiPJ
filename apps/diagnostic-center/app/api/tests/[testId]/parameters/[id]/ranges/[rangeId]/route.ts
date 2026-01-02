import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { TestParameterService } from "@healthai/services"

export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ testId: string; id: string; rangeId: string }> }
) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { rangeId } = await params
        const body = await req.json()

        const range = await TestParameterService.updateReferenceRange(
            rangeId,
            session.user.tenantId,
            {
                gender: body.gender,
                ageMin: body.ageMin,
                ageMax: body.ageMax,
                minValue: body.minValue,
                maxValue: body.maxValue,
                textValue: body.textValue,
                interpretation: body.interpretation
            }
        )

        return NextResponse.json(range)
    } catch (error: any) {
        console.error('Error updating reference range:', error)
        return NextResponse.json(
            { error: 'Internal Server Error', details: error.message },
            { status: 500 }
        )
    }
}

export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ testId: string; id: string; rangeId: string }> }
) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { rangeId } = await params
        await TestParameterService.deleteReferenceRange(rangeId, session.user.tenantId)

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error('Error deleting reference range:', error)
        return NextResponse.json(
            { error: 'Internal Server Error', details: error.message },
            { status: 500 }
        )
    }
}
