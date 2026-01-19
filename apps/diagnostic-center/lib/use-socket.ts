"use client"

import { useEffect, useState } from "react"
import { io, Socket } from "socket.io-client"

interface User {
    id: string
    tenantId: string
    email: string
    role: string
}

let socket: Socket | null = null

export function useSocket() {
    const [user, setUser] = useState<User | null>(null)
    const [isConnected, setIsConnected] = useState(false)

    // Fetch user
    useEffect(() => {
        fetch('/api/auth/user')
            .then(res => res.json())
            .then(data => setUser(data.user))
            .catch(err => console.error('Failed to fetch user:', err))
    }, [])

    useEffect(() => {
        if (!user?.tenantId) return

        // Initialize socket connection
        if (!socket) {
            socket = io({
                path: "/api/socket",
                autoConnect: true,
            })

            socket.on("connect", () => {
                setIsConnected(true)

                // Join tenant room
                if (user?.tenantId) {
                    socket?.emit("join-tenant", user.tenantId)
                }
            })

            socket.on("disconnect", () => {
                setIsConnected(false)
            })
        }

        return () => {
            // Don't disconnect on unmount, keep connection alive
        }
    }, [user?.tenantId])

    return { socket, isConnected }
}

export function useQueueUpdates<T = unknown>(callback: (data: T) => void) {
    const { socket, isConnected } = useSocket()

    useEffect(() => {
        if (!socket || !isConnected) return

        socket.on("queue-update", callback)

        return () => {
            socket.off("queue-update", callback)
        }
    }, [socket, isConnected, callback])
}

export function useNotifications<T = unknown>(callback: (notification: T) => void) {
    const { socket, isConnected } = useSocket()
    const [user, setUser] = useState<User | null>(null)

    // Fetch user
    useEffect(() => {
        fetch('/api/auth/user')
            .then(res => res.json())
            .then(data => setUser(data.user))
            .catch(err => console.error('Failed to fetch user:', err))
    }, [])

    useEffect(() => {
        if (!socket || !isConnected || !user?.id) return

        socket.emit("subscribe-notifications", user.id)
        socket.on("notification", callback)

        return () => {
            socket.off("notification", callback)
        }
    }, [socket, isConnected, user?.id, callback])
}

export function useResultUpdates<T = unknown>(callback: (data: T) => void) {
    const { socket, isConnected } = useSocket()

    useEffect(() => {
        if (!socket || !isConnected) return

        socket.on("result-verified", callback)
        socket.on("critical-value", callback)

        return () => {
            socket.off("result-verified", callback)
            socket.off("critical-value", callback)
        }
    }, [socket, isConnected, callback])
}
