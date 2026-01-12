"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Eye, Loader2, Calendar, User, Stethoscope, Activity } from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"

interface PatientHistoryProps {
    patientId: string
    currentVisitId: string
}

export function PatientHistory({ patientId, currentVisitId }: PatientHistoryProps) {
    const [visits, setVisits] = useState<any[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const res = await fetch(`/api/outpatient/visits?patientId=${patientId}`)
                if (res.ok) {
                    const data = await res.json()
                    // Filter out current visit and sort by date descending
                    const history = data
                        .filter((v: any) => v.id !== currentVisitId)
                        .sort((a: any, b: any) => new Date(b.visitDate).getTime() - new Date(a.visitDate).getTime())
                    setVisits(history)
                }
            } catch (error) {
                console.error("Failed to fetch history", error)
            } finally {
                setLoading(false)
            }
        }

        if (patientId) {
            fetchHistory()
        }
    }, [patientId, currentVisitId])

    if (loading) {
        return <div className="flex justify-center p-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
    }

    if (visits.length === 0) {
        return (
            <Card className="border-dashed">
                <CardContent className="p-12 text-center text-muted-foreground flex flex-col items-center gap-4">
                    <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
                        <Calendar className="h-6 w-6" />
                    </div>
                    <p>No previous visits found for this patient.</p>
                </CardContent>
            </Card>
        )
    }

    return (
        <div className="space-y-6">
            <div className="relative pl-8 border-l-2 border-muted space-y-8 py-2">
                {visits.map((visit, index) => (
                    <div key={visit.id} className="relative">
                        {/* Timeline Dot */}
                        <div className={cn(
                            "absolute -left-[41px] top-0 h-5 w-5 rounded-full border-4 border-background",
                            index === 0 ? "bg-primary" : "bg-muted-foreground"
                        )} />

                        <Card className="transition-all hover:shadow-md">
                            <CardHeader className="pb-2">
                                <div className="flex justify-between items-start">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <Badge variant="outline" className="font-normal">
                                                {new Date(visit.visitDate).toLocaleDateString(undefined, {
                                                    weekday: 'long',
                                                    year: 'numeric',
                                                    month: 'long',
                                                    day: 'numeric'
                                                })}
                                            </Badge>
                                            <Badge className={cn(
                                                "capitalize",
                                                visit.status === 'completed' ? "bg-green-500/15 text-green-700 hover:bg-green-500/25" : "bg-blue-500/15 text-blue-700 hover:bg-blue-500/25"
                                            )}>
                                                {visit.status}
                                            </Badge>
                                        </div>
                                        <CardTitle className="text-lg flex items-center gap-2">
                                            <span className="capitalize">{visit.visitType} Visit</span>
                                        </CardTitle>
                                    </div>
                                    <Link href={`/dashboard/clinical/outpatient/${visit.id}`}>
                                        <Button variant="outline" size="sm" className="gap-2">
                                            <Eye className="h-4 w-4" />
                                            View Details
                                        </Button>
                                    </Link>
                                </div>
                            </CardHeader>
                            <CardContent className="grid md:grid-cols-2 gap-4 text-sm">
                                <div className="space-y-3">
                                    <div className="flex items-start gap-2 text-muted-foreground">
                                        <User className="h-4 w-4 mt-0.5 text-primary" />
                                        <div>
                                            <span className="font-medium text-foreground">Doctor:</span>
                                            <div className="text-foreground">Dr. {visit.doctor?.firstName} {visit.doctor?.lastName}</div>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-2 text-muted-foreground">
                                        <Stethoscope className="h-4 w-4 mt-0.5 text-primary" />
                                        <div>
                                            <span className="font-medium text-foreground">Diagnosis:</span>
                                            <div className="text-foreground">{visit.diagnosis || "No diagnosis recorded"}</div>
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    <div className="flex items-start gap-2 text-muted-foreground">
                                        <Activity className="h-4 w-4 mt-0.5 text-primary" />
                                        <div>
                                            <span className="font-medium text-foreground">Chief Complaint:</span>
                                            <div className="text-foreground line-clamp-2">{visit.chiefComplaint || "Not recorded"}</div>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                ))}
            </div>
        </div>
    )
}
