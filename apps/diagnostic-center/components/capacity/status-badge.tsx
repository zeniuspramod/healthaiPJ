"use client"

import { Badge } from "@healthai/ui"

interface StatusBadgeProps {
    block: any
}

export function StatusBadge({ block }: StatusBadgeProps) {
    if (!block.isActive) {
        return <Badge variant="secondary">Inactive</Badge>
    }

    if (block.status === "break") {
        return <Badge variant="outline" className="border-orange-500 text-orange-700">Break</Badge>
    }

    if (block.status === "blocked") {
        return <Badge variant="destructive">Blocked</Badge>
    }

    if (block.status === "maintenance") {
        return <Badge variant="outline" className="border-yellow-500 text-yellow-700">Maintenance</Badge>
    }

    return <Badge variant="default" className="bg-green-600">Available</Badge>
}
