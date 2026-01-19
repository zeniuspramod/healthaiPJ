import { Server as HTTPServer } from "http"
import { Server as SocketIOServer } from "socket.io"
import { getServerSession } from "next-auth"
import { authOptions } from "@/auth"
import { ServiceURLs } from "@healthai/config"

let io: SocketIOServer | null = null

export function initSocketServer(httpServer: HTTPServer) {
    if (io) {
        return io
    }

    io = new SocketIOServer(httpServer, {
        path: "/api/socket",
        cors: {
            origin: ServiceURLs.diagnostic.public,
            methods: ["GET", "POST"],
        },
    })

    io.on("connection", (socket) => {
        console.log("Client connected:", socket.id)

        // Join tenant-specific room
        socket.on("join-tenant", (tenantId: string) => {
            socket.join(`tenant:${tenantId}`)
            console.log(`Socket ${socket.id} joined tenant:${tenantId}`)
        })

        // Subscribe to specific queues
        socket.on("subscribe-queue", (queueType: string) => {
            socket.join(`queue:${queueType}`)
            console.log(`Socket ${socket.id} subscribed to queue:${queueType}`)
        })

        // Subscribe to notifications
        socket.on("subscribe-notifications", (userId: string) => {
            socket.join(`notifications:${userId}`)
            console.log(`Socket ${socket.id} subscribed to notifications:${userId}`)
        })

        socket.on("disconnect", () => {
            console.log("Client disconnected:", socket.id)
        })
    })

    return io
}

export function getSocketServer(): SocketIOServer | null {
    return io
}

// Helper functions to emit events
export function emitQueueUpdate(tenantId: string, queueData: any) {
    if (io) {
        io.to(`tenant:${tenantId}`).emit("queue-update", queueData)
    }
}

export function emitNotification(userId: string, notification: any) {
    if (io) {
        io.to(`notifications:${userId}`).emit("notification", notification)
    }
}

export function emitResultVerified(tenantId: string, resultData: any) {
    if (io) {
        io.to(`tenant:${tenantId}`).emit("result-verified", resultData)
    }
}

export function emitCriticalValue(tenantId: string, criticalData: any) {
    if (io) {
        io.to(`tenant:${tenantId}`).emit("critical-value", criticalData)
    }
}
