"use client"

import { Card, CardContent, CardHeader, CardTitle, Skeleton } from "@healthai/ui"
import { DollarSign, TrendingUp, AlertCircle, Building2 } from "lucide-react"
import useSWR from "swr"

// Simple fetcher
const fetcher = (url: string) => fetch(url).then(res => res.json())

export function RevenueOverview({ country }: { country: string }) {
    const { data, error, isLoading } = useSWR(
        `/api/finance/revenue${country && country !== 'All' ? `?country=${country}` : ''}`,
        fetcher,
        { refreshInterval: 30000 }
    )

    if (isLoading) {
        return (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {[1, 2, 3, 4].map(i => (
                    <Card key={i}>
                        <CardHeader className="pb-2"><Skeleton className="h-4 w-[100px]" /></CardHeader>
                        <CardContent><Skeleton className="h-8 w-[120px]" /></CardContent>
                    </Card>
                ))}
            </div>
        )
    }

    if (error) return <div className="text-red-500">Failed to load revenue stats</div>

    const currencySymbol = data?.currency === 'INR' ? '₹' : '$'

    const stats = [
        {
            title: "Total Revenue",
            value: `${currencySymbol}${data?.totalRevenue?.toLocaleString() || '0.00'}`,
            change: "Lifetime B2B Revenue",
            icon: DollarSign,
            color: "text-green-600"
        },
        {
            title: "Outstanding Receivables",
            value: `${currencySymbol}${data?.outstanding?.toLocaleString() || '0.00'}`,
            change: "Unpaid Invoices",
            icon: AlertCircle,
            color: "text-red-600"
        },
        {
            title: "IGST Liability (Inter-State)",
            value: `${currencySymbol}${data?.igstCollected?.toLocaleString() || '0'}`,
            change: "18% Tax Collected",
            icon: TrendingUp,
            color: "text-blue-600"
        },
        {
            title: "CGST+SGST Liability (Intra-State)",
            value: `${currencySymbol}${data?.cgstSgstCollected?.toLocaleString() || '0'}`,
            change: "9%+9% Tax Collected",
            icon: Building2,
            color: "text-purple-600"
        }
    ]

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat, index) => {
                const Icon = stat.icon
                return (
                    <Card key={index}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                {stat.title}
                            </CardTitle>
                            <Icon className={`h-4 w-4 ${stat.color}`} />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-[#1E3A5F]">{stat.value}</div>
                            <p className="text-xs text-muted-foreground mt-1">
                                {stat.change}
                            </p>
                        </CardContent>
                    </Card>
                )
            })}
        </div>
    )
}
