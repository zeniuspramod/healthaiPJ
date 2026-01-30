import { NextRequest, NextResponse } from "next/server"
import { getDbClient } from "@/lib/db-client"
import { createOperationTheaterSchema } from "@/lib/validations/operation-theater"
import { auth } from "@/auth"
export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }
        const { searchParams } = new URL(request.url)
        const status = searchParams.get("status")
        const where: any = {
            tenantId: session.user.tenantId,
        }
        if (status) where.status = status

        const db = await getDbClient();

        const theaters = await db.operationTheater.findMany({
            where,
            include: {
                _count: {
                    select: {
                        surgeries: {
                            where: {
                                status: {
                                    in: ["scheduled", "in-progress"],
                                },
                            },
                        },
                    },
                },
            },
            orderBy: {
                name: "asc",
            },
        })
        return NextResponse.json(theaters)
    } catch (error) {
        console.error("Error fetching operation theaters:", error)
        return NextResponse.json({ error: "Failed to fetch operation theaters" }, { status: 500 })
    }
}
export async function POST(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }
        const body = await request.json()
        const validatedData = createOperationTheaterSchema.parse(body)

        const db = await getDbClient();

        const theater = await db.operationTheater.create({
            data: {
                ...validatedData,
                tenantId: session.user.tenantId,
            },
        })
        return NextResponse.json(theater, { status: 201 })
    } catch (error) {
        console.error("Error creating operation theater:", error)
        return NextResponse.json({ error: "Failed to create operation theater" }, { status: 500 })
    }
}
