import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { TestParameterService } from "@healthai/services"

export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ testId: string; id: string; rangeId: string }> }
) {
    const user = await getCurrentUser()
    if ( !user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { rangeId } = await params
        const body = await req.json()

        const range = await TestParameterService.updateReferenceRange(
            rangeId,
            user.tenantId,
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
    const user = await getCurrentUser()
    if ( !user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { rangeId } = await params
        await TestParameterService.deleteReferenceRange(rangeId, user.tenantId)

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error('Error deleting reference range:', error)
        return NextResponse.json(
            { error: 'Internal Server Error', details: error.message },
            { status: 500 }
        )
    }
}
