
import * as React from "react"
import { Badge, BadgeProps } from "./badge"
import { cn } from "../lib/utils"

interface StatusBadgeProps extends BadgeProps {
    status: string
    statusType?: "order" | "payment" | "result"
}

export function StatusBadge({ status, statusType = "order", className, ...props }: StatusBadgeProps) {

    const getStatusColor = (status: string, type: string) => {
        const normalizedStatus = status.toLowerCase()

        if (type === "payment") {
            switch (normalizedStatus) {
                case "paid": return "bg-green-100 text-green-800 hover:bg-green-100"
                case "pending": return "bg-yellow-100 text-yellow-800 hover:bg-yellow-100"
                case "partial": return "bg-orange-100 text-orange-800 hover:bg-orange-100"
                default: return "bg-gray-100 text-gray-800"
            }
        }

        if (type === "result") {
            switch (normalizedStatus) {
                case "released": return "bg-green-100 text-green-800 hover:bg-green-100"
                case "verified": return "bg-blue-100 text-blue-800 hover:bg-blue-100"
                case "draft": return "bg-gray-100 text-gray-800 hover:bg-gray-100"
                case "critical": return "bg-red-100 text-red-800 hover:bg-red-100 animate-pulse"
                default: return "bg-gray-100 text-gray-800"
            }
        }

        // Order status default
        switch (normalizedStatus) {
            case "completed": return "bg-green-100 text-green-800 hover:bg-green-100"
            case "processing": return "bg-blue-100 text-blue-800 hover:bg-blue-100"
            case "collected": return "bg-purple-100 text-purple-800 hover:bg-purple-100"
            case "pending": return "bg-yellow-100 text-yellow-800 hover:bg-yellow-100"
            case "cancelled": return "bg-red-100 text-red-800 hover:bg-red-100"
            default: return "bg-gray-100 text-gray-800"
        }
    }

    return (
        <Badge
            variant="outline"
            className={cn("uppercase text-xs font-semibold border-0", getStatusColor(status, statusType), className)}
            {...props}
        >
            {status.replace(/_/g, " ")}
        </Badge>
    )
}
