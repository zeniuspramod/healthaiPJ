"use client"

import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Video, FileText, X, Loader2 } from "lucide-react"
import { use, useState, useEffect } from "react"
import { DailyVideoCall } from "@/components/telehealth/daily-video-call"

export default function TelehealthSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [appointment, setAppointment] = useState<any>(null)
  const [telehealthSession, setTelehealthSession] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showNotes, setShowNotes] = useState(true)
  const [sessionNotes, setSessionNotes] = useState("")

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)

        // Fetch join info which includes token, room url, and user details
        const response = await fetch(`/api/telehealth/${id}/join-info`)

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || 'Failed to join session')
        }

        const data = await response.json()

        setAppointment(data.appointment)

        setTelehealthSession({
          roomUrl: data.roomUrl,
          token: data.token,
          userName: data.userName,
          startTime: new Date(),
        })

      } catch (err: any) {
        console.error('Error fetching data:', err)
        setError(err.message || 'Failed to load session')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [id])

  if (loading) {
    return (
      <ProtectedRoute allowedRoles={["admin", "doctor"]}>
        <div className="min-h-screen bg-[#1E3A5F] flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-white mx-auto mb-4" />
            <p className="text-white">Loading session...</p>
          </div>
        </div>
      </ProtectedRoute>
    )
  }

  if (error || !appointment) {
    return (
      <ProtectedRoute allowedRoles={["admin", "doctor"]}>
        <DashboardLayout>
          <div className="text-center py-12">
            <p className="text-red-600 mb-4">{error || 'Session not found'}</p>
            <Button onClick={() => window.location.href = '/dashboard/telehealth'}>
              Back to Telehealth
            </Button>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  if (!telehealthSession) {
    return (
      <ProtectedRoute allowedRoles={["admin", "doctor"]}>
        <DashboardLayout>
          <div className="text-center py-12">
            <p className="text-amber-600 mb-4">No telehealth session found for this appointment</p>
            <Button onClick={() => window.location.href = '/dashboard/telehealth'}>
              Back to Telehealth
            </Button>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  const patient = appointment.patient

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor"]}>
      <div className="flex flex-col h-screen bg-gray-900">
        {/* Header */}
        <div className="bg-[#1E3A5F] border-b border-white/10 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="bg-[#FF6B35] p-2 rounded-lg">
                  <Video className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h1 className="text-white font-semibold">
                    {patient.firstName} {patient.lastName}
                  </h1>
                  <p className="text-white/70 text-sm">{appointment.reasonForVisit}</p>
                </div>
              </div>
              <Badge className="bg-green-500 text-white">
                <span className="h-2 w-2 bg-white rounded-full mr-2 animate-pulse" />
                Active Session
              </Badge>
            </div>

            <Button
              variant="ghost"
              className="text-white hover:bg-white/10"
              onClick={() => window.location.href = '/dashboard/telehealth'}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        <div className="flex h-[calc(100vh-73px)]">
          {/* Main Video Area */}
          <div className="flex-1">
            <DailyVideoCall
              roomUrl={telehealthSession.roomUrl}
              token={telehealthSession.token}
              userName={telehealthSession.userName}
              onLeave={async () => {
                try {
                  // End the telehealth session and mark appointment as complete
                  await fetch(`/api/telehealth/${id}/end`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      duration: Math.floor((Date.now() - new Date(telehealthSession.startTime).getTime()) / 60000),
                    }),
                  })
                } catch (error) {
                  console.error('Failed to end session:', error)
                } finally {
                  window.location.href = '/dashboard/telehealth'
                }
              }}
            />
          </div>

          {/* Side Panel - Session Notes */}
          {showNotes && (
            <div className="w-96 bg-white border-l border-border flex flex-col">
              <div className="p-4 border-b border-border">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold text-[#1E3A5F] flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Session Notes
                  </h2>
                  <Button variant="ghost" size="icon" onClick={() => setShowNotes(false)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                {/* Patient Info Quick View */}
                <Card className="mb-4">
                  <CardContent className="pt-4">
                    <div className="space-y-2 text-sm">
                      <div>
                        <span className="text-muted-foreground">Age:</span>{" "}
                        <span className="font-medium">
                          {new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear()} years
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Allergies:</span>{" "}
                        <span className="font-medium">
                          {patient.allergies && patient.allergies.length > 0 ? patient.allergies.join(", ") : "None"}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">MRN:</span>{" "}
                        <span className="font-medium">{patient.mrn}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="flex-1 p-4 overflow-y-auto">
                <Textarea
                  placeholder="Enter session notes, observations, diagnosis, treatment plan..."
                  className="min-h-[400px] resize-none"
                  value={sessionNotes}
                  onChange={(e) => setSessionNotes(e.target.value)}
                />
              </div>

              <div className="p-4 border-t border-border">
                <Button className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                  Save Notes to EHR
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  )
}
