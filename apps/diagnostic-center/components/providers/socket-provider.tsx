
"use client"

import { createContext, useContext, useEffect, useState, ReactNode } from "react"
import { io, Socket } from "socket.io-client"

interface SocketContextType {
    socket: Socket | null
    connected: boolean
}

const SocketContext = createContext<SocketContextType>({
    socket: null,
    connected: false
})

export function SocketProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<any>(null)
    const [socket, setSocket] = useState<Socket | null>(null)
    const [connected, setConnected] = useState(false)

    // Fetch user data
    useEffect(() => {
        fetch('/api/auth/user')
            .then(res => res.json())
            .then(data => setUser(data.user))
            .catch(err => console.error('Failed to fetch user:', err))
    }, [])

    useEffect(() => {
        if (!user?.id) return

        // Connect to the socket server (Next.js server or standalone)
        // Adjust URL as needed. For Next.js with socket.io, often same origin.
        const socketInstance = io(process.env.NEXT_PUBLIC_SOCKET_URL || "", {
            path: "/api/socket/io",
            addTrailingSlash: false,
            auth: {
                token: user.id, // Or JWT
                tenantId: user.tenantId
            }
        })

        socketInstance.on("connect", () => {
            console.log("Socket connected")
            setConnected(true)
        })

        socketInstance.on("disconnect", () => {
            console.log("Socket disconnected")
            setConnected(false)
        })

        setSocket(socketInstance)

        return () => {
            socketInstance.disconnect()
        }
    }, [user?.id, user?.tenantId])

    return (
        <SocketContext.Provider value={{ socket, connected }}>
            {children}
        </SocketContext.Provider>
    )
}

export const useSocket = () => {
    return useContext(SocketContext)
}
