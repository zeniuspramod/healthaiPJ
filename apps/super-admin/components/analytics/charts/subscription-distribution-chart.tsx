'use client'

import { Card, CardContent } from '@healthai/ui'
import { Skeleton } from '@healthai/ui'
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts'

interface SubscriptionDistributionProps {
    data: Array<{ name: string; value: number; percentage: number }>
    loading?: boolean
    title?: string
}

const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#6366f1']

export function SubscriptionDistributionChart({
    data,
    loading,
    title = 'Distribution',
}: SubscriptionDistributionProps) {
    if (loading) {
        return <Skeleton className="w-full h-[300px]" />
    }

    if (!data || data.length === 0) {
        return (
            <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                No subscription data available
            </div>
        )
    }

    return (
        <ResponsiveContainer width="100%" height={300}>
            <PieChart>
                <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percentage }: any) => `${name} (${percentage}%)`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                >
                    {data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                </Pie>
                <Tooltip formatter={(value: any) => `${value} subscriptions`} />
                <Legend />
            </PieChart>
        </ResponsiveContainer>
    )
}
