"use client"

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Activity, AlertCircle, CheckCircle2, Clock } from "lucide-react"

interface OperationTheater {
    id: string
    name: string
    status: "available" | "occupied" | "maintenance" | "cleaning"
    currentSurgery?: {
        procedure: string
        surgeonName: string
        startTime: string
        estimatedEndTime: string
    }
    nextSurgery?: {
        procedure: string
        startTime: string
    }
}

interface OTStatusBoardProps {
    theaters: OperationTheater[]
}

export function OTStatusBoard({ theaters }: OTStatusBoardProps) {
    const getStatusColor = (status: string) => {
        switch (status) {
            case "available":
                return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
            case "occupied":
                return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
            case "maintenance":
                return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300"
            case "cleaning":
                return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"
            default:
                return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300"
        }
    }

    const getStatusIcon = (status: string) => {
        switch (status) {
            case "available":
                return <CheckCircle2 className="h-4 w-4 text-green-600" />
            case "occupied":
                return <Activity className="h-4 w-4 text-red-600 animate-pulse" />
            case "maintenance":
                return <AlertCircle className="h-4 w-4 text-gray-600" />
            case "cleaning":
                return <Clock className="h-4 w-4 text-blue-600" />
            default:
                return null
        }
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>OT Status Board</CardTitle>
                <CardDescription>Real-time operation theater availability</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {theaters.map((ot) => (
                        <div
                            key={ot.id}
                            className="rounded-lg border bg-card text-card-foreground shadow-sm"
                        >
                            <div className="p-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <h4 className="font-semibold">{ot.name}</h4>
                                    <Badge
                                        variant="secondary"
                                        className={getStatusColor(ot.status)}
                                    >
                                        <span className="flex items-center gap-1">
                                            {getStatusIcon(ot.status)}
                                            <span className="capitalize">{ot.status}</span>
                                        </span>
                                    </Badge>
                                </div>

                                {ot.status === "occupied" && ot.currentSurgery && (
                                    <div className="space-y-2 rounded-md bg-red-50 p-2 dark:bg-red-900/20">
                                        <p className="text-xs font-medium text-red-800 dark:text-red-300">
                                            IN PROGRESS
                                        </p>
                                        <div className="space-y-1">
                                            <p className="text-sm font-medium">
                                                {ot.currentSurgery.procedure}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                Dr. {ot.currentSurgery.surgeonName}
                                            </p>
                                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                                <Clock className="h-3 w-3" />
                                                Ends approx. {ot.currentSurgery.estimatedEndTime}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {ot.status === "available" && ot.nextSurgery && (
                                    <div className="space-y-2 rounded-md bg-muted/50 p-2">
                                        <p className="text-xs font-medium text-muted-foreground">
                                            UP NEXT
                                        </p>
                                        <div className="space-y-1">
                                            <p className="text-sm font-medium">
                                                {ot.nextSurgery.procedure}
                                            </p>
                                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                                <Clock className="h-3 w-3" />
                                                Starts at {ot.nextSurgery.startTime}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {ot.status === "available" && !ot.nextSurgery && (
                                    <div className="flex h-20 items-center justify-center rounded-md bg-muted/20 border border-dashed">
                                        <p className="text-sm text-muted-foreground">
                                            No upcoming surgeries
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}
