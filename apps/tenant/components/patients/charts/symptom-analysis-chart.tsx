"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend, Tooltip } from 'recharts'
import { useState, useMemo } from "react"
import { format } from "date-fns"

interface SymptomLog {
    id: string
    symptom: string
    severity: number // 1-10
    onset: Date | string
    duration?: string
    notes?: string
}

interface SymptomAnalysisChartProps {
    symptomLogs: SymptomLog[]
}

export function SymptomAnalysisChart({ symptomLogs }: SymptomAnalysisChartProps) {
    const [timeRange, setTimeRange] = useState<string>("30d")

    // Process data for Radar Chart
    // We want to show average severity per symptom
    const chartData = useMemo(() => {
        if (!symptomLogs || symptomLogs.length === 0) return []

        const symptomMap = new Map<string, { totalSeverity: number, count: number, maxSeverity: number }>()

        symptomLogs.forEach(log => {
            const current = symptomMap.get(log.symptom) || { totalSeverity: 0, count: 0, maxSeverity: 0 }
            symptomMap.set(log.symptom, {
                totalSeverity: current.totalSeverity + log.severity,
                count: current.count + 1,
                maxSeverity: Math.max(current.maxSeverity, log.severity)
            })
        })

        return Array.from(symptomMap.entries()).map(([symptom, stats]) => ({
            symptom,
            avgSeverity: parseFloat((stats.totalSeverity / stats.count).toFixed(1)),
            maxSeverity: stats.maxSeverity,
            count: stats.count,
            fullMark: 10
        })).sort((a, b) => b.avgSeverity - a.avgSeverity).slice(0, 6) // Top 6 symptoms
    }, [symptomLogs])

    if (chartData.length === 0) {
        return (
            <Card className="h-full">
                <CardContent className="flex items-center justify-center h-full py-12 text-muted-foreground">
                    No symptom data available for analysis
                </CardContent>
            </Card>
        )
    }

    return (
        <Card className="h-full">
            <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-base font-medium">Symptom Severity Analysis</CardTitle>
                    <Select value={timeRange} onValueChange={setTimeRange}>
                        <SelectTrigger className="w-[150px] h-8">
                            <SelectValue placeholder="Time Range" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="7d">Last 7 Days</SelectItem>
                            <SelectItem value="30d">Last 30 Days</SelectItem>
                            <SelectItem value="90d">Last 3 Months</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </CardHeader>
            <CardContent>
                <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={chartData}>
                            <PolarGrid />
                            <PolarAngleAxis dataKey="symptom" />
                            <PolarRadiusAxis angle={30} domain={[0, 10]} />
                            <Radar
                                name="Average Severity"
                                dataKey="avgSeverity"
                                stroke="#8884d8"
                                fill="#8884d8"
                                fillOpacity={0.6}
                            />
                            <Radar
                                name="Max Severity"
                                dataKey="maxSeverity"
                                stroke="#82ca9d"
                                fill="#82ca9d"
                                fillOpacity={0.3}
                            />
                            <Legend />
                            <Tooltip
                                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                            />
                        </RadarChart>
                    </ResponsiveContainer>
                </div>
                <div className="text-xs text-center text-muted-foreground mt-2">
                    Comparing average vs maximum severity (Scale 1-10)
                </div>
            </CardContent>
        </Card>
    )
}
