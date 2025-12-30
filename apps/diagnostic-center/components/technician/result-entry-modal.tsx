"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@healthai/ui"
import { Button, Input, Label, Badge } from "@healthai/ui"
import { Save, CheckCircle2, AlertTriangle, Loader2 } from "lucide-react"
import { toast } from "sonner"

interface TestParameter {
    id: string
    testName: string
    unit: string
    referenceRange: string
    criticalMin?: number
    criticalMax?: number
}

interface ResultEntryModalProps {
    trigger: React.ReactNode
    orderId: string
    orderNumber: string
    patientName: string
    tests: TestParameter[]
    onSuccess?: () => void
}

export function ResultEntryModal({ trigger, orderId, orderNumber, patientName, tests, onSuccess }: ResultEntryModalProps) {
    const [open, setOpen] = useState(false)
    const [step, setStep] = useState(1) // 1: Entry, 2: Review, 3: Success
    const [results, setResults] = useState<Record<string, string>>({})
    const [loading, setLoading] = useState(false)

    const handleSave = () => {
        // Validate all tests have values
        const missingResults = tests.filter(t => !results[t.id] || results[t.id].trim() === '')
        if (missingResults.length > 0) {
            toast.error('Please enter values for all tests')
            return
        }
        setStep(2)
    }

    const handleSubmit = async () => {
        setLoading(true)
        try {
            const resultsArray = tests.map(test => ({
                testName: test.testName,
                value: results[test.id],
                unit: test.unit,
                referenceRange: test.referenceRange,
                isCritical: isCritical(test, results[test.id])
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

    const isCritical = (param: TestParameter, value: string) => {
        const val = parseFloat(value)
        if (isNaN(val)) return false
        if (param.criticalMin !== undefined && val < param.criticalMin) return true
        if (param.criticalMax !== undefined && val > param.criticalMax) return true
        return false
    }

    const handleClose = () => {
        setOpen(false)
        setTimeout(() => {
            setStep(1)
            setResults({})
        }, 300)
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Enter Results</DialogTitle>
                    <p className="text-sm text-muted-foreground">
                        {orderNumber} - {patientName}
                    </p>
                </DialogHeader>

                <div className="py-4">
                    {step === 1 && (
                        <div className="space-y-6">
                            <div className="space-y-4">
                                {tests.map(param => {
                                    const value = results[param.id] || ""
                                    const critical = isCritical(param, value)

                                    return (
                                        <div key={param.id} className="space-y-2">
                                            <Label>{param.testName}</Label>
                                            <p className="text-xs text-muted-foreground">
                                                Reference: {param.referenceRange} {param.unit}
                                            </p>
                                            <div className="relative">
                                                <Input
                                                    type="number"
                                                    step="any"
                                                    value={value}
                                                    onChange={(e) => setResults({ ...results, [param.id]: e.target.value })}
                                                    className={critical ? "border-red-300 bg-red-50 pr-10" : ""}
                                                    placeholder={`Enter value in ${param.unit}`}
                                                />
                                                {critical && (
                                                    <AlertTriangle className="h-4 w-4 text-red-500 absolute right-3 top-3" title="Critical Value!" />
                                                )}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>

                            <Button className="w-full" onClick={handleSave}>
                                Review & Submit
                            </Button>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-4">
                            <h3 className="font-semibold">Review Results</h3>
                            <div className="bg-muted p-4 rounded-lg space-y-3 text-sm">
                                {tests.map(param => (
                                    <div key={param.id} className="flex justify-between items-center border-b border-white/50 last:border-0 pb-2 last:pb-0">
                                        <span className="font-medium">{param.testName}</span>
                                        <div className="flex items-center gap-2">
                                            <span className="font-semibold">{results[param.id]} {param.unit}</span>
                                            {isCritical(param, results[param.id]) && (
                                                <Badge variant="destructive" className="text-[10px]">Critical</Badge>
                                            )}
                                        </div>
                                    </div>
                                ))}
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
                    )}

                    {step === 3 && (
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
