"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { ChevronDown, Bed, ShieldCheck, AlertTriangle } from "lucide-react"

interface BedManagementCardProps {
    patientId: string
    targetBedId?: string
    patientTags?: string[]
    onAssign?: () => void
}

export function BedManagementCard({ patientId, targetBedId, patientTags, onAssign }: BedManagementCardProps) {
    const [data, setData] = useState<any>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (patientId) {
            fetchBedRecommendation()
        }
    }, [patientId, targetBedId])

    const fetchBedRecommendation = async () => {
        try {
            setLoading(true)
            const res = await fetch("/api/ai/bed-allocation", {
                method: "POST",
                body: JSON.stringify({ patientId, targetBedId, patientTags }),
            })
            const result = await res.json()
            setData(result)
        } catch (error) {
            console.error("Failed to fetch bed recommendation", error)
        } finally {
            setLoading(false)
        }
    }

    if (loading) return null // Silent loading or skeleton

    if (!data) return null

    const { recommendation, rationale, riskLevel } = data
    const isAllowed = recommendation?.allowed

    return (
        <Card className={`w-full border-l-4 shadow-sm mb-4 ${isAllowed ? 'border-l-green-500' : 'border-l-red-500'}`}>
            <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="flex items-center gap-2 text-base">
                            🛏️ AI Bed Assignment Check
                        </CardTitle>
                    </div>
                    <Badge variant={isAllowed ? "outline" : "destructive"}>
                        {isAllowed ? "APPROVED" : "RESTRICTED"}
                    </Badge>
                </div>
            </CardHeader>

            <CardContent className="grid gap-2">
                <div className={`p-3 rounded-md border text-sm ${isAllowed ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
                    <div className="flex items-center gap-2 font-semibold mb-1">
                        {isAllowed ? <ShieldCheck className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                        {rationale?.summary}
                    </div>
                    {!isAllowed && (
                        <ul className="list-disc pl-5 mt-1 space-y-1">
                            {rationale?.factors?.map((factor: string, i: number) => (
                                <li key={i}>{factor}</li>
                            ))}
                        </ul>
                    )}
                </div>
            </CardContent>

            {isAllowed && (
                <CardFooter className="pt-0 pb-3">
                    <Button size="sm" className="w-full bg-green-600 hover:bg-green-700" onClick={onAssign}>
                        Confirm Assignment
                    </Button>
                </CardFooter>
            )}
        </Card>
    )
}
