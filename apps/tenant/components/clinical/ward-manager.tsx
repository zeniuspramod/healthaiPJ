"use client"

import { useEffect, useState } from "react"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { User, Bed as BedIcon } from "lucide-react"

interface Bed {
    id: string
    bedNumber: string
    status: string
    dailyRate: number
}

interface Ward {
    id: string
    name: string
    type: string
    capacity: number
    occupiedBeds: number
    beds: Bed[]
}

export function WardManager() {
    const [wards, setWards] = useState<Ward[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchWards()
    }, [])

    const fetchWards = async () => {
        try {
            const res = await fetch("/api/inpatient/wards")
            const data = await res.json()
            setWards(data)
        } catch (error) {
            console.error("Failed to fetch wards", error)
        } finally {
            setLoading(false)
        }
    }

    const getBedColor = (status: string) => {
        switch (status) {
            case "available":
                return "bg-green-100 text-green-800 border-green-200 hover:bg-green-200"
            case "occupied":
                return "bg-red-100 text-red-800 border-red-200 hover:bg-red-200"
            case "maintenance":
                return "bg-yellow-100 text-yellow-800 border-yellow-200 hover:bg-yellow-200"
            case "reserved":
                return "bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200"
            default:
                return "bg-gray-100 text-gray-800 border-gray-200"
        }
    }

    if (loading) {
        return <div>Loading wards...</div>
    }

    return (
        <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {wards.map((ward) => (
                    <Card key={ward.id}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                {ward.name}
                            </CardTitle>
                            <BedIcon className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {ward.occupiedBeds} / {ward.capacity}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {Math.round((ward.occupiedBeds / ward.capacity) * 100)}% Occupancy
                            </p>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Ward Overview</CardTitle>
                    <CardDescription>Manage beds and patient assignments</CardDescription>
                </CardHeader>
                <CardContent>
                    <Tabs defaultValue={wards[0]?.id} className="w-full">
                        <TabsList className="w-full justify-start overflow-x-auto">
                            {wards.map((ward) => (
                                <TabsTrigger key={ward.id} value={ward.id}>
                                    {ward.name}
                                </TabsTrigger>
                            ))}
                        </TabsList>
                        {wards.map((ward) => (
                            <TabsContent key={ward.id} value={ward.id} className="mt-4">
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                                    {ward.beds.map((bed) => (
                                        <div
                                            key={bed.id}
                                            className={`p-4 rounded-lg border cursor-pointer transition-colors ${getBedColor(
                                                bed.status
                                            )}`}
                                        >
                                            <div className="flex justify-between items-start mb-2">
                                                <span className="font-bold">{bed.bedNumber}</span>
                                                {bed.status === "occupied" && (
                                                    <User className="h-4 w-4" />
                                                )}
                                            </div>
                                            <div className="text-xs capitalize">{bed.status}</div>
                                        </div>
                                    ))}
                                </div>
                            </TabsContent>
                        ))}
                    </Tabs>
                </CardContent>
            </Card>
        </div>
    )
}
