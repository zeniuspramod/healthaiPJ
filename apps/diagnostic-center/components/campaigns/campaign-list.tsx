'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button, Badge, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@healthai/ui'
import { Phone, Mail, MessageSquare, TrendingUp, Calendar, Play, Pause, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

interface Campaign {
    id: string
    name: string
    type: string
    status: string
    channels: string[]
    startDate: string
    endDate?: string
    sentCount: number
    deliveredCount: number
    openedCount: number
    clickedCount: number
    revenue: number
}

export function CampaignList() {
    const [campaigns, setCampaigns] = useState<Campaign[]>([])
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
            toast.error('Failed to load campaigns')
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

            toast.success(`Campaign executed: Sent to ${result.recipients} recipients (${result.messages} messages)`)

            fetchCampaigns()
        } catch (error) {
            toast.error('Failed to execute campaign')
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

    const getChannelIcon = (channel: string) => {
        const icons: Record<string, any> = {
            whatsapp: <MessageSquare className="h-4 w-4" />,
            sms: <Phone className="h-4 w-4" />,
            email: <Mail className="h-4 w-4" />
        }
        return icons[channel]
    }

    if (loading) {
        return <div>Loading campaigns...</div>
    }

    return (
        <div className="space-y-4">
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
                    <CardTitle>Campaigns</CardTitle>
                    <CardDescription>Manage your patient engagement campaigns</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Channels</TableHead>
                                <TableHead>Start Date</TableHead>
                                <TableHead className="text-right">Sent</TableHead>
                                <TableHead className="text-right">Delivered</TableHead>
                                <TableHead className="text-right">Opened</TableHead>
                                <TableHead className="text-right">Revenue</TableHead>
                                <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {campaigns.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={10} className="text-center text-muted-foreground">
                                        No campaigns found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                campaigns.map((campaign) => (
                                    <TableRow key={campaign.id}>
                                        <TableCell className="font-medium">{campaign.name}</TableCell>
                                        <TableCell className="capitalize">{campaign.type}</TableCell>
                                        <TableCell>{getStatusBadge(campaign.status)}</TableCell>
                                        <TableCell>
                                            <div className="flex gap-1">
                                                {campaign.channels.map((ch) => (
                                                    <div key={ch} title={ch}>
                                                        {getChannelIcon(ch)}
                                                    </div>
                                                ))}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {new Date(campaign.startDate).toLocaleDateString()}
                                        </TableCell>
                                        <TableCell className="text-right">{campaign.sentCount}</TableCell>
                                        <TableCell className="text-right">{campaign.deliveredCount}</TableCell>
                                        <TableCell className="text-right">
                                            {campaign.openedCount}
                                            {campaign.sentCount > 0 && (
                                                <span className="text-xs text-muted-foreground ml-1">
                                                    ({((campaign.openedCount / campaign.sentCount) * 100).toFixed(1)}%)
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            ₹{campaign.revenue.toLocaleString()}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex gap-1">
                                                {campaign.status === 'draft' && (
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => executeCampaign(campaign.id)}
                                                    >
                                                        <Play className="h-4 w-4" />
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
