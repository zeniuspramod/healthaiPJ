
"use client"

import { useState } from 'react'
import useSWR from 'swr'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
    Badge,
    Button
} from '@healthai/ui'
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { format } from 'date-fns'

interface CampaignEnrollmentListProps {
    campaignId: string
}

const fetcher = async (url: string) => {
    const res = await fetch(url)
    if (!res.ok) throw new Error('Failed to fetch')
    return res.json()
}

export function CampaignEnrollmentList({ campaignId }: CampaignEnrollmentListProps) {
    const [page, setPage] = useState(1)
    const pageSize = 10

    const { data, isLoading, error } = useSWR(
        `/api/campaigns/${campaignId}/enrollments?page=${page}&pageSize=${pageSize}`,
        fetcher,
        { refreshInterval: 5000 } // Auto-refresh every 5s
    )

    if (isLoading) {
        return <div className="p-8 flex justify-center"><Loader2 className="h-6 w-6 animate-spin" /></div>
    }

    if (error) {
        return <div className="p-8 text-center text-red-500">Failed to load enrollments</div>
    }

    const { enrollments = [], total = 0, totalPages = 0 } = data || {}

    return (
        <div className="space-y-4">
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Entity Name</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Step</TableHead>
                            <TableHead>Enrolled At</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {enrollments.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                                    No records found.
                                </TableCell>
                            </TableRow>
                        ) : (
                            enrollments.map((enrollment: any) => (
                                <TableRow key={enrollment.id}>
                                    <TableCell className="font-medium">
                                        <div>{enrollment.entityName}</div>
                                        <div className="text-xs text-muted-foreground">{enrollment.entityId}</div>
                                    </TableCell>
                                    <TableCell className="capitalize">{enrollment.entityType}</TableCell>
                                    <TableCell>
                                        <Badge variant={
                                            enrollment.status === 'completed' ? 'secondary' :
                                                enrollment.status === 'active' ? 'default' :
                                                    'outline'
                                        }>
                                            {enrollment.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>{enrollment.currentStep}</TableCell>
                                    <TableCell>{format(new Date(enrollment.createdAt), 'MMM d, yyyy HH:mm')}</TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-end space-x-2">
                <div className="flex-1 text-sm text-muted-foreground">
                    Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of {total} entries
                </div>
                <div className="space-x-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                    >
                        <ChevronLeft className="h-4 w-4" />
                        Previous
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                    >
                        Next
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>
            </div>
        </div>
    )
}
