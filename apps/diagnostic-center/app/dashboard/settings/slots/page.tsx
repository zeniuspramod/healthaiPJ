"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button, Input, Label, Switch } from "@healthai/ui"
import { Calendar, Clock, Plus, Trash2 } from "lucide-react"
import { useToast } from "@healthai/ui"

interface SlotConfig {
    id: string
    serviceType: string
    workingHoursStart: string
    workingHoursEnd: string
    slotDuration: number
    breakTimes: Array<{ start: string; end: string }>
    maxBookingsPerSlot: number
    isActive: boolean
}

export default function SlotConfigPage() {
    const [configs, setConfigs] = useState<SlotConfig[]>([])
    const [loading, setLoading] = useState(true)
    const [editingConfig, setEditingConfig] = useState<SlotConfig | null>(null)
    const { toast } = useToast()

    const serviceTypes = [
        { value: "lab_test", label: "Lab Test Collection" },
        { value: "sonography", label: "Sonography" },
        { value: "xray", label: "X-Ray" },
        { value: "consultation", label: "Consultation" },
    ]

    useEffect(() => {
        fetchConfigs()
    }, [])

    const fetchConfigs = async () => {
        try {
            const res = await fetch("/api/slots/config")
            if (res.ok) {
                const data = await res.json()
                setConfigs(data)
            }
        } catch (error) {
            console.error("Failed to fetch slot configs", error)
        } finally {
            setLoading(false)
        }
    }

    const handleSave = async (config: SlotConfig) => {
        try {
            const url = config.id ? `/api/slots/config/${config.id}` : "/api/slots/config"
            const method = config.id ? "PUT" : "POST"

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(config),
            })

            if (res.ok) {
                toast({
                    title: "Success",
                    description: "Slot configuration saved successfully",
                })
                fetchConfigs()
                setEditingConfig(null)
            } else {
                throw new Error("Save failed")
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to save configuration",
                variant: "destructive",
            })
        }
    }

    const handleGenerateSlots = async (serviceType: string) => {
        try {
            const res = await fetch("/api/slots/generate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    serviceType,
                    startDate: new Date().toISOString(),
                    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
                }),
            })

            if (res.ok) {
                const data = await res.json()
                toast({
                    title: "Success",
                    description: `Generated ${data.count} slots for the next 30 days`,
                })
            } else {
                throw new Error("Generation failed")
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to generate slots",
                variant: "destructive",
            })
        }
    }

    return (
        <div className="space-y-6 p-8">
            <div>
                <h1 className="text-3xl font-bold text-foreground">Slot Configuration</h1>
                <p className="text-muted-foreground">Configure appointment slots for different services</p>
            </div>

            <div className="grid gap-6">
                {serviceTypes.map(({ value, label }) => {
                    const config = configs.find(c => c.serviceType === value)

                    return (
                        <Card key={value}>
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <CardTitle className="flex items-center gap-2">
                                        <Calendar className="h-5 w-5 text-primary" />
                                        {label}
                                    </CardTitle>
                                    {config && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleGenerateSlots(value)}
                                        >
                                            Generate Slots (30 days)
                                        </Button>
                                    )}
                                </div>
                            </CardHeader>
                            <CardContent>
                                {config ? (
                                    <div className="space-y-4">
                                        <div className="grid grid-cols-3 gap-4">
                                            <div>
                                                <Label className="text-xs text-muted-foreground">Working Hours</Label>
                                                <p className="font-medium">
                                                    {config.workingHoursStart} - {config.workingHoursEnd}
                                                </p>
                                            </div>
                                            <div>
                                                <Label className="text-xs text-muted-foreground">Slot Duration</Label>
                                                <p className="font-medium">{config.slotDuration} minutes</p>
                                            </div>
                                            <div>
                                                <Label className="text-xs text-muted-foreground">Max Bookings/Slot</Label>
                                                <p className="font-medium">{config.maxBookingsPerSlot}</p>
                                            </div>
                                        </div>

                                        {config.breakTimes.length > 0 && (
                                            <div>
                                                <Label className="text-xs text-muted-foreground">Break Times</Label>
                                                <div className="flex gap-2 mt-1">
                                                    {config.breakTimes.map((brk, idx) => (
                                                        <div key={idx} className="text-sm bg-muted px-2 py-1 rounded">
                                                            {brk.start} - {brk.end}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        <div className="flex gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setEditingConfig(config)}
                                            >
                                                Edit Configuration
                                            </Button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center py-8">
                                        <p className="text-muted-foreground mb-4">No configuration set for this service</p>
                                        <Button
                                            onClick={() => setEditingConfig({
                                                id: "",
                                                serviceType: value,
                                                workingHoursStart: "09:00",
                                                workingHoursEnd: "17:00",
                                                slotDuration: 30,
                                                breakTimes: [],
                                                maxBookingsPerSlot: 1,
                                                isActive: true,
                                            })}
                                        >
                                            Create Configuration
                                        </Button>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    )
                })}
            </div>

            {/* Edit Dialog would go here - simplified for now */}
            {editingConfig && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <Card className="w-full max-w-2xl">
                        <CardHeader>
                            <CardTitle>Configure {serviceTypes.find(s => s.value === editingConfig.serviceType)?.label}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Working Hours Start</Label>
                                    <Input
                                        type="time"
                                        value={editingConfig.workingHoursStart}
                                        onChange={(e) => setEditingConfig({ ...editingConfig, workingHoursStart: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Working Hours End</Label>
                                    <Input
                                        type="time"
                                        value={editingConfig.workingHoursEnd}
                                        onChange={(e) => setEditingConfig({ ...editingConfig, workingHoursEnd: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Slot Duration (minutes)</Label>
                                    <Input
                                        type="number"
                                        value={editingConfig.slotDuration}
                                        onChange={(e) => setEditingConfig({ ...editingConfig, slotDuration: parseInt(e.target.value) })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Max Bookings Per Slot</Label>
                                    <Input
                                        type="number"
                                        value={editingConfig.maxBookingsPerSlot}
                                        onChange={(e) => setEditingConfig({ ...editingConfig, maxBookingsPerSlot: parseInt(e.target.value) })}
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-between">
                                <Label>Active</Label>
                                <Switch
                                    checked={editingConfig.isActive}
                                    onCheckedChange={(checked) => setEditingConfig({ ...editingConfig, isActive: checked })}
                                />
                            </div>

                            <div className="flex gap-2 justify-end">
                                <Button variant="outline" onClick={() => setEditingConfig(null)}>
                                    Cancel
                                </Button>
                                <Button onClick={() => handleSave(editingConfig)}>
                                    Save Configuration
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    )
}
