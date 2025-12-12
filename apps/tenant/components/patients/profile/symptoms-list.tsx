"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Activity, Plus, List, LineChart as ChartIcon, Edit, Trash2 } from "lucide-react"
import { formatDateTime } from "@/lib/utils/date-utils"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SymptomAnalysisChart } from "@/components/patients/charts/symptom-analysis-chart"
import { LogSymptomDialog } from "@/components/patients/dialogs/log-symptom-dialog"
import { EditSymptomDialog } from "@/components/patients/dialogs/edit-symptom-dialog"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { toast } from "sonner"

interface SymptomLog {
    id: string
    symptom: string
    severity: number
    onset: Date | string
    duration?: string
    notes?: string
    triggers?: string
}

interface SymptomsListProps {
    symptomLogs: SymptomLog[]
    patientId?: string
    onRefresh?: () => void
}

export function SymptomsList({ symptomLogs, patientId, onRefresh }: SymptomsListProps) {
    const [showLogDialog, setShowLogDialog] = useState(false)
    const [showEditDialog, setShowEditDialog] = useState(false)
    const [showDeleteDialog, setShowDeleteDialog] = useState(false)
    const [selectedSymptom, setSelectedSymptom] = useState<SymptomLog | null>(null)
    const [deleting, setDeleting] = useState(false)

    const handleSuccess = () => {
        if (onRefresh) {
            onRefresh()
        }
    }

    const handleEdit = (symptom: SymptomLog) => {
        setSelectedSymptom(symptom)
        setShowEditDialog(true)
    }

    const handleDeleteClick = (symptom: SymptomLog) => {
        setSelectedSymptom(symptom)
        setShowDeleteDialog(true)
    }

    const handleDeleteConfirm = async () => {
        if (!selectedSymptom) return

        setDeleting(true)
        try {
            const response = await fetch(`/api/symptoms?id=${selectedSymptom.id}`, {
                method: "DELETE"
            })

            if (response.ok) {
                toast.success("Symptom deleted successfully")
                setShowDeleteDialog(false)
                setSelectedSymptom(null)
                handleSuccess()
            } else {
                toast.error("Failed to delete symptom")
            }
        } catch (error) {
            toast.error("Error deleting symptom")
        } finally {
            setDeleting(false)
        }
    }

    return (
        <>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-base font-medium">Symptom Tracker</CardTitle>
                    {patientId && (
                        <Button variant="outline" size="sm" onClick={() => setShowLogDialog(true)}>
                            <Plus className="h-4 w-4 mr-2" />
                            Log Symptom
                        </Button>
                    )}
                </CardHeader>
                <CardContent>
                    <Tabs defaultValue="list" className="w-full">
                        <TabsList className="grid w-full grid-cols-2 mb-4">
                            <TabsTrigger value="list">
                                <List className="h-4 w-4 mr-2" />
                                Recent Logs
                            </TabsTrigger>
                            <TabsTrigger value="analysis">
                                <ChartIcon className="h-4 w-4 mr-2" />
                                Analysis
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="list" className="space-y-4">
                            {symptomLogs.length > 0 ? (
                                <div className="space-y-4">
                                    {symptomLogs.map((log) => (
                                        <div key={log.id} className="flex items-start justify-between p-4 border rounded-lg bg-slate-50">
                                            <div className="flex items-start gap-4 flex-1">
                                                <div className="p-2 bg-white rounded-full border">
                                                    <Activity className="h-5 w-5 text-orange-500" />
                                                </div>
                                                <div className="flex-1">
                                                    <div className="font-medium">{log.symptom}</div>
                                                    <div className="text-sm text-muted-foreground">
                                                        Onset: {formatDateTime(new Date(log.onset))}
                                                    </div>
                                                    {log.duration && (
                                                        <div className="text-xs text-muted-foreground mt-1">
                                                            Duration: {log.duration}
                                                        </div>
                                                    )}
                                                    <div className="mt-2">
                                                        <Badge variant={
                                                            log.severity >= 7 ? 'destructive' :
                                                                log.severity >= 4 ? 'default' : 'secondary'
                                                        }>
                                                            Severity: {log.severity}/10
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </div>
                                            {patientId && (
                                                <div className="flex gap-2 ml-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => handleEdit(log)}
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => handleDeleteClick(log)}
                                                    >
                                                        <Trash2 className="h-4 w-4 text-destructive" />
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8 text-muted-foreground">
                                    <Activity className="h-12 w-12 mx-auto mb-3 opacity-20" />
                                    <p>No symptoms logged</p>
                                </div>
                            )}
                        </TabsContent>

                        <TabsContent value="analysis">
                            <SymptomAnalysisChart symptomLogs={symptomLogs} />
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>

            {patientId && (
                <>
                    <LogSymptomDialog
                        open={showLogDialog}
                        onOpenChange={setShowLogDialog}
                        patientId={patientId}
                        onSuccess={handleSuccess}
                    />
                    {selectedSymptom && (
                        <EditSymptomDialog
                            open={showEditDialog}
                            onOpenChange={setShowEditDialog}
                            symptom={selectedSymptom}
                            onSuccess={handleSuccess}
                        />
                    )}
                    <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Delete Symptom Log</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Are you sure you want to delete this symptom log for "{selectedSymptom?.symptom}"?
                                    This action cannot be undone.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                    onClick={handleDeleteConfirm}
                                    disabled={deleting}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                    {deleting ? "Deleting..." : "Delete"}
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </>
            )}
        </>
    )
}
