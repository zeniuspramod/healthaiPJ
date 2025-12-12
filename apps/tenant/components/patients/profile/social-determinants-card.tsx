import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Home, Wallet, GraduationCap, Bus, Utensils } from "lucide-react"
import { EditSDOHDialog } from "../patient-forms/edit-sdoh-dialog"

interface SocialDeterminantsCardProps {
    patientId: string
    data: any
}

export function SocialDeterminantsCard({ patientId, data }: SocialDeterminantsCardProps) {
    const items = [
        { icon: Home, label: "Housing", value: data?.housingStatus, color: "text-blue-500", bg: "bg-blue-50" },
        { icon: Wallet, label: "Financial", value: data?.financialStability, color: "text-green-500", bg: "bg-green-50" },
        { icon: Bus, label: "Transport", value: data?.transportationAccess, color: "text-purple-500", bg: "bg-purple-50" },
        { icon: Utensils, label: "Food Security", value: data?.foodSecurity, color: "text-orange-500", bg: "bg-orange-50" },
        { icon: Users, label: "Social Support", value: data?.socialSupport, color: "text-pink-500", bg: "bg-pink-50" },
        { icon: GraduationCap, label: "Education", value: data?.educationLevel, color: "text-indigo-500", bg: "bg-indigo-50" },
    ]

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#FF6B35]" />
                    Social Determinants (SDOH)
                </CardTitle>
                <EditSDOHDialog patientId={patientId} data={data} />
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
