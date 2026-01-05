import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { TestParameterService } from "@healthai/services"

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ testId: string }> }
) {
    const user = await getCurrentUser()
    if ( !user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { testId } = await params
        const parameters = await TestParameterService.getParametersByTest(
            user.tenantId,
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
    const user = await getCurrentUser()
    if ( !user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { testId } = await params
        const body = await req.json()

        const parameter = await TestParameterService.createParameter(
            user.tenantId,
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
