"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { ChevronDown, AlertTriangle, CheckCircle, Activity, ShieldAlert } from "lucide-react"

interface EDTriageCardProps {
    patientId: string
    vitals?: any
    chiefComplaint?: string
    onAccept?: (level: number) => void
}

export function EDTriageCard({ patientId, vitals, chiefComplaint, onAccept }: EDTriageCardProps) {
    const [data, setData] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)

    useEffect(() => {
        if (patientId && vitals && chiefComplaint) {
            fetchTriageAssessment()
        }
    }, [patientId, vitals, chiefComplaint])

    const fetchTriageAssessment = async () => {
        try {
            setLoading(true)
            setError(false)
            const res = await fetch("/api/ai/triage", {
                method: "POST",
                body: JSON.stringify({ patientId, vitals, chiefComplaint }),
            })

            if (!res.ok) throw new Error("Failed to fetch triage")

            const result = await res.json()
            setData(result)
        } catch (error) {
            console.error("Failed to fetch triage assessment", error)
            setError(true)
        } finally {
            setLoading(false)
        }
    }

    if (loading) return (
        <Card className="w-full border-l-4 border-l-gray-300 shadow-sm animate-pulse">
            <CardContent className="p-6">
                <div className="flex items-center gap-2 text-muted-foreground">
                    <Activity className="h-4 w-4 animate-spin" />
                    <span>AI Analyzing Vitals & Complaint...</span>
                </div>
            </CardContent>
        </Card>
    )

    if (error || !data) return null

    const { recommendation, rationale, riskLevel, confidenceScore } = data
    const esiLevel = recommendation?.esiLevel

    const getESIColor = (level: number) => {
        switch (level) {
            case 1: return "bg-red-600 border-red-600 text-white"
            case 2: return "bg-orange-500 border-orange-500 text-white"
            case 3: return "bg-yellow-500 border-yellow-500 text-white"
            default: return "bg-green-500 border-green-500 text-white"
        }
    }

    return (
        <Card className="w-full border-l-4 border-l-orange-500 shadow-sm mb-6">
            <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="flex items-center gap-2 text-lg">
                            🚑 AI Triage Recommendation
                        </CardTitle>
                        <CardDescription>
                            Confidence: {Math.round((confidenceScore || 0) * 100)}% | Model: {data.metadata?.agentVersion}
                        </CardDescription>
                    </div>
                    <div className={`flex flex-col items-center justify-center h-12 w-12 rounded-full font-bold text-xl shadow-sm ${getESIColor(esiLevel)}`}>
                        {esiLevel}
                    </div>
                </div>
            </CardHeader>

            <CardContent className="grid gap-4">
                {/* Risk Banner */}
                {riskLevel === "critical" && (
                    <div className="bg-red-50 p-3 rounded-md border border-red-200 flex items-center gap-2 text-red-800 animate-pulse">
                        <ShieldAlert className="h-5 w-5" />
                        <span className="font-bold">CRITICAL SAFETY RULE TRIGGERED</span>
                    </div>
                )}

                {/* Rationale Summary */}
                <div className="bg-slate-50 p-4 rounded-md border">
                    <h4 className="font-semibold mb-2 text-sm">Clinical Rationale</h4>
                    <p className="text-sm text-muted-foreground">{rationale?.summary}</p>
                </div>

                {/* Collapsible Details */}
                <Collapsible>
                    <CollapsibleTrigger asChild>
                        <Button variant="ghost" size="sm" className="w-full flex justify-between">
                            <span>🔍 View Contributing Factors</span>
                            <ChevronDown className="h-4 w-4" />
                        </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-2 space-y-2">
                        <div className="text-sm">
                            <ul className="list-disc pl-5 mt-1 space-y-1 text-muted-foreground">
                                {rationale?.factors?.map((factor: string, i: number) => (
                                    <li key={i}>{factor}</li>
                                ))}
                            </ul>
                        </div>
                    </CollapsibleContent>
                </Collapsible>
            </CardContent>

            <CardFooter className="flex justify-end gap-2 border-t pt-4">
                <Button variant="outline" size="sm">Override</Button>
                <Button
                    variant="default"
                    size="sm"
                    className="bg-orange-600 hover:bg-orange-700"
                    onClick={() => onAccept && onAccept(esiLevel)}
                >
                    Accept ESI {esiLevel}
                </Button>
            </CardFooter>
        </Card>
    )
}
