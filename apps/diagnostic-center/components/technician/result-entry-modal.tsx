"use client"

import { useState, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@healthai/ui"
import { Button, Input, Label, Badge } from "@healthai/ui"
import { Save, CheckCircle2, AlertTriangle, Loader2, ChevronRight, ChevronLeft } from "lucide-react"
import { toast } from "sonner"

interface TestParameter {
    id: string
    testName: string
    name?: string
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

    // Pagination state
    const [currentTestIndex, setCurrentTestIndex] = useState(0)
    const [validationError, setValidationError] = useState<string | null>(null)

    // Group parameters by test name
    const groupedTests = useMemo(() => {
        const groups: Record<string, TestParameter[]> = {}
        tests.forEach(test => {
            const name = test.testName || 'Unknown Test'
            if (!groups[name]) groups[name] = []
            groups[name].push(test)
        })
        return groups
    }, [tests])

    const testNames = useMemo(() => Object.keys(groupedTests), [groupedTests])
    const currentTestName = testNames[currentTestIndex]
    const currentParameters = groupedTests[currentTestName] || []

    const isFirstPage = currentTestIndex === 0
    const isLastPage = currentTestIndex === testNames.length - 1

    const handleNext = () => {
        setValidationError(null)
        // Validate current page results
        const missingResults = currentParameters.filter(p => !results[p.id] || results[p.id].trim() === '')
        if (missingResults.length > 0) {
            const missingNames = missingResults.map(p => p.name || p.testName).slice(0, 3).join(", ")
            const message = `Please enter values for: ${missingNames}${missingResults.length > 3 ? '...' : ''}`
            setValidationError(message)
            toast.error(message)
            return
        }

        if (isLastPage) {
            setStep(2)
        } else {
            setCurrentTestIndex(prev => prev + 1)
        }
    }

    const handlePrevious = () => {
        setValidationError(null)
        if (isFirstPage) return
        setCurrentTestIndex(prev => prev - 1)
    }

    const handleSubmit = async () => {
        setLoading(true)
        try {
            const resultsArray = tests.map(test => ({
                testName: test.name || test.testName,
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
            setCurrentTestIndex(0)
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
                            {/* Progress Indicator */}
                            {testNames.length > 1 && (
                                <div className="flex items-center justify-between text-xs text-muted-foreground bg-muted px-3 py-2 rounded-md">
                                    <span>Test {currentTestIndex + 1} of {testNames.length}</span>
                                    <span className="font-semibold text-foreground">{currentTestName}</span>
                                </div>
                            )}

                            {/* Current Test Parameters */}
                            <div className="space-y-4">
                                {currentParameters.map(param => {
                                    const value = results[param.id] || ""
                                    const critical = isCritical(param, value)

                                    return (
                                        <div key={param.id} className="space-y-2">
                                            <Label>{param.name || param.testName}</Label>
                                            <p className="text-xs text-muted-foreground">
                                                Reference: {param.referenceRange} {param.unit}
                                            </p>
                                            <div className="relative">
                                                <Input
                                                    type="number"
                                                    step="any"
                                                    value={value}
                                                    onChange={(e) => {
                                                        setResults({ ...results, [param.id]: e.target.value })
                                                        if (validationError) setValidationError(null)
                                                    }}
                                                    className={critical ? "border-red-300 bg-red-50 pr-10" : ""}
                                                    placeholder={`Enter value in ${param.unit}`}
                                                    autoFocus={currentParameters.length === 1 || param === currentParameters[0]}
                                                />
                                                {critical && (
                                                    <AlertTriangle className="h-4 w-4 text-red-500 absolute right-3 top-3" title="Critical Value!" />
                                                )}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>

                            {validationError && (
                                <div className="p-3 text-sm text-red-600 bg-red-50 rounded-md border border-red-200 flex items-center gap-2">
                                    <AlertTriangle className="h-4 w-4" />
                                    {validationError}
                                </div>
                            )}

                            {/* Navigation Buttons */}
                            <div className="flex gap-3 pt-2">
                                <Button
                                    variant="outline"
                                    className="flex-1"
                                    onClick={handlePrevious}
                                    disabled={isFirstPage}
                                >
                                    <ChevronLeft className="mr-2 h-4 w-4" /> Previous
                                </Button>
                                <Button
                                    className="flex-1"
                                    onClick={handleNext}
                                >
                                    {isLastPage ? 'Review & Submit' : 'Next Test'}
                                    {!isLastPage && <ChevronRight className="ml-2 h-4 w-4" />}
                                </Button>
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-4">
                            <h3 className="font-semibold">Review Results</h3>

                            {/* Review grouped by test */}
                            <div className="bg-muted p-4 rounded-lg space-y-4 text-sm max-h-[60vh] overflow-y-auto">
                                {testNames.map(testName => (
                                    <div key={testName} className="space-y-2">
                                        <h4 className="font-semibold text-purple-700 border-b border-purple-200 pb-1">{testName}</h4>
                                        <div className="space-y-2 pl-2">
                                            {groupedTests[testName].map(param => (
                                                <div key={param.id} className="flex justify-between items-center">
                                                    <span className="text-muted-foreground">{param.name || param.testName}</span>
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-medium">{results[param.id]} {param.unit}</span>
                                                        {isCritical(param, results[param.id]) && (
                                                            <Badge variant="destructive" className="text-[10px]">Critical</Badge>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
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
