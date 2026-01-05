import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'

import { getDiagnosticTenantContext } from "@healthai/database"

export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const status = searchParams.get('status')

        const { db } = await getDiagnosticTenantContext(user.tenantId)

        const orders = await db.imagingOrder.findMany({
            where: {
                tenantId: user.tenantId,
                ...(status && { status })
            },
            include: {
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        mrn: true
                    }
                },
                service: {
                    select: {
                        id: true,
                        name: true,
                        category: true
                    }
                },
                items: {
                    include: {
                        service: {
                            select: {
                                name: true,
                                category: true
                            }
                        }
                    }
                }
            },
            orderBy: {
                createdAt: 'asc'
            }
        })

        return NextResponse.json(orders)
    } catch (error: any) {
        console.error('Error fetching imaging orders:', error)
        return NextResponse.json(
            { error: 'Internal Server Error', details: error.message },
            { status: 500 }
        )
    }
}
