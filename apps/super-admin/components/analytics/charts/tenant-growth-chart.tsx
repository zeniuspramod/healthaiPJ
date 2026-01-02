'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@healthai/ui'
import { Skeleton } from '@healthai/ui'
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from 'recharts'

interface TenantGrowthChartProps {
    data: Array<{
        period: string
        newTenants: number
        totalActive: number
    }>
    loading?: boolean
}

export function TenantGrowthChart({ data, loading }: TenantGrowthChartProps) {
    if (loading) {
        return <Skeleton className="w-full h-[300px]" />
    }

    if (!data || data.length === 0) {
        return (
            <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                No tenant data available
            </div>
        )
    }

    return (
        <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={data}>
                <defs>
                    <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.1} />
                    </linearGradient>
                    <linearGradient id="colorNew" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1} />
                    </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                    dataKey="period"
                    stroke="#6b7280"
                    fontSize={12}
                    tickLine={false}
                />
                <YAxis stroke="#6b7280" fontSize={12} tickLine={false} />
                <Tooltip
                    contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e5e7eb',
                        borderRadius: '6px',
                    }}
                />
                <Legend />
                <Area
                    type="monotone"
                    dataKey="totalActive"
                    stroke="#8b5cf6"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorTotal)"
                    name="Total Active"
                />
                <Area
                    type="monotone"
                    dataKey="newTenants"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorNew)"
                    name="New Tenants"
                />
            </AreaChart>
        </ResponsiveContainer>
    )
}
