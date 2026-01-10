'use client'

import { useState, useEffect } from 'react'
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Select
} from '@healthai/ui'
import {
    TrendingUp,
    MessageSquare,
    Clock,
    CheckCircle,
    XCircle,
    ArrowRightLeft,
    BarChart3
} from 'lucide-react'
import { useToast } from '@healthai/ui'

type Analytics = {
    overview: {
        totalConversations: number
        completedConversations: number
        abandonedConversations: number
        avgDuration: number
        completionRate: string
        handoffRate: string
    }
    byChannel: Array<{ channel: string; _count: number }>
    bySentiment: Array<{ sentiment: string; _count: number }>
    agentMetrics: Array<{
        agentId: string
        agentName: string
        agentType: string
        conversationCount: number
        avgDuration: number
        avgMessages: number
    }>
    toolUsageCount: number
}

export function AnalyticsDashboard({ tenantId }: { tenantId: string }) {
    const [analytics, setAnalytics] = useState<Analytics | null>(null)
    const [loading, setLoading] = useState(true)
    const [filters, setFilters] = useState({
        channel: '',
        dateRange: '7d'
    })
    const { toast } = useToast()

    const fetchAnalytics = async () => {
        try {
            setLoading(true)
            const params = new URLSearchParams()
            if (filters.channel) params.set('channel', filters.channel)

            // Calculate date range
            if (filters.dateRange !== 'all') {
                const days = parseInt(filters.dateRange)
                const startDate = new Date()
                startDate.setDate(startDate.getDate() - days)
                params.set('startDate', startDate.toISOString())
            }

            const response = await fetch(`/api/agents/analytics?${params}`)
            const data = await response.json()

            if (response.ok) {
                setAnalytics(data)
            } else {
                toast({
                    title: 'Error',
                    description: data.error || 'Failed to fetch analytics',
                    variant: 'destructive'
                })
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to fetch analytics',
                variant: 'destructive'
            })
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchAnalytics()
    }, [filters])

    const formatDuration = (seconds: number) => {
        const mins = Math.floor(seconds / 60)
        const secs = seconds % 60
        return `${mins}m ${secs}s`
    }

    if (loading) {
        return <div className="text-center py-10">Loading analytics...</div>
    }

    if (!analytics) {
        return <div className="text-center py-10 text-muted-foreground">No data available</div>
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold">Analytics Dashboard</h2>
                    <p className="text-muted-foreground">Agent performance and conversation metrics</p>
                </div>

                {/* Filters */}
                <div className="flex gap-2">
                    <select
                        value={filters.channel}
                        onChange={(e) => setFilters({ ...filters, channel: e.target.value })}
                        className="border rounded-md px-3 py-2 bg-background"
                    >
                        <option value="">All Channels</option>
                        <option value="voice">Voice</option>
                        <option value="chat">Chat</option>
                        <option value="whatsapp">WhatsApp</option>
                        <option value="email">Email</option>
                    </select>

                    <select
                        value={filters.dateRange}
                        onChange={(e) => setFilters({ ...filters, dateRange: e.target.value })}
                        className="border rounded-md px-3 py-2 bg-background"
                    >
                        <option value="7d">Last 7 days</option>
                        <option value="30d">Last 30 days</option>
                        <option value="90d">Last 90 days</option>
                        <option value="all">All time</option>
                    </select>
                </div>
            </div>

            {/* Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Conversations</CardTitle>
                        <MessageSquare className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{analytics.overview.totalConversations}</div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
                        <CheckCircle className="h-4 w-4 text-green-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{analytics.overview.completionRate}%</div>
                        <p className="text-xs text-muted-foreground">
                            {analytics.overview.completedConversations} completed
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Avg Duration</CardTitle>
                        <Clock className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {formatDuration(analytics.overview.avgDuration)}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Handoff Rate</CardTitle>
                        <ArrowRightLeft className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{analytics.overview.handoffRate}%</div>
                    </CardContent>
                </Card>
            </div>

            {/* Channel Distribution */}
            <Card>
                <CardHeader>
                    <CardTitle>Conversations by Channel</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {analytics.byChannel.map((item) => {
                            const percentage = analytics.overview.totalConversations > 0
                                ? ((item._count / analytics.overview.totalConversations) * 100).toFixed(1)
                                : '0'
                            return (
                                <div key={item.channel}>
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="text-sm font-medium capitalize">{item.channel}</span>
                                        <span className="text-sm text-muted-foreground">
                                            {item._count} ({percentage}%)
                                        </span>
                                    </div>
                                    <div className="w-full bg-muted rounded-full h-2">
                                        <div
                                            className="bg-primary h-2 rounded-full"
                                            style={{ width: `${percentage}%` }}
                                        />
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </CardContent>
            </Card>

            {/* Agent Performance */}
            <Card>
                <CardHeader>
                    <CardTitle>Agent Performance</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {analytics.agentMetrics.length === 0 ? (
                            <p className="text-sm text-muted-foreground text-center py-4">
                                No agent data available
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {analytics.agentMetrics
                                    .sort((a, b) => b.conversationCount - a.conversationCount)
                                    .map((agent) => (
                                        <div key={agent.agentId} className="border rounded-lg p-4">
                                            <div className="flex items-center justify-between mb-2">
                                                <div>
                                                    <p className="font-medium">{agent.agentName}</p>
                                                    <p className="text-xs text-muted-foreground capitalize">
                                                        {agent.agentType}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-sm font-medium">
                                                        {agent.conversationCount} conversations
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-2 gap-4 text-sm">
                                                <div>
                                                    <p className="text-muted-foreground">Avg Duration</p>
                                                    <p className="font-medium">{formatDuration(agent.avgDuration)}</p>
                                                </div>
                                                <div>
                                                    <p className="text-muted-foreground">Avg Messages</p>
                                                    <p className="font-medium">{agent.avgMessages}</p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Sentiment Analysis */}
            {analytics.bySentiment.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Sentiment Analysis</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {analytics.bySentiment.map((item) => {
                                const total = analytics.bySentiment.reduce((sum, s) => sum + s._count, 0)
                                const percentage = total > 0 ? ((item._count / total) * 100).toFixed(1) : '0'
                                const colors = {
                                    positive: 'bg-green-500',
                                    neutral: 'bg-gray-500',
                                    negative: 'bg-red-500'
                                }
                                return (
                                    <div key={item.sentiment}>
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-sm font-medium capitalize">{item.sentiment}</span>
                                            <span className="text-sm text-muted-foreground">
                                                {item._count} ({percentage}%)
                                            </span>
                                        </div>
                                        <div className="w-full bg-muted rounded-full h-2">
                                            <div
                                                className={`${colors[item.sentiment as keyof typeof colors]} h-2 rounded-full`}
                                                style={{ width: `${percentage}%` }}
                                            />
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
