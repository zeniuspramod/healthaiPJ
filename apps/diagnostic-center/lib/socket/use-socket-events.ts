/**
 * Socket.IO Hooks
 * React hooks for subscribing to Socket.IO events
 */

'use client'

import { useEffect } from 'react'
import { useSocket } from '@/components/providers/socket-provider'
import type {
    QueueUpdatedEvent,
    QueueItemAddedEvent,
    QueueItemUpdatedEvent,
    QueueItemRemovedEvent,
    VerificationNewEvent,
    VerificationCompletedEvent,
    VerificationCriticalEvent,
    NotificationEvent,
    StatsUpdatedEvent
} from './socket-types'

/**
 * Hook to listen for queue updates
 */
export function useQueueUpdates(
    onUpdate?: (data: QueueUpdatedEvent) => void,
    onItemAdded?: (data: QueueItemAddedEvent) => void,
    onItemUpdated?: (data: QueueItemUpdatedEvent) => void,
    onItemRemoved?: (data: QueueItemRemovedEvent) => void
) {
    const { socket, connected } = useSocket()

    useEffect(() => {
        if (!socket || !connected) return

        if (onUpdate) {
            socket.on('queue:updated', onUpdate)
        }
        if (onItemAdded) {
            socket.on('queue:item:added', onItemAdded)
        }
        if (onItemUpdated) {
            socket.on('queue:item:updated', onItemUpdated)
        }
        if (onItemRemoved) {
            socket.on('queue:item:removed', onItemRemoved)
        }

        return () => {
            socket.off('queue:updated', onUpdate)
            socket.off('queue:item:added', onItemAdded)
            socket.off('queue:item:updated', onItemUpdated)
            socket.off('queue:item:removed', onItemRemoved)
        }
    }, [socket, connected, onUpdate, onItemAdded, onItemUpdated, onItemRemoved])

    return { connected }
}

/**
 * Hook to listen for verification queue updates
 */
export function useVerificationUpdates(
    onNew?: (data: VerificationNewEvent) => void,
    onCompleted?: (data: VerificationCompletedEvent) => void,
    onCritical?: (data: VerificationCriticalEvent) => void
) {
    const { socket, connected } = useSocket()

    useEffect(() => {
        if (!socket || !connected) return

        if (onNew) {
            socket.on('verification:new', onNew)
        }
        if (onCompleted) {
            socket.on('verification:completed', onCompleted)
        }
        if (onCritical) {
            socket.on('verification:critical', onCritical)
        }

        return () => {
            socket.off('verification:new', onNew)
            socket.off('verification:completed', onCompleted)
            socket.off('verification:critical', onCritical)
        }
    }, [socket, connected, onNew, onCompleted, onCritical])

    return { connected }
}

/**
 * Hook to listen for notifications
 */
export function useNotifications(
    onNotification?: (data: NotificationEvent) => void
) {
    const { socket, connected } = useSocket()

    useEffect(() => {
        if (!socket || !connected) return

        if (onNotification) {
            socket.on('notification', onNotification)
        }

        return () => {
            socket.off('notification', onNotification)
        }
    }, [socket, connected, onNotification])

    return { connected }
}

/**
 * Hook to listen for dashboard stats updates
 */
export function useStatsUpdates(
    onStatsUpdate?: (data: StatsUpdatedEvent) => void
) {
    const { socket, connected } = useSocket()

    useEffect(() => {
        if (!socket || !connected) return

        if (onStatsUpdate) {
            socket.on('stats:updated', onStatsUpdate)
        }

        return () => {
            socket.off('stats:updated', onStatsUpdate)
        }
    }, [socket, connected, onStatsUpdate])

    return { connected }
}
