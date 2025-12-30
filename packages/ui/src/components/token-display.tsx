
import * as React from "react"
import { cn } from "../lib/utils"

interface TokenDisplayProps extends React.HTMLAttributes<HTMLDivElement> {
    token: string
    status?: "waiting" | "called" | "processing" | "completed"
    label?: string
    size?: "sm" | "md" | "lg"
}

export function TokenDisplay({
    token,
    status = "waiting",
    label = "Token Number",
    size = "lg",
    className,
    ...props
}: TokenDisplayProps) {
    const statusColors = {
        waiting: "bg-gray-100 text-gray-900",
        called: "bg-green-100 text-green-900 animate-pulse",
        processing: "bg-blue-100 text-blue-900",
        completed: "bg-gray-100 text-gray-500",
    }

    const sizeClasses = {
        sm: "text-2xl p-4",
        md: "text-4xl p-6",
        lg: "text-6xl p-8"
    }

    return (
        <div
            className={cn(
                "flex flex-col items-center justify-center rounded-lg border",
                statusColors[status],
                className
            )}
            {...props}
        >
            <span className="text-sm font-medium uppercase tracking-wider opacity-70 mb-2">
                {label}
            </span>
            <span className={cn("font-bold font-mono tracking-widest", sizeClasses[size])}>
                {token}
            </span>
        </div>
    )
}
