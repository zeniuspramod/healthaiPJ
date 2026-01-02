'use client'

import { SuperAdminLayout } from '@/components/super-admin-layout'
import { Card, CardContent, CardHeader, CardTitle, Button } from '@healthai/ui'
import { KPICard } from '@/components/analytics/dashboard/kpi-card'
import { useAnalyticsData } from '@/lib/hooks/use-analytics-data'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@healthai/ui'
import { Badge } from '@healthai/ui'
import {
    DollarSign,
    TrendingUp,
    TrendingDown,
    CreditCard,
    FileText,
    RefreshCw,
    Download,
} from 'lucide-react'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@healthai/ui'
import { ExportService } from '@healthai/services/client'

interface RevenueMetrics {
    mrr: number
    arr: number
    mrrGrowth: number
    churnRate: number
    expansionRevenue: number
    contractionRevenue: number
    netRevenue: number
    averageRevenuePerTenant: number
}

interface SubscriptionMetrics {
    total: number
    active: number
    trial: number
    cancelled: number
    expiring30Days: number
    newThisMonth: number
    churnedThisMonth: number
    byPlan: Array<{ planName: string; count: number; revenue: number }>
    byBillingCycle: Array<{ cycle: string; count: number; revenue: number }>
}

interface InvoiceMetrics {
    totalInvoiced: number
    totalPaid: number
    totalPending: number
    totalOverdue: number
    collectionRate: number
    averagePaymentTime: number
    byStatus: Record<string, number>
}

