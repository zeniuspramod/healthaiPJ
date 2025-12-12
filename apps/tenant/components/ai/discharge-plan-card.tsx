"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { ChevronDown, AlertTriangle, CheckCircle, Clock } from "lucide-react"
import { DeferModal } from "./defer-modal"

interface DischargePlanCardProps {
    patientId: string
}

export function DischargePlanCard({ patientId }: DischargePlanCardProps) {
    const [data, setData] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [isDeferOpen, setIsDeferOpen] = useState(false)
    const [status, setStatus] = useState<string | null>(null)

    useEffect(() => {
        fetchPlan()
    }, [patientId])

    const fetchPlan = async () => {
        try {
            setLoading(true)
            const res = await fetch("/api/ai/discharge", {
                method: "POST",
                body: JSON.stringify({ patientId }),
            })
            const result = await res.json()
            setData(result)
            setStatus(result.recommendation?.status || "PENDING")
        } catch (error) {
            console.error("Failed to fetch discharge plan", error)
        } finally {
            setLoading(false)
        }
    }

    const handleDefer = async (reason: string, duration: string, notes: string) => {
        // In a real app, we would call an API to update the decision
        console.log("Deferred:", { reason, duration, notes })
        setStatus("DEFERRED")
        // Optimistic update - ideally call API to log decision
    }

    if (loading) return <Card className="w-full animate-pulse h-64" />
    if (!data) return null

    const { recommendation, rationale, riskLevel, confidenceScore } = data

    return (
        <Card className="w-full border-l-4 border-l-blue-500 shadow-sm">
            <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="flex items-center gap-2">
                            🤖 AI Discharge Recommendation
                            {status === "DEFERRED" && <Badge variant="secondary">Paused</Badge>}
                        </CardTitle>
                        <CardDescription>
                            Confidence: {Math.round((confidenceScore || 0) * 100)}% | Model: {data.metadata?.agentVersion}
                        </CardDescription>
                    </div>
                    <Badge
                        variant={riskLevel === "high" || riskLevel === "critical" ? "destructive" : "outline"}
                        className="text-sm px-3 py-1"
                    >
                        {riskLevel?.toUpperCase()} RISK
                    </Badge>
                </div>
            </CardHeader>

            <CardContent className="grid gap-4">
                {/* Status Banner */}
                {status === "DEFERRED" ? (
                    <div className="bg-yellow-50 p-3 rounded-md border border-yellow-200 flex items-center gap-2 text-yellow-800">
                        <Clock className="h-4 w-4" />
                        <span className="text-sm font-medium">Planning deferred. AI monitoring active.</span>
                        <Button variant="link" size="sm" className="ml-auto" onClick={() => setStatus("ACTIVE")}>
                            Resume
                        </Button>
                    </div>
                ) : (
                    <>
                        {/* Recommendation Summary */}
                        <div className="bg-slate-50 p-4 rounded-md border">
                            <h4 className="font-semibold mb-2 flex items-center gap-2">
                                <CheckCircle className="h-4 w-4 text-green-600" />
                                Recommendation: {recommendation?.status}
                            </h4>
                            <p className="text-sm text-muted-foreground">{rationale?.summary}</p>
                        </div>

                        {/* Rationale Collapsible */}
                        <Collapsible>
                            <CollapsibleTrigger asChild>
                                <Button variant="ghost" size="sm" className="w-full flex justify-between">
                                    <span>💡 View Clinical Rationale & Factors</span>
                                    <ChevronDown className="h-4 w-4" />
                                </Button>
                            </CollapsibleTrigger>
                            <CollapsibleContent className="mt-2 space-y-2">
                                <div className="text-sm">
                                    <strong>Key Factors:</strong>
                                    <ul className="list-disc pl-5 mt-1 space-y-1 text-muted-foreground">
                                        {rationale?.factors?.map((factor: string, i: number) => (
                                            <li key={i}>{factor}</li>
                                        ))}
                                    </ul>
                                </div>
                                {rationale?.evidence?.length > 0 && (
                                    <div className="text-sm mt-2">
                                        <strong>Suggested Actions:</strong>
                                        <ul className="list-disc pl-5 mt-1 space-y-1 text-muted-foreground">
                                            {rationale?.evidence?.map((item: string, i: number) => (
                                                <li key={i}>{item}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </CollapsibleContent>
                        </Collapsible>
                    </>
                )}
            </CardContent>

            {status !== "DEFERRED" && (
                <CardFooter className="flex justify-between gap-2 border-t pt-4">
                    <div className="flex gap-2">
                        <Button variant="default" size="sm">✓ Accept Plan</Button>
                        <Button variant="outline" size="sm">✏️ Modify</Button>
                    </div>
                    <div className="flex gap-2">
                        <Button
                            variant="secondary"
                            size="sm"
                            className="text-yellow-700 bg-yellow-100 hover:bg-yellow-200"
                            onClick={() => setIsDeferOpen(true)}
                        >
                            ⏸️ Defer
                        </Button>
                        <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50">
                            ❌ Decline
                        </Button>
                    </div>
                </CardFooter>
            )}

            <DeferModal
                isOpen={isDeferOpen}
                onClose={() => setIsDeferOpen(false)}
                onConfirm={handleDefer}
            />
        </Card>
    )
}
