"use client"

import { useEffect, useState } from "react"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatDistanceToNow } from "date-fns"

interface TriageAssessment {
    id: string
    patient: {
        firstName: string
        lastName: string
        mrn: string
        dateOfBirth: string
        gender: string
    }
    triageLevel: number
    arrivalTime: string
    status: string
    chiefComplaint: string
}

export function TriageQueue() {
    const [queue, setQueue] = useState<TriageAssessment[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchQueue()
    }, [])

    const fetchQueue = async () => {
        try {
            const res = await fetch("/api/triage?status=waiting")
            const data = await res.json()
            setQueue(data)
        } catch (error) {
            console.error("Failed to fetch triage queue", error)
        } finally {
            setLoading(false)
        }
    }

    const getPriorityColor = (level: number) => {
        switch (level) {
            case 1:
                return "bg-red-500 hover:bg-red-600"
            case 2:
                return "bg-orange-500 hover:bg-orange-600"
            case 3:
                return "bg-yellow-500 hover:bg-yellow-600"
            case 4:
                return "bg-green-500 hover:bg-green-600"
            case 5:
                return "bg-blue-500 hover:bg-blue-600"
            default:
                return "bg-gray-500"
        }
    }

    if (loading) {
        return <div>Loading queue...</div>
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Triage Queue ({queue.length})</CardTitle>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Priority</TableHead>
                            <TableHead>Patient</TableHead>
                            <TableHead>MRN</TableHead>
                            <TableHead>Wait Time</TableHead>
                            <TableHead>Complaint</TableHead>
                            <TableHead>Action</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {queue.map((item) => (
                            <TableRow key={item.id}>
                                <TableCell>
                                    <Badge className={getPriorityColor(item.triageLevel)}>
                                        Level {item.triageLevel}
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    <div className="font-medium">
                                        {item.patient.firstName} {item.patient.lastName}
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                        {item.patient.gender}, {new Date().getFullYear() - new Date(item.patient.dateOfBirth).getFullYear()}y
                                    </div>
                                </TableCell>
                                <TableCell>{item.patient.mrn}</TableCell>
                                <TableCell>
                                    {formatDistanceToNow(new Date(item.arrivalTime), { addSuffix: true })}
                                </TableCell>
                                <TableCell className="max-w-[200px] truncate">
                                    {item.chiefComplaint}
                                </TableCell>
                                <TableCell>
                                    <Button size="sm" variant="outline">
                                        Process
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}
                        {queue.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                    No patients waiting in triage.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    )
}
