import { Patient } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Map, CheckCircle, Circle, ArrowRight, Flag } from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"

interface PatientJourneyMapProps {
    patient: Patient
}

export function PatientJourneyMap({ patient }: PatientJourneyMapProps) {
    const stages = (patient as any).journeyStages || []

    if (stages.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                        <Map className="h-4 w-4 text-[#FF6B35]" />
                        Patient Journey
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col items-center justify-center py-6 text-center text-muted-foreground">
                        <Flag className="h-8 w-8 mb-2 opacity-50" />
                        <p>No journey stages defined.</p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    // Sort stages by date
    const sortedStages = [...stages].sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                    <Map className="h-4 w-4 text-[#FF6B35]" />
                    Patient Journey
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="relative flex items-center justify-between w-full overflow-x-auto pb-4">
                    {/* Connecting Line */}
                    <div className="absolute top-4 left-0 w-full h-0.5 bg-slate-200 -z-10"></div>

                    {sortedStages.map((stage: any, idx: number) => {
                        const isActive = stage.status === 'active'
                        const isCompleted = stage.status === 'completed'

                        return (
                            <div key={stage.id} className="flex flex-col items-center min-w-[100px] px-2">
                                <div className={`
                  h-8 w-8 rounded-full flex items-center justify-center border-4 border-white shadow-sm z-10
                  ${isCompleted ? 'bg-green-500 text-white' : isActive ? 'bg-[#FF6B35] text-white' : 'bg-slate-200 text-slate-400'}
                `}>
                                    {isCompleted ? <CheckCircle className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                                </div>
                                <div className="text-center mt-2">
                                    <span className={`text-xs font-semibold block ${isActive ? 'text-[#FF6B35]' : 'text-slate-600'}`}>
                                        {stage.stage}
                                    </span>
                                    <span className="text-[10px] text-muted-foreground block">
                                        {formatDate(new Date(stage.startDate))}
                                    </span>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </CardContent>
        </Card>
    )
}
