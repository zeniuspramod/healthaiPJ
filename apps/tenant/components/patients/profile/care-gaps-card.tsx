import { Patient } from "@/lib/types"
import { ReminderList } from "@/components/reminders/reminder-list"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertCircle, CheckCircle, Clock, Bell } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { formatDate } from "@/lib/utils/date-utils"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface CareGapsCardProps {
    patient: Patient
}

export function CareGapsCard({ patient }: CareGapsCardProps) {
    const gaps = patient.careGaps || []
    const reminders = patient.reminders || []

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-[#FF6B35]" />
                    Care Gaps & Reminders
                </CardTitle>
            </CardHeader>
            <CardContent>
                <Tabs defaultValue="gaps">
                    <TabsList className="grid w-full grid-cols-2 mb-4">
                        <TabsTrigger value="gaps">Care Gaps ({gaps.filter(g => g.status === 'open').length})</TabsTrigger>
                        <TabsTrigger value="reminders">Reminders ({reminders.filter(r => r.status === 'pending').length})</TabsTrigger>
                    </TabsList>

                    <TabsContent value="gaps" className="space-y-3">
                        {gaps.length === 0 ? (
                            <div className="text-center py-4 text-muted-foreground text-sm">No care gaps identified.</div>
                        ) : (
                            gaps.map((gap) => (
                                <div key={gap.id} className="flex items-start gap-3 p-2 rounded-lg border bg-orange-50/50 border-orange-100">
                                    <AlertCircle className="h-4 w-4 text-orange-500 mt-0.5" />
                                    <div className="flex-1">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-medium text-orange-900">{gap.title}</span>
                                            {gap.dueDate && (
                                                <span className="text-xs text-orange-600">Due: {formatDate(new Date(gap.dueDate))}</span>
                                            )}
                                        </div>
                                        <p className="text-xs text-orange-700 mt-1">{gap.description}</p>
                                    </div>
                                </div>
                            ))
                        )}
                    </TabsContent>

                    <TabsContent value="reminders" className="space-y-3">
                        <ReminderList patientId={patient.id} embedded={true} />
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    )
}
