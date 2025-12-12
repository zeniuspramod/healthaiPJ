import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Activity, Heart, Thermometer, Weight, Wind, Plus, LineChart as ChartIcon } from "lucide-react"
import { formatDateTime } from "@/lib/utils/date-utils"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { VitalSignsInput } from "./vital-signs-input"
import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { VitalSignsChart } from "@/components/patients/charts/vital-signs-chart"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface VitalSign {
    id: string
    bloodPressureSystolic?: number
    bloodPressureDiastolic?: number
    heartRate?: number
    temperature?: number
    weight?: number
    height?: number
    bmi?: number
    oxygenSaturation?: number
    painLevel?: number
    respiratoryRate?: number
    recordedAt: Date | string
    notes?: string
}

interface VitalSignsCardProps {
    patient: {
        id: string
        vitalSigns?: VitalSign[]
    }
    onRefresh?: () => void
}

export function VitalSignsCard({ patient, onRefresh }: VitalSignsCardProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [selectedMetric, setSelectedMetric] = useState<'bloodPressure' | 'heartRate' | 'temperature' | 'weight' | 'oxygenSaturation'>('bloodPressure')
    const latestVitals = patient.vitalSigns?.[0]
    const vitalSignsHistory = patient.vitalSigns || []

    return (
        <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-base font-medium">Vital Signs</CardTitle>
                <div className="flex items-center gap-2">
                    <Dialog open={isOpen} onOpenChange={setIsOpen}>
                        <DialogTrigger asChild>
                            <Button variant="outline" size="sm">
                                <Plus className="h-4 w-4 mr-2" />
                                Log Vitals
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[600px]">
                            <DialogHeader>
                                <DialogTitle>Record Vital Signs</DialogTitle>
                            </DialogHeader>
                            <VitalSignsInput
                                patientId={patient.id}
                                onSuccess={() => {
                                    setIsOpen(false)
                                    if (onRefresh) onRefresh()
                                }}
                            />
                        </DialogContent>
                    </Dialog>
                </div>
            </CardHeader>
            <CardContent>
                <Tabs defaultValue="latest" className="w-full">
                    <TabsList className="grid w-full grid-cols-2 mb-4">
                        <TabsTrigger value="latest">Latest Readings</TabsTrigger>
                        <TabsTrigger value="trends">Trends & History</TabsTrigger>
                    </TabsList>

                    <TabsContent value="latest">
                        {latestVitals ? (
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-2">
                                {/* Blood Pressure */}
                                <div className="flex flex-col space-y-1 p-3 bg-slate-50 rounded-lg">
                                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                                        <Activity className="h-3 w-3 text-blue-500" /> BP
                                    </span>
                                    <span className="font-semibold text-xl">
                                        {latestVitals.bloodPressureSystolic}/{latestVitals.bloodPressureDiastolic}
                                        <span className="text-xs font-normal text-muted-foreground ml-1">mmHg</span>
                                    </span>
                                </div>

                                {/* Heart Rate */}
                                <div className="flex flex-col space-y-1 p-3 bg-slate-50 rounded-lg">
                                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                                        <Heart className="h-3 w-3 text-red-500" /> Heart Rate
                                    </span>
                                    <span className="font-semibold text-xl">
                                        {latestVitals.heartRate}
                                        <span className="text-xs font-normal text-muted-foreground ml-1">bpm</span>
                                    </span>
                                </div>

                                {/* Temperature */}
                                <div className="flex flex-col space-y-1 p-3 bg-slate-50 rounded-lg">
                                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                                        <Thermometer className="h-3 w-3 text-orange-500" /> Temp
                                    </span>
                                    <span className="font-semibold text-xl">
                                        {latestVitals.temperature?.toFixed(2)}
                                        <span className="text-xs font-normal text-muted-foreground ml-1">°C</span>
                                    </span>
                                </div>

                                {/* Oxygen Saturation */}
                                <div className="flex flex-col space-y-1 p-3 bg-slate-50 rounded-lg">
                                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                                        <Wind className="h-3 w-3 text-cyan-500" /> SpO2
                                    </span>
                                    <span className="font-semibold text-xl">
                                        {latestVitals.oxygenSaturation}
                                        <span className="text-xs font-normal text-muted-foreground ml-1">%</span>
                                    </span>
                                </div>

                                {/* Weight */}
                                <div className="flex flex-col space-y-1 p-3 bg-slate-50 rounded-lg">
                                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                                        <Weight className="h-3 w-3 text-green-500" /> Weight
                                    </span>
                                    <span className="font-semibold text-xl">
                                        {latestVitals.weight?.toFixed(2)}
                                        <span className="text-xs font-normal text-muted-foreground ml-1">kg</span>
                                    </span>
                                </div>

                                {/* Respiratory Rate */}
                                <div className="flex flex-col space-y-1 p-3 bg-slate-50 rounded-lg">
                                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                                        <Activity className="h-3 w-3 text-purple-500" /> Resp. Rate
                                    </span>
                                    <span className="font-semibold text-xl">
                                        {latestVitals.respiratoryRate || "-"}
                                        <span className="text-xs font-normal text-muted-foreground ml-1">bpm</span>
                                    </span>
                                </div>

                                {/* Pain Level */}
                                <div className="flex flex-col space-y-1 p-3 bg-slate-50 rounded-lg">
                                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                                        <Activity className="h-3 w-3 text-red-400" /> Pain Level
                                    </span>
                                    <span className="font-semibold text-xl">
                                        {latestVitals.painLevel || "-"}
                                        <span className="text-xs font-normal text-muted-foreground ml-1">/10</span>
                                    </span>
                                </div>

                                {/* BMI */}
                                <div className="flex flex-col space-y-1 p-3 bg-slate-50 rounded-lg">
                                    <span className="text-xs text-muted-foreground">BMI</span>
                                    <span className="font-semibold text-xl">
                                        {latestVitals.bmi?.toFixed(1)}
                                    </span>
                                </div>

                                <div className="col-span-full pt-2 border-t mt-2">
                                    <p className="text-xs text-muted-foreground text-right">
                                        Recorded on {formatDateTime(new Date(latestVitals.recordedAt))}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
                                <Activity className="h-12 w-12 mb-3 opacity-20" />
                                <p className="text-sm">No vital signs recorded yet</p>
                                <Button variant="link" onClick={() => setIsOpen(true)} className="mt-2">
                                    Record first reading
                                </Button>
                            </div>
                        )}
                    </TabsContent>

                    <TabsContent value="trends" className="space-y-4">
                        <div className="flex justify-between items-center">
                            <h4 className="text-sm font-medium text-muted-foreground">Historical Trends</h4>
                            <Select value={selectedMetric} onValueChange={(v: any) => setSelectedMetric(v)}>
                                <SelectTrigger className="w-[180px] h-8">
                                    <SelectValue placeholder="Select Metric" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="bloodPressure">Blood Pressure</SelectItem>
                                    <SelectItem value="heartRate">Heart Rate</SelectItem>
                                    <SelectItem value="temperature">Temperature</SelectItem>
                                    <SelectItem value="oxygenSaturation">Oxygen Saturation</SelectItem>
                                    <SelectItem value="weight">Weight</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="h-[250px] w-full mt-4">
                            {vitalSignsHistory.length > 0 ? (
                                <VitalSignsChart data={vitalSignsHistory} metric={selectedMetric} />
                            ) : (
                                <div className="flex items-center justify-center h-full text-muted-foreground text-sm border rounded-md bg-slate-50">
                                    Not enough data for trends
                                </div>
                            )}
                        </div>
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    )
}
