"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Video, Play, Calendar, Clock, User, Loader2 } from "lucide-react"
import { formatDate, formatTime } from "@/lib/utils/date-utils"

interface TelehealthRecording {
    id: string
    appointmentDate: Date
    duration: number
    reasonForVisit: string
    doctor: {
        id: string
        name: string
    }
    session: {
        id?: string
        recordingUrl?: string | null
        startTime?: Date | null
        endTime?: Date | null
        actualDuration?: number | null
    }
}

interface TelehealthRecordingsCardProps {
    patientId: string
}

export function TelehealthRecordingsCard({ patientId }: TelehealthRecordingsCardProps) {
    const [recordings, setRecordings] = useState<TelehealthRecording[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        fetchRecordings()
    }, [patientId])

    const fetchRecordings = async () => {
        try {
            setIsLoading(true)
            setError(null)
            const response = await fetch(`/api/patients/${patientId}/telehealth-recordings`)

            if (!response.ok) {
                throw new Error('Failed to fetch recordings')
            }

            const data = await response.json()
            setRecordings(data.recordings || [])
        } catch (err) {
            console.error('Error fetching telehealth recordings:', err)
            setError('Failed to load recordings')
        } finally {
            setIsLoading(false)
        }
    }

    const handlePlayRecording = (recordingUrl: string) => {
        // Open recording in new tab
        window.open(recordingUrl, '_blank')
    }

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-[#1E3A5F]">
                        <Video className="h-5 w-5 text-[#FF6B35]" />
                        Telehealth Recordings
                    </CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-[#FF6B35]" />
                </CardContent>
            </Card>
        )
    }

    if (error) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-[#1E3A5F]">
                        <Video className="h-5 w-5 text-[#FF6B35]" />
                        Telehealth Recordings
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-red-600">{error}</p>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={fetchRecordings}
                        className="mt-4"
                    >
                        Try Again
                    </Button>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-[#1E3A5F]">
                    <Video className="h-5 w-5 text-[#FF6B35]" />
                    Telehealth Recordings
                    <Badge variant="outline" className="ml-auto">
                        {recordings.length} {recordings.length === 1 ? 'Recording' : 'Recordings'}
                    </Badge>
                </CardTitle>
            </CardHeader>
            <CardContent>
                {recordings.length === 0 ? (
                    <div className="text-center py-8">
                        <Video className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <p className="text-muted-foreground">No telehealth recordings available</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {recordings.map((recording) => (
                            <div
                                key={recording.id}
                                className="flex items-start gap-4 p-4 border border-border rounded-lg hover:border-[#FF6B35] transition-colors"
                            >
                                <div className="bg-[#FF6B35]/10 p-3 rounded-lg">
                                    <Video className="h-6 w-6 text-[#FF6B35]" />
                                </div>

                                <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between gap-2 mb-2">
                                        <div>
                                            <h4 className="font-semibold text-[#1E3A5F]">
                                                {recording.reasonForVisit}
                                            </h4>
                                            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                                                <User className="h-3 w-3" />
                                                <span>{recording.doctor.name}</span>
                                            </div>
                                        </div>
                                        {recording.session.recordingUrl ? (
                                            <Button
                                                size="sm"
                                                onClick={() => handlePlayRecording(recording.session.recordingUrl!)}
                                                className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
                                            >
                                                <Play className="h-4 w-4 mr-1" />
                                                Play
                                            </Button>
                                        ) : (
                                            <Badge variant="outline" className="text-xs">
                                                Processing
                                            </Badge>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                                        <div className="flex items-center gap-1">
                                            <Calendar className="h-3 w-3" />
                                            <span>{formatDate(new Date(recording.appointmentDate))}</span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <Clock className="h-3 w-3" />
                                            <span>
                                                {formatTime(new Date(recording.appointmentDate))}
                                            </span>
                                        </div>
                                        {recording.session.actualDuration && (
                                            <div className="flex items-center gap-1">
                                                <Clock className="h-3 w-3" />
                                                <span>{recording.session.actualDuration} min</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
