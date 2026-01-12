import { Patient } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Activity, TrendingUp, AlertCircle, Calendar } from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"
import { Badge } from "@healthai/ui"

interface SymptomTrackerProps {
    patient: Patient
}

export function SymptomTracker({ patient }: SymptomTrackerProps) {
    const logs = (patient as any).symptomLogs || []

    return (
        <Card className="h-full">
            <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                    <Activity className="h-4 w-4 text-[#FF6B35]" />
                    Symptom Tracker
                </CardTitle>
            </CardHeader>
            <CardContent>
                {logs.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
                        <Activity className="h-8 w-8 mb-2 opacity-50" />
                        <p className="text-sm">No symptoms logged recently.</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {logs.slice(0, 5).map((log: any) => (
                            <div key={log.id} className="flex items-start gap-3 pb-3 border-b last:border-0 last:pb-0">
                                <div className={`
                  h-8 w-8 rounded-full flex items-center justify-center shrink-0
                  ${log.severity >= 7 ? 'bg-red-100 text-red-600' : log.severity >= 4 ? 'bg-orange-100 text-orange-600' : 'bg-green-100 text-green-600'}
                `}>
                                    <span className="font-bold text-sm">{log.severity}</span>
                                </div>
                                <div className="flex-1">
                                    <div className="flex items-center justify-between">
                                        <span className="font-medium text-sm">{log.symptom}</span>
                                        <span className="text-xs text-muted-foreground">{formatDate(new Date(log.onset))}</span>
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{log.notes || "No notes provided."}</p>
                                    {log.triggers && (
                                        <div className="flex gap-1 mt-2 flex-wrap">
                                            {log.triggers.split(',').map((trigger: string, i: number) => (
                                                <Badge key={i} variant="outline" className="text-[10px] h-5 px-1.5 bg-slate-50">
                                                    {trigger.trim()}
                                                </Badge>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
