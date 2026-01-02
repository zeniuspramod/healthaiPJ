import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { TestParameterService } from "@healthai/services"

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ testId: string }> }
) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { testId } = await params
        const parameters = await TestParameterService.getParametersByTest(
            session.user.tenantId,
            testId
        )

        return NextResponse.json(parameters)
    } catch (error: any) {
        console.error('Error fetching parameters:', error)
        return NextResponse.json(
            { error: 'Internal Server Error', details: error.message },
            { status: 500 }
        )
    }
}

export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ testId: string }> }
) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { testId } = await params
        const body = await req.json()

        const parameter = await TestParameterService.createParameter(
            session.user.tenantId,
            {
                testId,
                code: body.code,
                name: body.name,
                displayOrder: body.displayOrder,
                dataType: body.dataType,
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
        console.error('Error creating parameter:', error)
        return NextResponse.json(
            { error: 'Internal Server Error', details: error.message },
            { status: 500 }
        )
    }
}
