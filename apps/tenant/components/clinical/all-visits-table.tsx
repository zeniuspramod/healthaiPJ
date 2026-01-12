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
import { format } from "date-fns"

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
    visitDate: string
    status: string
    chiefComplaint: string
}

export function AllVisitsTable() {
    const [visits, setVisits] = useState<OutpatientVisit[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchVisits()
    }, [])

    const fetchVisits = async () => {
        try {
            const res = await fetch("/api/outpatient/visits?date=all")
            const data = await res.json()
            setVisits(data)
        } catch (error) {
            console.error("Failed to fetch all visits", error)
        } finally {
            setLoading(false)
        }
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case "waiting":
                return "bg-yellow-500"
            case "in-consultation":
                return "bg-blue-500"
            case "completed":
                return "bg-green-500"
            case "cancelled":
                return "bg-red-500"
            default:
                return "bg-gray-500"
        }
    }

    if (loading) {
        return <div>Loading visits...</div>
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>All Visits ({visits.length})</CardTitle>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Queue #</TableHead>
                            <TableHead>Patient</TableHead>
                            <TableHead>Doctor</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Action</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {visits.map((item) => (
                            <TableRow key={item.id}>
                                <TableCell>
                                    {format(new Date(item.visitDate), "MMM d, yyyy")}
                                </TableCell>
                                <TableCell className="font-bold">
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
                                    Dr. {item.doctor?.firstName} {item.doctor?.lastName}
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
                                            View Details
                                        </a>
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}
                        {visits.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                    No visits found.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    )
}