export default function RevenueAnalyticsPage() {
    const { data: revenueData, loading: revenueLoading, isRefreshing, refetch } =
        useAnalyticsData<RevenueMetrics>('/api/analytics/revenue/metrics')

    const { data: subscriptionData, loading: subscriptionLoading } =
        useAnalyticsData<SubscriptionMetrics>('/api/analytics/revenue/subscriptions')

    const { data: invoiceData, loading: invoiceLoading } =
        useAnalyticsData<InvoiceMetrics>('/api/analytics/revenue/invoices')

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 0,
        }).format(amount)
    }

    const handleExport = (format: 'csv' | 'excel' | 'json') => {
        if (!subscriptionData?.byPlan) {
            alert('No data to export')
            return
        }

        const exportData = ExportService.flattenData(subscriptionData.byPlan)
        const timestamp = new Date().toISOString().split('T')[0]
        const filename = `revenue-analytics-${timestamp}`

        try {
            switch (format) {
                case 'csv':
                    ExportService.toCSV(exportData, filename)
                    break
                case 'excel':
                    ExportService.toExcel(exportData, filename, 'Revenue')
                    break
                case 'json':
                    ExportService.toJSON(subscriptionData.byPlan, filename)
                    break
            }
        } catch (error) {
            console.error('Export error:', error)
            alert('Failed to export data')
        }
    }

    return (
        <SuperAdminLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-[#1E3A5F]">
                            Revenue & Billing Analytics
                        </h1>
                        <p className="text-muted-foreground">
                            Comprehensive revenue metrics and subscription analytics
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="sm" className="gap-2">
                                    <Download className="h-4 w-4" />
                                    Export
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleExport('csv')}>
                                    Export as CSV
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleExport('excel')}>
                                    Export as Excel
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleExport('json')}>
                                    Export as JSON
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={refetch}
                            disabled={isRefreshing}
                            className="gap-2"
                        >
                            <RefreshCw
                                className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
                            />
                            Refresh
                        </Button>
                    </div>
                </div>

                {/* Revenue Metrics */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <KPICard
                        title="Monthly Recurring Revenue"
                        value={formatCurrency(revenueData?.mrr ?? 0)}
                        change={revenueData?.mrrGrowth}
                        trend={
                            revenueData?.mrrGrowth
                                ? revenueData.mrrGrowth > 0
                                    ? 'up'
                                    : revenueData.mrrGrowth < 0
                                        ? 'down'
                                        : 'stable'
                                : 'stable'
                        }
                        icon={DollarSign}
                        iconColor="text-green-600"
                        iconBgColor="bg-green-100"
                        loading={revenueLoading}
                    />

                    <KPICard
                        title="Annual Recurring Revenue"
                        value={formatCurrency(revenueData?.arr ?? 0)}
                        icon={TrendingUp}
                        iconColor="text-blue-600"
                        iconBgColor="bg-blue-100"
                        loading={revenueLoading}
                    />

                    <KPICard
                        title="Churn Rate"
                        value={`${revenueData?.churnRate ?? 0}%`}
                        icon={TrendingDown}
                        iconColor="text-red-600"
                        iconBgColor="bg-red-100"
                        loading={revenueLoading}
                    />

                    <KPICard
                        title="Avg Revenue Per Tenant"
                        value={formatCurrency(revenueData?.averageRevenuePerTenant ?? 0)}
                        icon={DollarSign}
                        iconColor="text-purple-600"
                        iconBgColor="bg-purple-100"
                        loading={revenueLoading}
                    />
                </div>

                {/* Revenue Breakdown */}
                <div className="grid gap-4 md:grid-cols-3">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-[#1E3A5F]">Expansion Revenue</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-green-600">
                                {formatCurrency(revenueData?.expansionRevenue ?? 0)}
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                New subscriptions this period
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-[#1E3A5F]">Contraction Revenue</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-red-600">
                                {formatCurrency(revenueData?.contractionRevenue ?? 0)}
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                Churned subscriptions this period
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-[#1E3A5F]">Net Revenue</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-blue-600">
                                {formatCurrency(revenueData?.netRevenue ?? 0)}
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                Expansion - Contraction
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Subscription Metrics */}
                <div className="grid gap-4 md:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-[#1E3A5F]">Subscription Overview</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-muted-foreground">Total</span>
                                    <span className="font-semibold">{subscriptionData?.total ?? 0}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-muted-foreground">Active</span>
                                    <Badge className="bg-green-100 text-green-800">
                                        {subscriptionData?.active ?? 0}
                                    </Badge>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-muted-foreground">Trial</span>
                                    <Badge className="bg-blue-100 text-blue-800">
                                        {subscriptionData?.trial ?? 0}
                                    </Badge>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-muted-foreground">Expiring (30 days)</span>
                                    <Badge className="bg-yellow-100 text-yellow-800">
                                        {subscriptionData?.expiring30Days ?? 0}
                                    </Badge>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-muted-foreground">New This Month</span>
                                    <span className="font-semibold text-green-600">
                                        +{subscriptionData?.newThisMonth ?? 0}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-muted-foreground">Churned This Month</span>
                                    <span className="font-semibold text-red-600">
                                        -{subscriptionData?.churnedThisMonth ?? 0}
                                    </span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-[#1E3A5F]">Invoice Metrics</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-muted-foreground">Total Invoiced</span>
                                    <span className="font-semibold">
                                        {formatCurrency(invoiceData?.totalInvoiced ?? 0)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-muted-foreground">Total Paid</span>
                                    <span className="font-semibold text-green-600">
                                        {formatCurrency(invoiceData?.totalPaid ?? 0)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-muted-foreground">Pending</span>
                                    <span className="font-semibold text-yellow-600">
                                        {formatCurrency(invoiceData?.totalPending ?? 0)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-muted-foreground">Overdue</span>
                                    <span className="font-semibold text-red-600">
                                        {formatCurrency(invoiceData?.totalOverdue ?? 0)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-muted-foreground">Collection Rate</span>
                                    <span className="font-semibold">
                                        {invoiceData?.collectionRate ?? 0}%
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-muted-foreground">Avg Payment Time</span>
                                    <span className="font-semibold">
                                        {invoiceData?.averagePaymentTime ?? 0} days
                                    </span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Revenue by Plan */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-[#1E3A5F]">Revenue by Plan</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Plan Name</TableHead>
                                    <TableHead className="text-right">Subscriptions</TableHead>
                                    <TableHead className="text-right">Revenue</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {subscriptionData?.byPlan.map((plan) => (
                                    <TableRow key={plan.planName}>
                                        <TableCell className="font-medium">{plan.planName}</TableCell>
                                        <TableCell className="text-right">{plan.count}</TableCell>
                                        <TableCell className="text-right">
                                            {formatCurrency(plan.revenue)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </SuperAdminLayout>
    )
}
