"use client"

import { useEffect, useState } from "react"
import { io, Socket } from "socket.io-client"
import { useSession } from "next-auth/react"

let socket: Socket | null = null

export function useSocket() {
    const { data: session } = useSession()
    const [isConnected, setIsConnected] = useState(false)

    useEffect(() => {
        if (!session?.user?.tenantId) return

        // Initialize socket connection
        if (!socket) {
            socket = io({
                path: "/api/socket",
                autoConnect: true,
            })

            socket.on("connect", () => {
                console.log("Socket connected")
                setIsConnected(true)

                // Join tenant room
                if (session?.user?.tenantId) {
                    socket?.emit("join-tenant", session.user.tenantId)
                }
            })

            socket.on("disconnect", () => {
                console.log("Socket disconnected")
                setIsConnected(false)
            })
        }

        return () => {
            // Don't disconnect on unmount, keep connection alive
        }
    }, [session?.user?.tenantId])

    return { socket, isConnected }
}

export function useQueueUpdates(callback: (data: any) => void) {
    const { socket, isConnected } = useSocket()

    useEffect(() => {
        if (!socket || !isConnected) return

        socket.on("queue-update", callback)

        return () => {
            socket.off("queue-update", callback)
        }
    }, [socket, isConnected, callback])
}

export function useNotifications(callback: (notification: any) => void) {
    const { socket, isConnected } = useSocket()
    const { data: session } = useSession()

    useEffect(() => {
        if (!socket || !isConnected || !session?.user?.id) return

        socket.emit("subscribe-notifications", session.user.id)
        socket.on("notification", callback)

        return () => {
            socket.off("notification", callback)
        }
    }, [socket, isConnected, session?.user?.id, callback])
}

export function useResultUpdates(callback: (data: any) => void) {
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
