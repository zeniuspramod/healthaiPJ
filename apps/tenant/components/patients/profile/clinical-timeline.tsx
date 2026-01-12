import { Patient } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Activity, Calendar, FileText, Stethoscope, Syringe, AlertCircle } from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"
import { Badge } from "@healthai/ui"

interface ClinicalTimelineProps {
    patient: Patient
}

export function ClinicalTimeline({ patient }: ClinicalTimelineProps) {
    // Combine different events into a single timeline
    const events = [
        ...((patient as any).medicalRecords || []).map((r: any) => ({
            id: r.id,
            date: new Date(r.visitDate),
            type: "visit",
            title: r.diagnosis,
            description: r.chiefComplaint,
            icon: Stethoscope,
            color: "text-blue-500",
            bg: "bg-blue-50"
        })),
        ...((patient as any).surgeries || []).map((s: any) => ({
            id: s.id,
            date: new Date(s.scheduledDate),
            type: "surgery",
            title: s.procedure,
            description: s.surgeryType,
            icon: Syringe,
            color: "text-red-500",
            bg: "bg-red-50"
        })),
        ...((patient as any).conditions || []).map((c: any) => ({
            id: c.id,
            date: c.diagnosedDate ? new Date(c.diagnosedDate) : new Date(c.createdAt),
            type: "condition",
            title: c.name,
            description: c.status,
            icon: AlertCircle,
            color: "text-orange-500",
            bg: "bg-orange-50"
        }))
    ].sort((a, b) => b.date.getTime() - a.date.getTime())

    if (events.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                        <Activity className="h-4 w-4 text-[#FF6B35]" />
                        Clinical Timeline
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col items-center justify-center py-6 text-center text-muted-foreground">
                        <Calendar className="h-8 w-8 mb-2 opacity-50" />
                        <p>No clinical history recorded.</p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                    <Activity className="h-4 w-4 text-[#FF6B35]" />
                    Clinical Timeline
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="relative pl-4 border-l-2 border-slate-100 space-y-6">
                    {events.slice(0, 5).map((event) => (
                        <div key={event.id} className="relative">
                            <div className={`absolute -left-[21px] top-0 h-3 w-3 rounded-full border-2 border-white ${event.bg.replace('bg-', 'bg-')}`} style={{ backgroundColor: 'var(--tw-bg-opacity)' }}></div>
                            <div className="flex flex-col gap-1">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-medium text-muted-foreground">{formatDate(event.date)}</span>
                                    <Badge variant="outline" className="text-[10px] capitalize">{event.type}</Badge>
                                </div>
                                <h4 className="text-sm font-semibold text-[#1E3A5F]">{event.title}</h4>
                                <p className="text-xs text-muted-foreground">{event.description}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}
