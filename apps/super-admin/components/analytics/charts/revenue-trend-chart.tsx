'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@healthai/ui'
import { Skeleton } from '@healthai/ui'
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from 'recharts'

interface RevenueTrendChartProps {
    data: Array<{
        period: string
        mrr: number
        newRevenue: number
        churn: number
    }>
    loading?: boolean
}

export function RevenueTrendChart({ data, loading }: RevenueTrendChartProps) {
    if (loading) {
        return <Skeleton className="w-full h-[300px]" />
    }

    if (!data || data.length === 0) {
        return (
            <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                No revenue data available
            </div>
        )
    }

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(value)
    }

    return (
        <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                    dataKey="period"
                    stroke="#6b7280"
                    fontSize={12}
                    tickLine={false}
                />
                <YAxis
                    stroke="#6b7280"
                    fontSize={12}
                    tickLine={false}
                    tickFormatter={formatCurrency}
                />
                <Tooltip
                    contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e5e7eb',
                        borderRadius: '6px',
                    }}
                    formatter={(value: number) => formatCurrency(value)}
                />
                <Legend />
                <Line
                    type="monotone"
                    dataKey="mrr"
                    stroke="#10b981"
                    strokeWidth={2}
                    name="MRR"
                    dot={{ fill: '#10b981', r: 4 }}
                    activeDot={{ r: 6 }}
                />
                <Line
                    type="monotone"
                    dataKey="newRevenue"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    name="New Revenue"
                    dot={{ fill: '#3b82f6', r: 4 }}
                />
                <Line
                    type="monotone"
                    dataKey="churn"
                    stroke="#ef4444"
                    strokeWidth={2}
                    name="Churn"
                    dot={{ fill: '#ef4444', r: 4 }}
                />
            </LineChart>
        </ResponsiveContainer>
    )
}
