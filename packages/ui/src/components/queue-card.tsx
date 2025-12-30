
import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle } from "./card"
import { Badge } from "./badge"
import { Users, Clock } from "lucide-react"

interface QueueItem {
    tokenNumber: string
    patientName: string
    status: "waiting" | "in_progress" | "completed"
    waitTime?: string
}

interface QueueCardProps {
    title: string
    items: QueueItem[]
    currentProcessingToken?: string
}

export function QueueCard({ title, items, currentProcessingToken }: QueueCardProps) {
    return (
        <Card className="w-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                    {title}
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                {currentProcessingToken && (
                    <div className="mb-4 p-4 bg-primary/10 rounded-lg text-center">
                        <p className="text-sm font-medium text-muted-foreground">Now Serving</p>
                        <p className="text-4xl font-bold text-primary">{currentProcessingToken}</p>
                    </div>
                )}
                <div className="space-y-4">
                    {items.map((item, index) => (
                        <div key={index} className="flex items-center justify-between">
                            <div className="flex items-center space-x-4">
                                <div className="flex flex-col">
                                    <span className="text-sm font-medium leading-none">{item.tokenNumber}</span>
                                    <span className="text-xs text-muted-foreground">{item.patientName}</span>
                                </div>
                            </div>
                            <div className="flex items-center space-x-2">
                                {item.waitTime && (
                                    <span className="flex items-center text-xs text-muted-foreground">
                                        <Clock className="mr-1 h-3 w-3" />
                                        {item.waitTime}
                                    </span>
                                )}
                                <Badge variant={item.status === "in_progress" ? "default" : "secondary"}>
                                    {item.status.replace("_", " ")}
                                </Badge>
                            </div>
                        </div>
                    ))}
                    {items.length === 0 && (
                        <p className="text-sm text-muted-foreground text-center py-4">
                            Queue is empty
                        </p>
                    )}
                </div>
            </CardContent>
        </Card>
    )
}
