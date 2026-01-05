import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const session = await getCurrentUser()

    if (!session || session.user?.portal !== 'super-admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const timeRange = parseInt(searchParams.get('timeRange') || '30')

    // TODO: Replace with actual database queries
    // For now, return mock data
    const mockData = {
      tenantStats: {
        total: 45,
        active: 38,
        trial: 5,
        suspended: 2,
      },
      subscriptionStats: {
        total: 42,
        active: 38,
        expiringSoon: 4,
        revenue: 125000,
      },
      licenseStats: {
        total: 150,
        assigned: 120,
        available: 30,
        utilizationRate: 80,
      },
      integrationStats: {
        total: 25,
        active: 22,
        deprecated: 3,
      },
      revenueData: Array.from({ length: 12 }, (_, i) => ({
        month: new Date(2024, i, 1).toLocaleDateString('en-US', { month: 'short' }),
        revenue: Math.floor(Math.random() * 50000) + 80000,
      })),
      tenantGrowthData: Array.from({ length: 12 }, (_, i) => ({
        month: new Date(2024, i, 1).toLocaleDateString('en-US', { month: 'short' }),
        tenants: Math.floor(Math.random() * 10) + 30 + i,
      })),
    }

    return NextResponse.json(mockData)
  } catch (error) {
    console.error('Analytics API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch analytics data' },
      { status: 500 }
    )
  }
}
