"use client"

import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { LifestyleCard } from "./lifestyle-card"
import { LifestyleTrendsCard } from "./lifestyle-trends-card"

interface LifestyleManagerProps {
    patientId: string
    data: any
    onRefresh?: () => void
}

export function LifestyleManager({ patientId, data, onRefresh }: LifestyleManagerProps) {
    const [refreshTrigger, setRefreshTrigger] = useState(0)

    const handleUpdate = () => {
        setRefreshTrigger(prev => prev + 1)
        if (onRefresh) onRefresh()
    }

    return (
        <div className="space-y-4">
            <Tabs defaultValue="factors" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-4">
                    <TabsTrigger value="factors">Lifestyle Factors</TabsTrigger>
                    <TabsTrigger value="trends">Trends & Analysis</TabsTrigger>
                </TabsList>

                <TabsContent value="factors" className="mt-0">
                    <LifestyleCard
                        patientId={patientId}
                        data={data}
                        onUpdate={handleUpdate}
                    />
                </TabsContent>

                <TabsContent value="trends" className="mt-0">
                    <LifestyleTrendsCard
                        patientId={patientId}
                        refreshTrigger={refreshTrigger}
                    />
                </TabsContent>
            </Tabs>
        </div>
    )
}
