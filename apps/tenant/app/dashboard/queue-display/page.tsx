"use client"

import { ProtectedRoute } from "@/components/protected-route"
import { QueueMonitor } from "@/components/queue/queue-monitor"

import { UserRole } from "@/lib/types"

export default function QueueDisplayPage() {
    return (
        <ProtectedRoute allowedRoles={["admin", "receptionist"] as UserRole[]}>
            <QueueMonitor />
        </ProtectedRoute>
    )
}
