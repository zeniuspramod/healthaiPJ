'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@healthai/ui/components/card'
import { Button } from '@healthai/ui/components/button'
import { Badge } from '@healthai/ui/components/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@healthai/ui/components/table'
import { useToast } from '@healthai/ui/components/use-toast'
import { Mail, TrendingUp, Play, BarChart3, Pause, Square, Eye } from 'lucide-react'

interface PlatformCampaign {
    id: string
    name: string
    type: string
    status: string
    startDate: string
    endDate?: string
    sentCount: number
    openedCount: number
    clickedCount: number
    convertedCount: number
}

export function PlatformCampaignList() {
    const router = useRouter()
    const { toast } = useToast()
    const [campaigns, setCampaigns] = useState<PlatformCampaign[]>([])
    const [loading, setLoading] = useState(true)
    const [filter, setFilter] = useState<string>('all')

    useEffect(() => {
        fetchCampaigns()
    }, [filter])

    const fetchCampaigns = async () => {
        try {
            const params = new URLSearchParams()
            if (filter !== 'all') params.append('status', filter)

            const response = await fetch(`/api/campaigns?${params}`)
            if (!response.ok) throw new Error('Failed to fetch campaigns')

            const { campaigns } = await response.json()
            setCampaigns(campaigns)
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to load campaigns',
                variant: 'destructive'
            })
        } finally {
            setLoading(false)
        }
    }

    const executeCampaign = async (campaignId: string) => {
        try {
            const response = await fetch(`/api/campaigns/${campaignId}/execute`, {
                method: 'POST'
            })

            if (!response.ok) throw new Error('Failed to execute campaign')

            const result = await response.json()

            toast({
                title: 'Campaign Executed',
                description: `Sent to ${result.tenants} tenants`
            })

            fetchCampaigns()
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to execute campaign',
                variant: 'destructive'
            })
        }
    }

    const getStatusBadge = (status: string) => {
        const variants: Record<string, any> = {
            draft: 'secondary',
            scheduled: 'default',
            active: 'default',
            paused: 'secondary',
            completed: 'secondary'
        }

        return (
            <Badge variant={variants[status] || 'default'}>
                {status}
            </Badge>
        )
    }

    const getTypeBadge = (type: string) => {
        const colors: Record<string, string> = {
            onboarding: 'bg-blue-500',
            renewal: 'bg-green-500',
            upsell: 'bg-purple-500',
            feature_announcement: 'bg-yellow-500'
        }

        return (
            <Badge className={colors[type] || 'bg-gray-500'}>
                {type.replace('_', ' ')}
            </Badge>
        )
    }

    const updateStatus = async (campaignId: string, newStatus: string) => {
        try {
            const response = await fetch(`/api/campaigns/${campaignId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            })

            if (!response.ok) throw new Error('Failed to update status')

            toast({
                title: 'Status Updated',
                description: `Campaign is now ${newStatus}`
            })

            fetchCampaigns()
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to update campaign status',
                variant: 'destructive'
            })
        }
    }

    if (loading) {
        return <div>Loading campaigns...</div>
    }

    return (
        <div className="space-y-4">
            {/* Stats */}
            <div className="grid grid-cols-4 gap-4">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Campaigns</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{campaigns.length}</div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Active</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">
                            {campaigns.filter(c => c.status === 'active').length}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Sent</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {campaigns.reduce((sum, c) => sum + c.sentCount, 0)}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Avg Open Rate</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {campaigns.length > 0
                                ? ((campaigns.reduce((sum, c) => sum + (c.sentCount > 0 ? (c.openedCount / c.sentCount) : 0), 0) / campaigns.length) * 100).toFixed(1)
                                : 0}%
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Filters */}
            <div className="flex gap-2">
                {['all', 'draft', 'active', 'completed'].map((status) => (
                    <Button
                        key={status}
                        variant={filter === status ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setFilter(status)}
                        className="capitalize"
                    >
                        {status}
                    </Button>
                ))}
            </div>

            {/* Campaigns Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Platform Campaigns</CardTitle>
                    <CardDescription>Manage tenant acquisition and engagement campaigns</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Start Date</TableHead>
                                <TableHead className="text-right">Sent</TableHead>
                                <TableHead className="text-right">Opened</TableHead>
                                <TableHead className="text-right">Clicked</TableHead>
                                <TableHead className="text-right">Converted</TableHead>
                                <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {campaigns.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={9} className="text-center text-muted-foreground">
                                        No campaigns found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                campaigns.map((campaign) => (
                                    <TableRow key={campaign.id}>
                                        <TableCell className="font-medium">{campaign.name}</TableCell>
                                        <TableCell>{getTypeBadge(campaign.type)}</TableCell>
                                        <TableCell>{getStatusBadge(campaign.status)}</TableCell>
                                        <TableCell>
                                            {new Date(campaign.startDate).toLocaleDateString()}
                                        </TableCell>
                                        <TableCell className="text-right">{campaign.sentCount}</TableCell>
                                        <TableCell className="text-right">
                                            {campaign.openedCount}
                                            {campaign.sentCount > 0 && (
                                                <span className="text-xs text-muted-foreground ml-1">
                                                    ({((campaign.openedCount / campaign.sentCount) * 100).toFixed(1)}%)
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {campaign.clickedCount}
                                            {campaign.sentCount > 0 && (
                                                <span className="text-xs text-muted-foreground ml-1">
                                                    ({((campaign.clickedCount / campaign.sentCount) * 100).toFixed(1)}%)
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right font-semibold text-green-600">
                                            {campaign.convertedCount}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex gap-1">
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={() => router.push(`/campaigns/${campaign.id}`)}
                                                    title="View Details"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Button>

                                                {(campaign.status === 'draft' || campaign.status === 'stopped') && (
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                                        onClick={() => {
                                                            if (campaign.status === 'draft') {
                                                                executeCampaign(campaign.id) // Initial execution
                                                            } else {
                                                                updateStatus(campaign.id, 'active') // Restart
                                                            }
                                                        }}
                                                        title="Start Campaign"
                                                    >
                                                        <Play className="h-4 w-4" />
                                                    </Button>
                                                )}

                                                {campaign.status === 'active' && (
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                                                        onClick={() => updateStatus(campaign.id, 'paused')}
                                                        title="Pause Campaign"
                                                    >
                                                        <Pause className="h-4 w-4" />
                                                    </Button>
                                                )}

                                                {campaign.status === 'paused' && (
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                                        onClick={() => updateStatus(campaign.id, 'active')}
                                                        title="Resume Campaign"
                                                    >
                                                        <Play className="h-4 w-4" />
                                                    </Button>
                                                )}

                                                {(campaign.status === 'active' || campaign.status === 'paused') && (
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                                        onClick={() => updateStatus(campaign.id, 'stopped')}
                                                        title="Stop Campaign"
                                                    >
                                                        <Square className="h-4 w-4" />
                                                    </Button>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
