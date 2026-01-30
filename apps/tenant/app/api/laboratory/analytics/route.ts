import { NextRequest, NextResponse } from 'next/server'
import { getDbClient } from '@/lib/db-client'
import { auth } from '@/auth'
import { startOfDay, endOfDay, subDays, startOfMonth, endOfMonth, format } from 'date-fns'

export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const range = searchParams.get('range') || 'today' // today, week, month, all
        const from = searchParams.get('from')
        const to = searchParams.get('to')

        let startDate = startOfDay(new Date())
        let endDate = endOfDay(new Date())

        if (from && to) {
            startDate = startOfDay(new Date(from))
            endDate = endOfDay(new Date(to))
        } else {
            switch (range) {
                case 'week':
                    startDate = startOfDay(subDays(new Date(), 7))
                    break
                case 'month':
                    startDate = startOfMonth(new Date())
                    endDate = endOfMonth(new Date())
                    break
                case 'year':
                    startDate = startOfDay(subDays(new Date(), 365))
                    break
                case 'all':
                    startDate = new Date(0) // Beginning of time
                    break
            }
        }

        const prisma = await getDbClient()
        const where: any = {
            tenantId: session.user.tenantId,
            orderDate: {
                gte: startDate,
                lte: endDate
            }
        }

        // 1. Overview Stats
        const [totalOrders, completedOrders, pendingOrders] = await Promise.all([
            prisma.labOrder.count({ where }),
            prisma.labOrder.count({ where: { ...where, status: 'completed' } }),
            prisma.labOrder.count({ where: { ...where, status: { in: ['ordered', 'in-progress', 'sample-collected'] } } }),
        ])

        // Note: totalAmount field doesn't exist in labOrder model
        const revenue = { _sum: { totalAmount: null } }

        // 2. Orders Trend (Group by Date)
        const ordersForTrend = await prisma.labOrder.findMany({
            where,
            select: {
                orderDate: true,
                status: true,
                // totalAmount: true // Field doesn't exist
            },
            orderBy: { orderDate: 'asc' }
        })

        const trendMap = new Map<string, { date: string, count: number, revenue: number }>()

        ordersForTrend.forEach(order => {
            const dateStr = format(order.orderDate, 'yyyy-MM-dd')
            if (!trendMap.has(dateStr)) {
                trendMap.set(dateStr, { date: dateStr, count: 0, revenue: 0 })
            }
            const entry = trendMap.get(dateStr)!
            entry.count += 1
            // Note: totalAmount field doesn't exist in labOrder model
            // if (order.status !== 'cancelled') {
            //     entry.revenue += order.totalAmount || 0
            // }
        })

        const trend = Array.from(trendMap.values())

        // 3. Status Distribution
        const statusDistribution = await prisma.labOrder.groupBy({
            by: ['status'],
            where,
            _count: { _all: true }
        })

        // 4. Top Tests
        // Note: labOrderItem model doesn't exist in current schema
        // const topTestsRaw = await prisma.labOrderItem.groupBy({
        //     by: ['testId'],
        //     where: {
        //         labOrder: where
        //     },
        //     _count: { testId: true },
        //     orderBy: {
        //         _count: { testId: 'desc' }
        //     },
        //     take: 5
        // })

        // Fetch test names
        // const topTests = await Promise.all(topTestsRaw.map(async (item) => {
        //     const test = await prisma.labTest.findUnique({
        //         where: { id: item.testId },
        //         select: { name: true, code: true }
        //     })
        //     return {
        //         name: test?.name || 'Unknown',
        //         code: test?.code,
        //         count: item._count.testId
        //     }
        // }))
        const topTests: any[] = []

        return NextResponse.json({
            success: true,
            data: {
                overview: {
                    totalOrders,
                    completedOrders,
                    pendingOrders,
                    totalRevenue: revenue._sum.totalAmount || 0
                },
                trend,
                statusDistribution: statusDistribution.map(s => ({ status: s.status, count: s._count._all })),
                topTests
            }
        })

    } catch (error: any) {
        console.error('Analytics Error:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}
