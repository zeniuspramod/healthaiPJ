"use client"

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceArea } from 'recharts'
import { format } from 'date-fns'
import { VitalSign } from '@/lib/types'

interface VitalSignsChartProps {
    data: VitalSign[]
    metric: 'bloodPressure' | 'heartRate' | 'temperature' | 'weight' | 'oxygenSaturation'
}

export function VitalSignsChart({ data, metric }: VitalSignsChartProps) {
    // Sort data by date ascending for the chart
    const sortedData = [...data].sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime())

    const formatDate = (dateStr: Date | string) => {
        return format(new Date(dateStr), 'MMM d')
    }

    const renderChart = () => {
        switch (metric) {
            case 'bloodPressure':
                return (
                    <LineChart data={sortedData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="recordedAt" tickFormatter={formatDate} fontSize={12} />
                        <YAxis domain={[60, 180]} fontSize={12} />
                        <Tooltip
                            labelFormatter={(label) => format(new Date(label), 'MMM d, yyyy HH:mm')}
                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                        />
                        <Legend />
                        <Line type="monotone" dataKey="bloodPressureSystolic" name="Systolic" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                        <Line type="monotone" dataKey="bloodPressureDiastolic" name="Diastolic" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                    </LineChart>
                )
            case 'heartRate':
                return (
                    <LineChart data={sortedData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="recordedAt" tickFormatter={formatDate} fontSize={12} />
                        <YAxis domain={['auto', 'auto']} fontSize={12} />
                        <Tooltip
                            labelFormatter={(label) => format(new Date(label), 'MMM d, yyyy HH:mm')}
                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                        />
                        <Legend />
                        <Line type="monotone" dataKey="heartRate" name="Heart Rate (bpm)" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                    </LineChart>
                )
            case 'temperature':
                return (
                    <LineChart data={sortedData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="recordedAt" tickFormatter={formatDate} fontSize={12} />
                        <YAxis domain={['auto', 'auto']} fontSize={12} />
                        <Tooltip
                            labelFormatter={(label) => format(new Date(label), 'MMM d, yyyy HH:mm')}
                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                        />
                        <Legend />
                        <Line type="monotone" dataKey="temperature" name="Temperature (°C)" stroke="#f59e0b" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                    </LineChart>
                )
            case 'weight':
                return (
                    <LineChart data={sortedData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="recordedAt" tickFormatter={formatDate} fontSize={12} />
                        <YAxis domain={['auto', 'auto']} fontSize={12} />
                        <Tooltip
                            labelFormatter={(label) => format(new Date(label), 'MMM d, yyyy HH:mm')}
                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                        />
                        <Legend />
                        <Line type="monotone" dataKey="weight" name="Weight (kg)" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                    </LineChart>
                )
            case 'oxygenSaturation':
                return (
                    <LineChart data={sortedData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="recordedAt" tickFormatter={formatDate} fontSize={12} />
                        <YAxis domain={[80, 100]} fontSize={12} />
                        <Tooltip
                            labelFormatter={(label) => format(new Date(label), 'MMM d, yyyy HH:mm')}
                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                        />
                        <Legend />
                        <Line type="monotone" dataKey="oxygenSaturation" name="SpO2 (%)" stroke="#06b6d4" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                    </LineChart>
                )
            default:
                return null
        }
    }

    if (data.length === 0) {
        return (
            <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                No data available for chart
            </div>
        )
    }

    return (
        <ResponsiveContainer width="100%" height="100%">
            {renderChart() || <div />}
        </ResponsiveContainer>
    )
}
