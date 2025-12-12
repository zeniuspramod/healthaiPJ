"use client"

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { format } from 'date-fns'
import { useState, useMemo } from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface LabResult {
    id: string
    resultDate: Date | string
    testName: string
    resultItems: {
        parameter: string
        value: string
        unit: string
        flag: string
    }[]
}

interface LabOrder {
    id: string
    orderDate: Date | string
    results: LabResult[]
}

interface LabResultsChartProps {
    labOrders: LabOrder[]
}

export function LabResultsChart({ labOrders }: LabResultsChartProps) {
    // Extract all unique parameters from results
    const allParameters = useMemo(() => {
        const params = new Set<string>()
        labOrders.forEach(order => {
            order.results.forEach(result => {
                result.resultItems.forEach(item => {
                    params.add(item.parameter)
                })
            })
        })
        return Array.from(params).sort()
    }, [labOrders])

    const [selectedParameter, setSelectedParameter] = useState<string>(allParameters[0] || '')

    // Prepare data for the chart based on selected parameter
    const chartData = useMemo(() => {
        if (!selectedParameter) return []

        const data: any[] = []
        labOrders.forEach(order => {
            order.results.forEach(result => {
                const item = result.resultItems.find(i => i.parameter === selectedParameter)
                if (item) {
                    // Try to parse value as number
                    const numValue = parseFloat(item.value)
                    if (!isNaN(numValue)) {
                        data.push({
                            date: new Date(result.resultDate),
                            value: numValue,
                            unit: item.unit,
                            flag: item.flag
                        })
                    }
                }
            })
        })

        return data.sort((a, b) => a.date.getTime() - b.date.getTime())
    }, [labOrders, selectedParameter])

    const formatDate = (date: Date) => format(date, 'MMM d')

    if (allParameters.length === 0) {
        return (
            <Card>
                <CardContent className="py-6 text-center text-muted-foreground">
                    No lab results available for charting
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-base font-medium">Lab Result Trends</CardTitle>
                    <Select value={selectedParameter} onValueChange={setSelectedParameter}>
                        <SelectTrigger className="w-[200px] h-8">
                            <SelectValue placeholder="Select Test Parameter" />
                        </SelectTrigger>
                        <SelectContent>
                            {allParameters.map(param => (
                                <SelectItem key={param} value={param}>{param}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </CardHeader>
            <CardContent>
                <div className="h-[300px] w-full mt-2">
                    {chartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis
                                    dataKey="date"
                                    tickFormatter={formatDate}
                                    fontSize={12}
                                />
                                <YAxis fontSize={12} />
                                <Tooltip
                                    labelFormatter={(label) => format(new Date(label), 'MMM d, yyyy')}
                                    formatter={(value: number) => [`${value} ${chartData[0]?.unit || ''}`, selectedParameter]}
                                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                />
                                <Legend />
                                <Line
                                    type="monotone"
                                    dataKey="value"
                                    name={selectedParameter}
                                    stroke="#3b82f6"
                                    strokeWidth={2}
                                    dot={{ r: 4 }}
                                    activeDot={{ r: 6 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="flex items-center justify-center h-full text-muted-foreground text-sm border rounded-md bg-slate-50">
                            No numeric data available for this parameter
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    )
}
