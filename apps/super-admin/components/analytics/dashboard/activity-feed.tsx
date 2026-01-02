'use client'

import { Card, CardContent } from '@healthai/ui'
import { Skeleton } from '@healthai/ui'
import { Badge } from '@healthai/ui'
import { formatDistanceToNow } from 'date-fns'

interface ActivityEvent {
    id: string
    type: string
    description: string
    adminName: string
    timestamp: string
    severity: 'info' | 'warning' | 'high'
}

interface ActivityFeedProps {
    events: ActivityEvent[]
    loading?: boolean
}

export function ActivityFeed({ events, loading }: ActivityFeedProps) {
    if (loading) {
        return (
            <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                ))}
            </div>
        )
    }

    if (!events || events.length === 0) {
        return (
            <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                No recent activity
            </div>
        )
    }

    const getSeverityColor = (severity: string) => {
        switch (severity) {
            case 'high':
                return 'bg-red-100 text-red-800'
            case 'warning':
                return 'bg-yellow-100 text-yellow-800'
            default:
                return 'bg-blue-100 text-blue-800'
        }
    }

    return (
        <div className="space-y-3 max-h-[400px] overflow-y-auto">
            {events.map((event) => (
                <div
                    key={event.id}
                    className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                            <Badge className={getSeverityColor(event.severity)}>
                                {event.severity}
                            </Badge>
                            <span className="text-sm font-medium text-gray-900 capitalize">
                                {event.description}
                            </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span>by {event.adminName}</span>
                            <span>•</span>
                            <span>{formatDistanceToNow(new Date(event.timestamp), { addSuffix: true })}</span>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    )
}
