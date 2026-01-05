
import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'

import { SlotManagementService } from '@healthai/services'

export async function POST(req: Request) {
    try {
        const user = await getCurrentUser()

        if (!user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await req.json()
        const { date, testIds } = body

        if (!date || !testIds || !Array.isArray(testIds)) {
            return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
        }

        const slots = await SlotManagementService.generateAvailableSlots({
            tenantId: user.tenantId,
            date: new Date(date),
            testIds
        })

        return NextResponse.json({ slots })
    } catch (error: any) {
        console.error('Error fetching slots:', error)
        return NextResponse.json(
            { error: 'Internal Server Error', details: error.message },
            { status: 500 }
        )
    }
}
