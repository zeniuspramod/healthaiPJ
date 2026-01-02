'use client'

import { SuperAdminLayout } from '@/components/super-admin-layout'
import { Card, CardContent, CardHeader, CardTitle, Button } from '@healthai/ui'
import { useAnalyticsData } from '@/lib/hooks/use-analytics-data'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@healthai/ui'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@healthai/ui'
import { Badge } from '@healthai/ui'
import { Skeleton } from '@healthai/ui'
import { RefreshCw, Download, Filter, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { ExportService } from '@healthai/services/client'

interface TenantOverviewData {
    tenants: Array<{
        id: string
        name: string
        type: string
        status: string
        deploymentModel: string
        country: string
        createdAt: string
        subscription: {
            planName: string
            status: string
            mrr: number
        } | null
        metrics: {
            activeUsers: number
            totalUsers: number
            storageUsedMB: number
            lastActivityAt: string | null
        }
        healthScore: number
    }>
    pagination: {
        total: number
        page: number
        pageSize: number
        totalPages: number
    }
    summary: {
        totalTenants: number
        byStatus: Record<string, number>
        byType: Record<string, number>
        byDeploymentModel: Record<string, number>
    }
}

export default function TenantAnalyticsPage() {
    const [page, setPage] = useState(1)
    const { data, loading, error, isRefreshing, refetch } =
        useAnalyticsData<TenantOverviewData>(
            `/api/analytics/tenants/overview?page=${page}&pageSize=20`
        )

    const getStatusColor = (status: string) => {
        switch (status.toLowerCase()) {
            case 'active':
                return 'bg-green-100 text-green-800'
            case 'trial':
                return 'bg-blue-100 text-blue-800'
            case 'suspended':
                return 'bg-red-100 text-red-800'
            default:
                return 'bg-gray-100 text-gray-800'
        }
    }

    const getHealthColor = (score: number) => {
        if (score >= 80) return 'text-green-600'
        if (score >= 60) return 'text-yellow-600'
        if (score >= 40) return 'text-orange-600'
        return 'text-red-600'
    }

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 0,
        }).format(amount)
    }

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        })
    }

    const handleExport = (format: 'csv' | 'excel' | 'json') => {
        if (!data?.tenants || data.tenants.length === 0) {
            alert('No data to export')
            return
        }

        // Flatten the data for export
        const exportData = ExportService.flattenData(data.tenants)
        const timestamp = new Date().toISOString().split('T')[0]
        const filename = `tenant-analytics-${timestamp}`

        try {
            switch (format) {
                case 'csv':
                    ExportService.toCSV(exportData, filename)
                    break
                case 'excel':
                    ExportService.toExcel(exportData, filename, 'Tenants')
                    break
                case 'json':
                    ExportService.toJSON(data.tenants, filename)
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
                            Tenant Analytics
                        </h1>
                        <p className="text-muted-foreground">
                            Comprehensive tenant overview and health monitoring
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" className="gap-2">
                            <Filter className="h-4 w-4" />
                            Filters
                        </Button>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="sm" className="gap-2">
                                    <Download className="h-4 w-4" />
                                    Export
                                    <ChevronDown className="h-4 w-4" />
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

                {/* Summary Cards */}
                {data?.summary && (
                    <div className="grid gap-4 md:grid-cols-4">
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Total Tenants
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-[#1E3A5F]">
                                    {data.summary.totalTenants}
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Active
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-green-600">
                                    {data.summary.byStatus.active || 0}
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Trial
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-blue-600">
                                    {data.summary.byStatus.trial || 0}
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    Suspended
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-red-600">
                                    {data.summary.byStatus.suspended || 0}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* Tenant Table */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-[#1E3A5F]">All Tenants</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {loading ? (
                            <div className="space-y-2">
                                <Skeleton className="h-10 w-full" />
                                <Skeleton className="h-10 w-full" />
                                <Skeleton className="h-10 w-full" />
                            </div>
                        ) : error ? (
                            <div className="text-center py-8 text-red-600">
                                Failed to load tenant data
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Tenant</TableHead>
                                            <TableHead>Type</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Health</TableHead>
                                            <TableHead>Users</TableHead>
                                            <TableHead>MRR</TableHead>
                                            <TableHead>Created</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {data?.tenants.map((tenant) => (
                                            <TableRow key={tenant.id}>
                                                <TableCell className="font-medium">
                                                    {tenant.name}
                                                </TableCell>
                                                <TableCell className="capitalize">
                                                    {tenant.type.replace('_', ' ')}
                                                </TableCell>
                                                <TableCell>
                                                    <Badge className={getStatusColor(tenant.status)}>
                                                        {tenant.status}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    <span
                                                        className={`font-semibold ${getHealthColor(tenant.healthScore)}`}
                                                    >
                                                        {tenant.healthScore}%
                                                    </span>
                                                </TableCell>
                                                <TableCell>
                                                    {tenant.metrics.activeUsers}/{tenant.metrics.totalUsers}
                                                </TableCell>
                                                <TableCell>
                                                    {tenant.subscription
                                                        ? formatCurrency(tenant.subscription.mrr)
                                                        : '-'}
                                                </TableCell>
                                                <TableCell>{formatDate(tenant.createdAt)}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>

                                {/* Pagination */}
                                {data && data.pagination.totalPages > 1 && (
                                    <div className="flex items-center justify-between">
                                        <p className="text-sm text-muted-foreground">
                                            Showing {(page - 1) * data.pagination.pageSize + 1} to{' '}
                                            {Math.min(
                                                page * data.pagination.pageSize,
                                                data.pagination.total
                                            )}{' '}
                                            of {data.pagination.total} tenants
                                        </p>
                                        <div className="flex gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setPage(page - 1)}
                                                disabled={page === 1}
                                            >
                                                Previous
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setPage(page + 1)}
                                                disabled={page === data.pagination.totalPages}
                                            >
                                                Next
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </SuperAdminLayout>
    )
}
