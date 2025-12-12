import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Activity, Moon, Cigarette, Wine, Apple, Brain } from "lucide-react"
import { EditLifestyleDialog } from "../patient-forms/edit-lifestyle-dialog"

interface LifestyleCardProps {
    patientId: string
    data: any
    onUpdate?: () => void
}

export function LifestyleCard({ patientId, data, onUpdate }: LifestyleCardProps) {
    const items = [
        { icon: Apple, label: "Diet", value: data?.dietaryHabits, color: "text-green-500", bg: "bg-green-50" },
        { icon: Activity, label: "Exercise", value: data?.exerciseFrequency, color: "text-blue-500", bg: "bg-blue-50" },
        { icon: Moon, label: "Sleep", value: data?.sleepDuration, color: "text-indigo-500", bg: "bg-indigo-50" },
        { icon: Cigarette, label: "Smoking", value: data?.smokingStatus, color: "text-gray-500", bg: "bg-gray-50" },
        { icon: Wine, label: "Alcohol", value: data?.alcoholConsumption, color: "text-purple-500", bg: "bg-purple-50" },
        { icon: Brain, label: "Stress", value: data?.stressLevel, color: "text-orange-500", bg: "bg-orange-50" },
    ]

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                    <Activity className="h-4 w-4 text-[#FF6B35]" />
                    Lifestyle Factors
                </CardTitle>
                <EditLifestyleDialog patientId={patientId} data={data} onSuccess={onUpdate} />
            </CardHeader>
            <CardContent className="pt-4">
                <div className="grid grid-cols-2 gap-4">
                    {items.map((item, idx) => (
                        <div key={idx} className="flex items-start gap-3 p-2 rounded-lg hover:bg-slate-50 transition-colors">
                            <div className={`h-8 w-8 rounded-full ${item.bg} flex items-center justify-center ${item.color} shrink-0`}>
                                <item.icon className="h-4 w-4" />
                            </div>
                            <div className="flex flex-col min-w-0">
                                <span className="text-xs text-muted-foreground">{item.label}</span>
                                <span className="text-sm font-medium truncate" title={item.value || "Not recorded"}>
                                    {item.value || "Not recorded"}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}

