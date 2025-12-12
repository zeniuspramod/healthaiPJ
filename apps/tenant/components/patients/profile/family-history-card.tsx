"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, AlertCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Edit } from "lucide-react"

import { useState } from "react"
import { EditFamilyHistoryDialog } from "@/components/patients/patient-forms/edit-family-history-dialog"

interface FamilyHistoryCardProps {
    familyHistory: any
    patientId?: string
    onRefresh?: () => void
}

export function FamilyHistoryCard({ familyHistory, patientId, onRefresh }: FamilyHistoryCardProps) {
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
    const history = Array.isArray(familyHistory) ? familyHistory : []

    const getRelationshipColor = (relative: string) => {
        const rel = relative.toLowerCase()
        if (rel.includes('mother') || rel.includes('father') || rel.includes('parent')) {
            return "bg-blue-100 text-blue-800"
        }
        if (rel.includes('brother') || rel.includes('sister') || rel.includes('sibling')) {
            return "bg-green-100 text-green-800"
        }
        if (rel.includes('grand')) {
            return "bg-purple-100 text-purple-800"
        }
        return "bg-gray-100 text-gray-800"
    }

    return (
        <>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                        <Users className="h-4 w-4 text-[#FF6B35]" />
                        Family History
                    </CardTitle>
                    {patientId && (
                        <Button variant="ghost" size="sm" onClick={() => setIsEditDialogOpen(true)}>
                            <Edit className="h-4 w-4" />
                        </Button>
                    )}
                </CardHeader>
                <CardContent className="pt-4">
                    {history.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-6 text-center text-muted-foreground">
                            <AlertCircle className="h-8 w-8 mb-2 opacity-50" />
                            <p className="text-sm">No family history recorded</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {history.map((item: any, idx: number) => (
                                <div key={idx} className="flex items-start gap-3 p-3 rounded-lg border bg-slate-50/50 hover:bg-slate-100/50 transition-colors">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <Badge variant="outline" className={getRelationshipColor(item.relative)}>
                                                {item.relative}
                                            </Badge>
                                            <span className="font-medium text-sm">{item.condition}</span>
                                        </div>
                                        {item.notes && (
                                            <p className="text-xs text-muted-foreground mt-1">{item.notes}</p>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            {patientId && (
                <EditFamilyHistoryDialog
                    patientId={patientId}
                    initialData={history}
                    open={isEditDialogOpen}
                    onOpenChange={setIsEditDialogOpen}
                    onSuccess={() => {
                        if (onRefresh) onRefresh()
                    }}
                />
            )}
        </>
    )
}
