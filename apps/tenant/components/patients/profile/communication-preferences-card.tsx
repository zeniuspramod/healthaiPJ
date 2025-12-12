"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MessageSquare, Phone, Mail, Globe, Clock, Edit } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

import { useState } from "react"
import { EditCommunicationDialog } from "@/components/patients/patient-forms/edit-communication-dialog"

interface CommunicationPreferencesCardProps {
    patient: any
    onRefresh?: () => void
}

export function CommunicationPreferencesCard({ patient, onRefresh }: CommunicationPreferencesCardProps) {
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)

    const preferences = [
        {
            icon: MessageSquare,
            label: "Preferred Method",
            value: patient.preferredCommunicationMethod || "Not specified",
            color: "text-blue-500",
            bg: "bg-blue-50"
        },
        {
            icon: Phone,
            label: "Communication Channel",
            value: patient.communicationChannel || "Phone",
            color: "text-green-500",
            bg: "bg-green-50"
        },
        {
            icon: Globe,
            label: "Primary Language",
            value: patient.primaryLanguage || "English",
            color: "text-purple-500",
            bg: "bg-purple-50"
        },
        {
            icon: Mail,
            label: "Email",
            value: patient.email,
            color: "text-orange-500",
            bg: "bg-orange-50"
        },
    ]

    return (
        <>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                        <MessageSquare className="h-4 w-4 text-[#FF6B35]" />
                        Communication Preferences
                    </CardTitle>
                    <Button variant="ghost" size="sm" onClick={() => setIsEditDialogOpen(true)}>
                        <Edit className="h-4 w-4" />
                    </Button>
                </CardHeader>
                <CardContent className="pt-4">
                    <div className="grid grid-cols-2 gap-4">
                        {preferences.map((pref, idx) => (
                            <div key={idx} className="flex items-start gap-3 p-2 rounded-lg hover:bg-slate-50 transition-colors">
                                <div className={`h-8 w-8 rounded-full ${pref.bg} flex items-center justify-center ${pref.color} shrink-0`}>
                                    <pref.icon className="h-4 w-4" />
                                </div>
                                <div className="flex flex-col min-w-0">
                                    <span className="text-xs text-muted-foreground">{pref.label}</span>
                                    <span className="text-sm font-medium truncate" title={pref.value}>
                                        {pref.value}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            <EditCommunicationDialog
                patient={patient}
                open={isEditDialogOpen}
                onOpenChange={setIsEditDialogOpen}
                onSuccess={() => {
                    if (onRefresh) onRefresh()
                }}
            />
        </>
    )
}
