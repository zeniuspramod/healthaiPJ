"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Badge } from "@healthai/ui"
import { CreateHomeCollectionSlotsDialog } from "@/components/capacity/create-home-collection-slots-dialog"
import { Calendar, Plus, MapPin } from "lucide-react"

interface HomeCollectionSlot {
    id: string
    date: string
    timeWindow: string
    areaName: string
    areaCode: string
    maxCollections: number
    bookedCount: number
    isActive: boolean
}

export function HomeCollectionTab() {
    const [slots, setSlots] = useState<HomeCollectionSlot[]>([])
    const [loading, setLoading] = useState(true)
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
    const [areas, setAreas] = useState<any[]>([])
    const [selectedArea, setSelectedArea] = useState<string>("all")

    useEffect(() => {
        fetchAreas()
    }, [])

    useEffect(() => {
        fetchSlots()
    }, [selectedDate, selectedArea])

    const fetchAreas = async () => {
        try {
            const res = await fetch('/api/serviceable-areas')
            if (res.ok) {
                const data = await res.json()
                setAreas(data.filter((a: any) => a.isActive))
            }
        } catch (error) {
            console.error("Error fetching areas:", error)
        }
    }

    const fetchSlots = async () => {
        setLoading(true)
        try {
            const params = new URLSearchParams()
            if (selectedDate) params.append('date', selectedDate)
            if (selectedArea && selectedArea !== 'all') {
                const area = areas.find((a) => a.id === selectedArea)
                if (area) params.append('pincode', area.pincode)
            }

            const res = await fetch(`/api/home-collection/slots?${params.toString()}`)
            if (res.ok) {
                const data = await res.json()
                setSlots(data)
            }
        } catch (error) {
            console.error("Error fetching slots:", error)
        } finally {
            setLoading(false)
        }
    }

    const handleSuccess = () => {
        fetchSlots()
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div></div> {/* Spacer */}
                <CreateHomeCollectionSlotsDialog onSuccess={handleSuccess}>
                    <Button>
                        <Plus className="mr-2 h-4 w-4" />
                        Create Slots
                    </Button>
                </CreateHomeCollectionSlotsDialog>
            </div>

            <Card className="p-6">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-semibold">Home Collection Slots</h2>
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2">
                            <Label className="whitespace-nowrap">Date:</Label>
                            <Input
                                type="date"
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                                className="w-auto"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <Label className="whitespace-nowrap">Area:</Label>
                            <Select value={selectedArea} onValueChange={setSelectedArea}>
                                <SelectTrigger className="w-[180px]">
                                    <SelectValue placeholder="All Areas" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Areas</SelectItem>
                                    {areas.map((area) => (
                                        <SelectItem key={area.id} value={area.id}>
                                            {area.areaName}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                {loading ? (
                    <p className="text-muted-foreground text-center py-8">Loading slots...</p>
                ) : slots.length === 0 ? (
                    <div className="text-center py-12">
                        <MapPin className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                        <p className="text-muted-foreground">No slots found for selected criteria</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b">
                                    <th className="text-left py-3 px-4">Time Window</th>
                                    <th className="text-left py-3 px-4">Area</th>
                                    <th className="text-left py-3 px-4">Pincode</th>
                                    <th className="text-right py-3 px-4">Capacity</th>
                                    <th className="text-center py-3 px-4">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {slots.map((slot) => {
                                    const percent = Math.round((slot.bookedCount / slot.maxCollections) * 100)
                                    return (
                                        <tr key={slot.id} className="border-b hover:bg-muted/50">
                                            <td className="py-3 px-4 font-medium">{slot.timeWindow}</td>
                                            <td className="py-3 px-4">{slot.areaName}</td>
                                            <td className="py-3 px-4 font-mono text-sm">{slot.areaCode}</td>
                                            <td className="py-3 px-4 text-right">
                                                <span className="font-semibold">
                                                    {slot.bookedCount}/{slot.maxCollections}
                                                </span>
                                                <span className="text-xs text-muted-foreground ml-2">
                                                    ({percent}%)
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 text-center">
                                                <Badge variant={slot.isActive ? (slot.bookedCount >= slot.maxCollections ? "secondary" : "default") : "destructive"}>
                                                    {slot.isActive ? (slot.bookedCount >= slot.maxCollections ? "Full" : "Available") : "Inactive"}
                                                </Badge>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>
        </div>
    )
}
