
"use client"

import { createContext, useContext, useEffect, useState, ReactNode } from "react"
import { useSession } from "next-auth/react"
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
    const { data: session } = useSession()
    const [socket, setSocket] = useState<Socket | null>(null)
    const [connected, setConnected] = useState(false)

    useEffect(() => {
        if (!session?.user?.id) return

        // Connect to the socket server (Next.js server or standalone)
        // Adjust URL as needed. For Next.js with socket.io, often same origin.
        const socketInstance = io(process.env.NEXT_PUBLIC_SOCKET_URL || "", {
            path: "/api/socket/io",
            addTrailingSlash: false,
            auth: {
                token: session.user.id, // Or JWT
                tenantId: session.user.tenantId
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
    }, [session?.user?.id, session?.user?.tenantId])

    return (
        <SocketContext.Provider value={{ socket, connected }}>
            {children}
        </SocketContext.Provider>
    )
}

export const useSocket = () => {
    return useContext(SocketContext)
}
