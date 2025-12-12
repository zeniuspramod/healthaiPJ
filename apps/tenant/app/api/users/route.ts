import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { auth } from '@/auth'

export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const role = searchParams.get('role')
        const limit = parseInt(searchParams.get('limit') || '50')

        const where: any = {
            tenantId: session.user.tenantId,
            isActive: true,
        }

        if (role) {
            where.role = role
        }

        const users = await prisma.user.findMany({
            where,
            take: limit,
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                role: true,
                phone: true,
                avatar: true,
            },
            orderBy: {
                firstName: 'asc',
            },
        })

        return NextResponse.json({ success: true, data: users })
    } catch (error) {
        console.error('Error fetching users:', error)
        return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 })
    }
}
