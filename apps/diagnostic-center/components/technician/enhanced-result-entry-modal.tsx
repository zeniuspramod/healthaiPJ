"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@healthai/ui"
import { Button, Input, Label, Badge, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Save, CheckCircle2, AlertTriangle, Loader2, TrendingUp, TrendingDown } from "lucide-react"
import { toast } from "sonner"

interface TestParameter {
    id: string
    code: string
    name: string
    dataType: string
    unit: string | null
    minValue: number | null
    maxValue: number | null
    allowedValues: string[] | null
    groupName: string | null
    isMandatory: boolean
    isCritical: boolean
    referenceRanges: ReferenceRange[]
}

interface ReferenceRange {
    id: string
    ageMin: number | null
    ageMax: number | null
    gender: string | null
    minValue: number | null
    maxValue: number | null
    textValue: string | null
}

interface ResultValue {
    parameterId: string
    value: string
    flag: 'normal' | 'high' | 'low' | 'critical_high' | 'critical_low' | null
}

interface EnhancedResultEntryModalProps {
    trigger: React.ReactNode
    orderId: string
    orderNumber: string
    patientName: string
    patientAge: number
    patientGender: 'male' | 'female' | 'other'
    testIds: string[]
    onSuccess?: () => void
}

export function EnhancedResultEntryModal({
    trigger,
    orderId,
    orderNumber,
    patientName,
    patientAge,
    patientGender,
    testIds,
    onSuccess
}: EnhancedResultEntryModalProps) {
    const [open, setOpen] = useState(false)
    const [step, setStep] = useState(1) // 1: Entry, 2: Review, 3: Success
    const [parameters, setParameters] = useState<TestParameter[]>([])
    const [results, setResults] = useState<Record<string, ResultValue>>({})
    const [loading, setLoading] = useState(false)
    const [fetchingParams, setFetchingParams] = useState(false)

    // Fetch test parameters when dialog opens
    useEffect(() => {
        if (open && testIds.length > 0) {
            fetchTestParameters()
        }
    }, [open, testIds])

    const fetchTestParameters = async () => {
        setFetchingParams(true)
        try {
            const allParameters: TestParameter[] = []

            for (const testId of testIds) {
                const res = await fetch(`/api/tests/${testId}/parameters`)
                if (res.ok) {
                    const data = await res.json()
                    allParameters.push(...data.parameters)
                }
            }

            setParameters(allParameters)

            // Initialize results state
            const initialResults: Record<string, ResultValue> = {}
            allParameters.forEach(param => {
                initialResults[param.id] = {
                    parameterId: param.id,
                    value: '',
                    flag: null
                }
            })
            setResults(initialResults)
        } catch (error) {
            console.error('Error fetching parameters:', error)
            toast.error('Failed to load test parameters')
        } finally {
            setFetchingParams(false)
        }
    }

    const getApplicableRange = (param: TestParameter): ReferenceRange | null => {
        if (!param.referenceRanges || param.referenceRanges.length === 0) return null

        // Find the most specific matching range
        const matches = param.referenceRanges.filter(range => {
            const ageMatch = (range.ageMin === null || patientAge >= range.ageMin) &&
                (range.ageMax === null || patientAge <= range.ageMax)
            const genderMatch = range.gender === null || range.gender === patientGender
            return ageMatch && genderMatch
        })

        // Prefer gender-specific ranges
        const genderSpecific = matches.find(r => r.gender !== null)
        return genderSpecific || matches[0] || null
    }

    const calculateFlag = (param: TestParameter, value: string): ResultValue['flag'] => {
        if (!value || value.trim() === '') return null

        // For text/select data types, no flagging
        if (param.dataType === 'text' || param.dataType === 'select') return 'normal'

        const numValue = parseFloat(value)
        if (isNaN(numValue)) return null

        const range = getApplicableRange(param)
        if (!range) return 'normal'

        // Check critical thresholds first
        if (param.isCritical) {
            if (param.minValue !== null && numValue < param.minValue) return 'critical_low'
            if (param.maxValue !== null && numValue > param.maxValue) return 'critical_high'
        }

        // Check reference range
        if (range.minValue !== null && numValue < range.minValue) return 'low'
        if (range.maxValue !== null && numValue > range.maxValue) return 'high'

        return 'normal'
    }

    const handleValueChange = (parameterId: string, value: string) => {
        const param = parameters.find(p => p.id === parameterId)
        if (!param) return

        const flag = calculateFlag(param, value)
        setResults({
            ...results,
            [parameterId]: {
                parameterId,
                value,
                flag
            }
        })
    }

    const handleSave = () => {
        // Validate mandatory parameters
        const missingMandatory = parameters.filter(p =>
            p.isMandatory && (!results[p.id]?.value || results[p.id].value.trim() === '')
        )

        if (missingMandatory.length > 0) {
            toast.error(`Please enter values for: ${missingMandatory.map(p => p.name).join(', ')}`)
            return
        }

        setStep(2)
    }

    const handleSubmit = async () => {
        setLoading(true)
        try {
            const resultsArray = parameters.map(param => ({
                parameterId: param.id,
                testName: param.name,
                value: results[param.id]?.value || '',
                unit: param.unit || '',
                flag: results[param.id]?.flag || 'normal',
                isCritical: results[param.id]?.flag?.includes('critical') || false
            }))

            const res = await fetch('/api/results/entry', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    labOrderId: orderId,
                    results: resultsArray
                })
            })

            if (!res.ok) {
                const error = await res.text()
                throw new Error(error)
            }

            setStep(3)
            toast.success('Results submitted for verification')
            onSuccess?.()
        } catch (error: any) {
            console.error('Error submitting results:', error)
            toast.error('Failed to submit results: ' + error.message)
        } finally {
            setLoading(false)
        }
    }

    const handleClose = () => {
        setOpen(false)
        setTimeout(() => {
            setStep(1)
            setResults({})
            setParameters([])
        }, 300)
    }

    const renderParameterInput = (param: TestParameter) => {
        const result = results[param.id]
        const value = result?.value || ''
        const flag = result?.flag
        const range = getApplicableRange(param)

        const isCritical = flag?.includes('critical')
        const isAbnormal = flag === 'high' || flag === 'low'

        return (
            <div key={param.id} className="space-y-2">
                <div className="flex items-center justify-between">
                    <Label className="flex items-center gap-2">
                        {param.name}
                        {param.isMandatory && <span className="text-red-500">*</span>}
                        {param.isCritical && <Badge variant="outline" className="text-[10px]">Critical</Badge>}
                    </Label>
                    {flag && flag !== 'normal' && (
                        <Badge variant={isCritical ? "destructive" : "secondary"} className="text-[10px]">
                            {flag === 'high' && <><TrendingUp className="h-3 w-3 mr-1" />High</>}
                            {flag === 'low' && <><TrendingDown className="h-3 w-3 mr-1" />Low</>}
                            {flag === 'critical_high' && <><AlertTriangle className="h-3 w-3 mr-1" />Critical High</>}
                            {flag === 'critical_low' && <><AlertTriangle className="h-3 w-3 mr-1" />Critical Low</>}
                        </Badge>
                    )}
                </div>

                {range && (
                    <p className="text-xs text-muted-foreground">
                        Reference: {range.textValue || `${range.minValue || '—'} - ${range.maxValue || '—'}`} {param.unit || ''}
                    </p>
                )}

                <div className="relative">
                    {param.dataType === 'select' && param.allowedValues ? (
                        <Select value={value} onValueChange={(val) => handleValueChange(param.id, val)}>
                            <SelectTrigger className={isCritical ? "border-red-300 bg-red-50" : isAbnormal ? "border-yellow-300 bg-yellow-50" : ""}>
                                <SelectValue placeholder="Select value" />
                            </SelectTrigger>
                            <SelectContent>
                                {param.allowedValues.map(val => (
                                    <SelectItem key={val} value={val}>{val}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    ) : (
                        <Input
                            type={param.dataType === 'number' ? 'number' : 'text'}
                            step={param.dataType === 'number' ? 'any' : undefined}
                            value={value}
                            onChange={(e) => handleValueChange(param.id, e.target.value)}
                            className={isCritical ? "border-red-300 bg-red-50 pr-10" : isAbnormal ? "border-yellow-300 bg-yellow-50 pr-10" : ""}
                            placeholder={`Enter value${param.unit ? ` in ${param.unit}` : ''}`}
                        />
                    )}
                    {isCritical && (
                        <AlertTriangle className="h-4 w-4 text-red-500 absolute right-3 top-3" />
                    )}
                </div>
            </div>
        )
    }

    // Group parameters by groupName
    const groupedParams = parameters.reduce((acc, param) => {
        const group = param.groupName || 'General'
        if (!acc[group]) acc[group] = []
        acc[group].push(param)
        return acc
    }, {} as Record<string, TestParameter[]>)

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Enter Results</DialogTitle>
                    <p className="text-sm text-muted-foreground">
                        {orderNumber} - {patientName}
                    </p>
                </DialogHeader>

                <div className="py-4">
                    {fetchingParams ? (
                        <div className="flex items-center justify-center py-8">
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        </div>
                    ) : step === 1 ? (
                        <div className="space-y-6">
                            {Object.entries(groupedParams).map(([group, params]) => (
                                <div key={group} className="space-y-4">
                                    {Object.keys(groupedParams).length > 1 && (
                                        <h3 className="font-semibold text-sm text-muted-foreground border-b pb-2">
                                            {group}
                                        </h3>
                                    )}
                                    <div className="space-y-4">
                                        {params.map(renderParameterInput)}
                                    </div>
                                </div>
                            ))}

                            <Button className="w-full" onClick={handleSave}>
                                Review & Submit
                            </Button>
                        </div>
                    ) : step === 2 ? (
                        <div className="space-y-4">
                            <h3 className="font-semibold">Review Results</h3>
                            <div className="bg-muted p-4 rounded-lg space-y-3 text-sm">
                                {parameters.map(param => {
                                    const result = results[param.id]
                                    const isCritical = result?.flag?.includes('critical')
                                    const isAbnormal = result?.flag === 'high' || result?.flag === 'low'

                                    return (
                                        <div key={param.id} className="flex justify-between items-center border-b border-white/50 last:border-0 pb-2 last:pb-0">
                                            <span className="font-medium">{param.name}</span>
                                            <div className="flex items-center gap-2">
                                                <span className="font-semibold">{result?.value} {param.unit || ''}</span>
                                                {result?.flag && result.flag !== 'normal' && (
                                                    <Badge variant={isCritical ? "destructive" : "secondary"} className="text-[10px]">
                                                        {result.flag.replace('_', ' ').toUpperCase()}
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                            <div className="flex gap-3">
                                <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>Back</Button>
                                <Button className="flex-1" onClick={handleSubmit} disabled={loading}>
                                    {loading ? (
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    ) : (
                                        <Save className="mr-2 h-4 w-4" />
                                    )}
                                    Submit for Verification
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-6 text-center space-y-4">
                            <CheckCircle2 className="h-16 w-16 text-green-500" />
                            <h3 className="font-semibold text-lg">Results Submitted</h3>
                            <p className="text-muted-foreground w-3/4">Results have been sent for verification by the Pathologist.</p>
                            <Button className="w-full" onClick={handleClose}>Close</Button>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}
