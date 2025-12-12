"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, TrendingDown, Activity, Calendar } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useEffect, useState } from "react"
import { format, formatDistanceToNow } from "date-fns"

interface LifestyleTrendsCardProps {
    patientId: string
    refreshTrigger?: number
}

interface LifestyleHistoryEntry {
    id: string
    recordedAt: string
    dietaryHabits?: string
    exerciseFrequency?: string
    sleepDuration?: string
    smokingStatus?: string
    alcoholConsumption?: string
    stressLevel?: string
    notes?: string
}

export function LifestyleTrendsCard({ patientId, refreshTrigger }: LifestyleTrendsCardProps) {
    const [history, setHistory] = useState<LifestyleHistoryEntry[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchHistory()
    }, [patientId, refreshTrigger])

    const fetchHistory = async () => {
        try {
            const response = await fetch(`/api/patients/${patientId}/lifestyle-history`)
            if (response.ok) {
                const data = await response.json()
                setHistory(data.data || [])
            }
        } catch (error) {
            console.error('Failed to fetch lifestyle history:', error)
        } finally {
            setLoading(false)
        }
    }

    const getChangeIndicator = (field: keyof LifestyleHistoryEntry, currentIndex: number) => {
        if (currentIndex >= history.length - 1) return null

        const current = history[currentIndex][field]
        const previous = history[currentIndex + 1][field]

        if (!current || !previous || current === previous) return null

        // Determine if change is positive
        const isPositive = isImprovementChange(field, previous as string, current as string)

        return isPositive ? (
            <TrendingUp className="h-3 w-3 text-green-500" />
        ) : (
            <TrendingDown className="h-3 w-3 text-red-500" />
        )
    }

    const isImprovementChange = (field: string, from: string, to: string): boolean => {
        // Define improvement logic for each field
        const improvements: Record<string, Record<string, number>> = {
            smokingStatus: { 'Never': 3, 'Former': 2, 'Current': 1 },
            exerciseFrequency: { 'Active': 4, 'Moderate': 3, 'Light': 2, 'Sedentary': 1 },
            alcoholConsumption: { 'None': 4, 'Occasional': 3, 'Moderate': 2, 'Heavy': 1 },
            stressLevel: { 'Low': 4, 'Moderate': 3, 'High': 2, 'Severe': 1 },
        }

        const scale = improvements[field]
        if (!scale) return false

        return (scale[to] || 0) > (scale[from] || 0)
    }

    const getCorrelationMessage = (entry: LifestyleHistoryEntry, index: number) => {
        if (index >= history.length - 1) return null

        const prev = history[index + 1]
        const messages: string[] = []

        // Check for smoking cessation
        if (prev.smokingStatus === 'Current' && entry.smokingStatus !== 'Current') {
            const timeAgo = formatDistanceToNow(new Date(entry.recordedAt))
            messages.push(`🎉 Quit smoking ${timeAgo} ago`)
        }

        // Check for exercise improvement
        if (prev.exerciseFrequency === 'Sedentary' && entry.exerciseFrequency !== 'Sedentary') {
            messages.push(`💪 Started exercising`)
        }

        // Check for stress reduction
        if (prev.stressLevel === 'High' || prev.stressLevel === 'Severe') {
            if (entry.stressLevel === 'Low' || entry.stressLevel === 'Moderate') {
                messages.push(`🧘 Stress levels improved`)
            }
        }

        return messages.length > 0 ? messages : null
    }

    if (loading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                        <Activity className="h-4 w-4 text-[#FF6B35]" />
                        Lifestyle Trends & Correlations
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">Loading...</p>
                </CardContent>
            </Card>
        )
    }

    if (history.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                        <Activity className="h-4 w-4 text-[#FF6B35]" />
                        Lifestyle Trends & Correlations
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">No lifestyle history available yet. Changes will be tracked automatically.</p>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                    <Activity className="h-4 w-4 text-[#FF6B35]" />
                    Lifestyle Trends & Correlations
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {/* Recent Changes */}
                    <div>
                        <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            Recent Changes
                        </h4>
                        <div className="space-y-2">
                            {history.slice(0, 5).map((entry, index) => {
                                const correlations = getCorrelationMessage(entry, index)

                                return (
                                    <div key={entry.id} className="p-3 rounded-lg border bg-slate-50/50">
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-xs text-muted-foreground">
                                                {format(new Date(entry.recordedAt), 'MMM dd, yyyy')}
                                            </span>
                                            <span className="text-xs text-muted-foreground">
                                                {formatDistanceToNow(new Date(entry.recordedAt), { addSuffix: true })}
                                            </span>
                                        </div>

                                        {/* Show correlations */}
                                        {correlations && (
                                            <div className="mb-2">
                                                {correlations.map((msg, i) => (
                                                    <Badge key={i} variant="outline" className="bg-green-50 text-green-700 border-green-200 mr-1">
                                                        {msg}
                                                    </Badge>
                                                ))}
                                            </div>
                                        )}

                                        {/* Show changes */}
                                        <div className="grid grid-cols-2 gap-2 text-xs">
                                            {entry.smokingStatus && (
                                                <div className="flex items-center gap-1">
                                                    {getChangeIndicator('smokingStatus', index)}
                                                    <span className="text-muted-foreground">Smoking:</span>
                                                    <span className="font-medium">{entry.smokingStatus}</span>
                                                </div>
                                            )}
                                            {entry.exerciseFrequency && (
                                                <div className="flex items-center gap-1">
                                                    {getChangeIndicator('exerciseFrequency', index)}
                                                    <span className="text-muted-foreground">Exercise:</span>
                                                    <span className="font-medium">{entry.exerciseFrequency}</span>
                                                </div>
                                            )}
                                            {entry.stressLevel && (
                                                <div className="flex items-center gap-1">
                                                    {getChangeIndicator('stressLevel', index)}
                                                    <span className="text-muted-foreground">Stress:</span>
                                                    <span className="font-medium">{entry.stressLevel}</span>
                                                </div>
                                            )}
                                        </div>

                                        {entry.notes && entry.notes !== "Lifestyle updated" && (
                                            <p className="text-xs text-muted-foreground mt-2 italic">{entry.notes}</p>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    {/* Summary */}
                    {history.length > 1 && (
                        <div className="pt-3 border-t">
                            <p className="text-xs text-muted-foreground">
                                Tracking {history.length} lifestyle entries
                            </p>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    )
}
