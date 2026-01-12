"use client"

import { useEffect, useState } from "react"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { formatDistanceToNow } from "date-fns"

interface OutpatientVisit {
    id: string
    queueNumber: number
    patient: {
        firstName: string
        lastName: string
        mrn: string
        dateOfBirth: string
        gender: string
    }
    doctor: {
        firstName: string
        lastName: string
    }
    visitType: string
    checkInTime: string
    status: string
    chiefComplaint: string
}

export function OutpatientQueue() {
    const [queue, setQueue] = useState<OutpatientVisit[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchQueue()
    }, [])

    const fetchQueue = async () => {
        try {
            const res = await fetch("/api/outpatient/visits?status=waiting")
            const data = await res.json()
            setQueue(data)
        } catch (error) {
            console.error("Failed to fetch outpatient queue", error)
        } finally {
            setLoading(false)
        }
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case "waiting":
                return "bg-yellow-500"
            case "in-consultation":
                return "bg-green-500"
            case "completed":
                return "bg-blue-500"
            case "cancelled":
                return "bg-red-500"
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
                <CardTitle>Outpatient Queue ({queue.length})</CardTitle>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Queue #</TableHead>
                            <TableHead>Patient</TableHead>
                            <TableHead>Doctor</TableHead>
                            <TableHead>Wait Time</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Action</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {queue.map((item) => (
                            <TableRow key={item.id}>
                                <TableCell className="font-bold text-lg">
                                    {item.queueNumber}
                                </TableCell>
                                <TableCell>
                                    <div className="font-medium">
                                        {item.patient.firstName} {item.patient.lastName}
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                        {item.patient.mrn}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    Dr. {item.doctor.firstName} {item.doctor.lastName}
                                </TableCell>
                                <TableCell>
                                    {formatDistanceToNow(new Date(item.checkInTime), { addSuffix: true })}
                                </TableCell>
                                <TableCell className="capitalize">{item.visitType}</TableCell>
                                <TableCell>
                                    <Badge className={getStatusColor(item.status)}>
                                        {item.status}
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    <Button size="sm" variant="outline" asChild>
                                        <a href={`/dashboard/clinical/outpatient/${item.id}`}>
                                            Start Consult
                                        </a>
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}
                        {queue.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                    No patients waiting in queue.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    )
}
