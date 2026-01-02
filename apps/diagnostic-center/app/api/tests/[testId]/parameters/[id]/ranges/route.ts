import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { TestParameterService } from "@healthai/services"

export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ testId: string; id: string }> }
) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id: parameterId } = await params
        const body = await req.json()

        const range = await TestParameterService.addReferenceRange(
            parameterId,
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
        console.error('Error adding reference range:', error)
        return NextResponse.json(
            { error: 'Internal Server Error', details: error.message },
            { status: 500 }
        )
    }
}
