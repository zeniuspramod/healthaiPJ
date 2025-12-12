"use client"

import { useState } from "react"
import { RecordViewer } from "@/components/clinical/record-viewer"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search } from "lucide-react"

export default function RecordsPage() {
    const [patientId, setPatientId] = useState("")
    const [searchQuery, setSearchQuery] = useState("")

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault()
        // In a real app, this would search for patients and let user select one.
        // For now, we assume the user enters a valid Patient ID.
        setPatientId(searchQuery)
    }

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">Medical Records</h2>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                <Card className="col-span-2">
                    <CardHeader>
                        <CardTitle>Patient Search</CardTitle>
                        <CardDescription>
                            Enter Patient ID to view records.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSearch} className="flex space-x-2">
                            <Input
                                placeholder="Patient ID..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                            <Button type="submit">
                                <Search className="h-4 w-4" />
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <Card className="col-span-5">
                    <CardHeader>
                        <CardTitle>Patient History</CardTitle>
                        <CardDescription>
                            {patientId ? `Viewing records for Patient ID: ${patientId}` : "Select a patient to view records"}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {patientId ? (
                            <RecordViewer patientId={patientId} />
                        ) : (
                            <div className="flex h-[400px] items-center justify-center text-muted-foreground">
                                No patient selected
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
