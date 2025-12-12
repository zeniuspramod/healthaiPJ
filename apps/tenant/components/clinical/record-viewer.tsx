"use client"

import { useEffect, useState } from "react"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { FileText, Calendar, User } from "lucide-react"
import { format } from "date-fns"

interface MedicalRecord {
    id: string
    visitDate: string
    doctor: {
        firstName: string
        lastName: string
    }
    chiefComplaint: string
    diagnosis: string
    treatment: string
    notes: string
}

interface RecordViewerProps {
    patientId: string
}

export function RecordViewer({ patientId }: RecordViewerProps) {
    const [records, setRecords] = useState<MedicalRecord[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (patientId) {
            fetchRecords()
        }
    }, [patientId])

    const fetchRecords = async () => {
        try {
            const res = await fetch(`/api/clinical/records?patientId=${patientId}`)
            const data = await res.json()
            setRecords(data)
        } catch (error) {
            console.error("Failed to fetch medical records", error)
        } finally {
            setLoading(false)
        }
    }

    if (loading) {
        return <div>Loading records...</div>
    }

    return (
        <ScrollArea className="h-[600px] pr-4">
            <div className="space-y-6">
                {records.map((record) => (
                    <Card key={record.id}>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-2">
                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-sm font-medium">
                                        {format(new Date(record.visitDate), "PPP")}
                                    </span>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <User className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-sm text-muted-foreground">
                                        Dr. {record.doctor.firstName} {record.doctor.lastName}
                                    </span>
                                </div>
                            </div>
                            <CardTitle className="mt-2 text-lg">{record.diagnosis}</CardTitle>
                            <CardDescription>{record.chiefComplaint}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <h4 className="text-sm font-semibold mb-1">Treatment</h4>
                                <p className="text-sm text-muted-foreground">{record.treatment}</p>
                            </div>
                            {record.notes && (
                                <div>
                                    <h4 className="text-sm font-semibold mb-1">Notes</h4>
                                    <p className="text-sm text-muted-foreground">{record.notes}</p>
                                </div>
                            )}
                            <div className="flex items-center space-x-2 pt-2">
                                <Button variant="outline" size="sm">
                                    <FileText className="mr-2 h-4 w-4" />
                                    View Details
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                ))}
                {records.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                        No medical records found for this patient.
                    </div>
                )}
            </div>
        </ScrollArea>
    )
}
