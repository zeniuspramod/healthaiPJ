"use client"

import { useState, useEffect } from "react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@healthai/ui"
import { Button, Input, Label, Badge } from "@healthai/ui"
import { Plus, Edit, Trash2, GripVertical } from "lucide-react"
import { useToast } from "@healthai/ui"
import { ParameterFormDialog } from "./parameter-form-dialog"

interface Parameter {
    id?: string
    code: string
    name: string
    displayOrder: number
    dataType: 'numeric' | 'text' | 'boolean' | 'select'
    unit?: string
    minValue?: number
    maxValue?: number
    decimalPlaces?: number
    allowedValues?: string[]
    groupName?: string
    isMandatory: boolean
    isCritical: boolean
    referenceRanges?: any[]
}

interface ParametersTabProps {
    testId?: string
    onParametersChange?: (parameters: Parameter[]) => void
}

export function ParametersTab({ testId, onParametersChange }: ParametersTabProps) {
    const [parameters, setParameters] = useState<Parameter[]>([])
    const [loading, setLoading] = useState(false)
    const [editingParameter, setEditingParameter] = useState<Parameter | null>(null)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const { toast } = useToast()

    useEffect(() => {
        if (testId) {
            fetchParameters()
        }
    }, [testId])

    const fetchParameters = async () => {
        if (!testId) return

        setLoading(true)
        try {
            const res = await fetch(`/api/tests/${testId}/parameters`)
            if (res.ok) {
                const data = await res.json()
                setParameters(data)
            }
        } catch (error) {
            console.error('Error fetching parameters:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleAddParameter = () => {
        setEditingParameter({
            code: '',
            name: '',
            displayOrder: parameters.length,
            dataType: 'numeric',
            isMandatory: true,
            isCritical: false,
            decimalPlaces: 2
        })
        setIsDialogOpen(true)
    }

    const handleEditParameter = (param: Parameter) => {
        setEditingParameter(param)
        setIsDialogOpen(true)
    }

    const handleDeleteParameter = async (paramId: string) => {
        if (!confirm('Delete this parameter?')) return

        try {
            const res = await fetch(`/api/tests/${testId}/parameters/${paramId}`, {
                method: 'DELETE'
            })
            if (res.ok) {
                toast({ title: 'Parameter deleted' })
                fetchParameters()
            }
        } catch (error) {
            toast({ title: 'Error', description: 'Failed to delete parameter', variant: 'destructive' })
        }
    }

    const getDataTypeColor = (type: string) => {
        switch (type) {
            case 'numeric': return 'bg-blue-100 text-blue-700'
            case 'text': return 'bg-green-100 text-green-700'
            case 'boolean': return 'bg-purple-100 text-purple-700'
            case 'select': return 'bg-orange-100 text-orange-700'
            default: return 'bg-gray-100 text-gray-700'
        }
    }

    if (loading) {
        return <div className="flex items-center justify-center py-8 text-muted-foreground">Loading parameters...</div>
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                    Define parameters for this test. Add one parameter for simple tests, or multiple for complex tests like CBC.
                </p>
                <Button onClick={handleAddParameter} size="sm" className="gap-2">
                    <Plus className="h-4 w-4" />
                    Add Parameter
                </Button>
            </div>

            {parameters.length === 0 ? (
                <div className="border-2 border-dashed rounded-lg p-8 text-center">
                    <p className="text-muted-foreground mb-2">No parameters defined</p>
                    <p className="text-sm text-muted-foreground mb-4">
                        Add at least one parameter to define what values this test measures
                    </p>
                    <Button onClick={handleAddParameter} variant="outline" size="sm">
                        <Plus className="h-4 w-4 mr-2" />
                        Add First Parameter
                    </Button>
                </div>
            ) : (
                <div className="space-y-2">
                    {parameters.map((param, index) => (
                        <div
                            key={param.id || index}
                            className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted/30 transition-colors"
                        >
                            <GripVertical className="h-4 w-4 text-muted-foreground cursor-move" />

                            <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="font-medium">{param.name}</span>
                                    <Badge variant="outline" className="text-xs">{param.code}</Badge>
                                    <Badge className={`text-xs ${getDataTypeColor(param.dataType)}`}>
                                        {param.dataType}
                                    </Badge>
                                    {param.isCritical && (
                                        <Badge variant="destructive" className="text-xs">Critical</Badge>
                                    )}
                                </div>
                                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                    {param.unit && <span>Unit: {param.unit}</span>}
                                    {param.groupName && (
                                        <>
                                            <span>•</span>
                                            <span>Group: {param.groupName}</span>
                                        </>
                                    )}
                                    {param.referenceRanges && param.referenceRanges.length > 0 && (
                                        <>
                                            <span>•</span>
                                            <span>{param.referenceRanges.length} range(s)</span>
                                        </>
                                    )}
                                </div>
                            </div>

                            <div className="flex gap-1">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleEditParameter(param)}
                                >
                                    <Edit className="h-4 w-4" />
                                </Button>
                                {param.id && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => handleDeleteParameter(param.id!)}
                                    >
                                        <Trash2 className="h-4 w-4 text-destructive" />
                                    </Button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <ParameterFormDialog
                open={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                testId={testId || ''}
                parameter={editingParameter}
                onSave={() => {
                    fetchParameters()
                    setIsDialogOpen(false)
                    setEditingParameter(null)
                }}
            />
        </div>
    )
}
