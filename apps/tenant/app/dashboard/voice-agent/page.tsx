"use client"

import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneOutgoing,
  Clock,
  CheckCircle,
  XCircle,
  Play,
  Pause,
  Volume2,
  Calendar,
  MessageSquare,
  TrendingUp,
} from "lucide-react"
import { mockPatients } from "@/lib/mock-data"
import { formatDateTime } from "@/lib/utils/date-utils"
import { getInitials, formatPhoneNumber } from "@/lib/utils/format-utils"
import { useState } from "react"

interface CallLog {
  id: string
  patientId: string
  type: "outbound" | "inbound"
  purpose: "appointment-reminder" | "confirmation" | "follow-up" | "general"
  status: "completed" | "failed" | "no-answer" | "voicemail"
  duration: number
  timestamp: string
  transcript?: string
  aiConfidence: number
}

export default function VoiceAgentPage() {
  const [activeCall, setActiveCall] = useState<string | null>(null)

  const mockCallLogs: CallLog[] = [
    {
      id: "call-1",
      patientId: "patient-1",
      type: "outbound",
      purpose: "appointment-reminder",
      status: "completed",
      duration: 45,
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      transcript:
        "AI: Hello, this is a reminder for your appointment tomorrow at 2 PM. Patient: Yes, I'll be there. AI: Great! See you then.",
      aiConfidence: 0.95,
    },
    {
      id: "call-2",
      patientId: "patient-2",
      type: "outbound",
      purpose: "confirmation",
      status: "completed",
      duration: 32,
      timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
      transcript: "AI: Can you confirm your appointment on Friday? Patient: Yes, confirmed. AI: Thank you!",
      aiConfidence: 0.92,
    },
    {
      id: "call-3",
      patientId: "patient-3",
      type: "outbound",
      purpose: "follow-up",
      status: "no-answer",
      duration: 0,
      timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
      aiConfidence: 0,
    },
    {
      id: "call-4",
      patientId: "patient-4",
      type: "inbound",
      purpose: "general",
      status: "completed",
      duration: 120,
      timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
      transcript:
        "Patient: I need to reschedule my appointment. AI: I can help with that. What date works for you? Patient: Next Tuesday. AI: I've rescheduled you for Tuesday at 10 AM.",
      aiConfidence: 0.88,
    },
  ]

  const stats = [
    { label: "Calls Today", value: "24", icon: Phone, color: "text-blue-600" },
    { label: "Success Rate", value: "87%", icon: CheckCircle, color: "text-green-600" },
    { label: "Avg Duration", value: "42s", icon: Clock, color: "text-orange-600" },
    { label: "Active Campaigns", value: "3", icon: TrendingUp, color: "text-purple-600" },
  ]

  const upcomingCalls = mockPatients.slice(0, 3).map((patient, idx) => ({
    patient,
    purpose: ["Appointment Reminder", "Follow-up Call", "Confirmation"][idx] || "General Call",
    scheduledTime: ["2:00 PM", "2:30 PM", "3:00 PM"][idx] || "TBD"
  }))

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "failed":
        return <XCircle className="h-4 w-4 text-red-600" />
      case "no-answer":
        return <PhoneIncoming className="h-4 w-4 text-yellow-600" />
      case "voicemail":
        return <Volume2 className="h-4 w-4 text-blue-600" />
      default:
        return <Phone className="h-4 w-4" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-700"
      case "failed":
        return "bg-red-100 text-red-700"
      case "no-answer":
        return "bg-yellow-100 text-yellow-700"
      case "voicemail":
        return "bg-blue-100 text-blue-700"
      default:
        return "bg-gray-100 text-gray-700"
    }
  }

  return (
    <ProtectedRoute allowedRoles={["admin", "receptionist"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-[#1E3A5F] flex items-center gap-2">
                <Phone className="h-8 w-8 text-[#FF6B35]" />
                AI Voice Agent
              </h1>
              <p className="text-muted-foreground">Automated patient calls and communication</p>
            </div>
            <Button className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
              <PhoneCall className="mr-2 h-4 w-4" />
              Start Campaign
            </Button>
          </div>

          {/* Stats */}
          <div className="grid gap-4 md:grid-cols-4">
            {stats.map((stat) => (
              <Card key={stat.label}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{stat.label}</p>
                      <p className="text-2xl font-bold text-[#1E3A5F] mt-1">{stat.value}</p>
                    </div>
                    <div className="bg-[#FF6B35]/10 p-3 rounded-lg">
                      <stat.icon className={`h-5 w-5 ${stat.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Upcoming Calls */}
          <Card className="border-[#FF6B35]/20 bg-gradient-to-r from-[#FF6B35]/5 to-transparent">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#1E3A5F]">
                <Calendar className="h-5 w-5 text-[#FF6B35]" />
                Scheduled Calls
              </CardTitle>
            </CardHeader>
            <CardContent>
              {upcomingCalls.length > 0 ? (
                <div className="space-y-3">
                  {upcomingCalls.map((call, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-4 bg-white rounded-lg border border-border"
                    >
                      <div className="flex items-center gap-4">
                        <Avatar className="h-10 w-10 bg-[#FF6B35]">
                          <AvatarFallback className="bg-[#FF6B35] text-white">
                            {getInitials(call.patient.firstName, call.patient.lastName)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-semibold text-[#1E3A5F]">
                            {call.patient.firstName} {call.patient.lastName}
                          </p>
                          <p className="text-sm text-muted-foreground">{call.purpose}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-sm font-medium">{call.scheduledTime}</p>
                          <p className="text-xs text-muted-foreground">{formatPhoneNumber(call.patient.phone)}</p>
                        </div>
                        <Button size="sm" variant="outline">
                          <PhoneCall className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Phone className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No scheduled calls</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Call Logs */}
          <Tabs defaultValue="all" className="space-y-4">
            <TabsList>
              <TabsTrigger value="all">All Calls ({mockCallLogs.length})</TabsTrigger>
              <TabsTrigger value="completed">
                Completed ({mockCallLogs.filter((c) => c.status === "completed").length})
              </TabsTrigger>
              <TabsTrigger value="failed">
                Failed ({mockCallLogs.filter((c) => c.status === "failed" || c.status === "no-answer").length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="space-y-4">
              {mockCallLogs.map((call) => {
                const patient = mockPatients.find((p) => p.id === call.patientId)
                if (!patient) return null

                return (
                  <Card key={call.id} className="hover:border-[#FF6B35] transition-colors">
                    <CardContent className="pt-6">
                      <div className="space-y-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-4">
                            <Avatar className="h-12 w-12 bg-[#FF6B35]">
                              <AvatarFallback className="bg-[#FF6B35] text-white">
                                {getInitials(patient.firstName, patient.lastName)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-semibold text-[#1E3A5F]">
                                  {patient.firstName} {patient.lastName}
                                </h3>
                                {call.type === "outbound" ? (
                                  <PhoneOutgoing className="h-4 w-4 text-blue-600" />
                                ) : (
                                  <PhoneIncoming className="h-4 w-4 text-green-600" />
                                )}
                              </div>
                              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                <span>{formatPhoneNumber(patient.phone)}</span>
                                <span className="capitalize">{call.purpose.replace("-", " ")}</span>
                                <span>{formatDateTime(call.timestamp)}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <Badge className={getStatusColor(call.status)}>
                              <span className="flex items-center gap-1">
                                {getStatusIcon(call.status)}
                                {call.status}
                              </span>
                            </Badge>
                            {call.duration > 0 && (
                              <span className="text-sm text-muted-foreground flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {call.duration}s
                              </span>
                            )}
                          </div>
                        </div>

                        {call.transcript && (
                          <div className="bg-muted/50 p-4 rounded-lg">
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="text-sm font-semibold text-[#1E3A5F] flex items-center gap-2">
                                <MessageSquare className="h-4 w-4" />
                                Call Transcript
                              </h4>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="text-xs">
                                  AI Confidence: {(call.aiConfidence * 100).toFixed(0)}%
                                </Badge>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setActiveCall(activeCall === call.id ? null : call.id)}
                                >
                                  {activeCall === call.id ? (
                                    <Pause className="h-4 w-4" />
                                  ) : (
                                    <Play className="h-4 w-4" />
                                  )}
                                </Button>
                              </div>
                            </div>
                            <p className="text-sm text-muted-foreground whitespace-pre-line">{call.transcript}</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </TabsContent>

            <TabsContent value="completed" className="space-y-4">
              {mockCallLogs
                .filter((c) => c.status === "completed")
                .map((call) => {
                  const patient = mockPatients.find((p) => p.id === call.patientId)
                  if (!patient) return null

                  return (
                    <Card key={call.id}>
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <Avatar className="h-10 w-10 bg-[#FF6B35]">
                              <AvatarFallback className="bg-[#FF6B35] text-white">
                                {getInitials(patient.firstName, patient.lastName)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-semibold text-[#1E3A5F]">
                                {patient.firstName} {patient.lastName}
                              </p>
                              <p className="text-sm text-muted-foreground">{formatDateTime(call.timestamp)}</p>
                            </div>
                          </div>
                          <Badge className="bg-green-100 text-green-700">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Completed
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
            </TabsContent>

            <TabsContent value="failed" className="space-y-4">
              {mockCallLogs
                .filter((c) => c.status === "failed" || c.status === "no-answer")
                .map((call) => {
                  const patient = mockPatients.find((p) => p.id === call.patientId)
                  if (!patient) return null

                  return (
                    <Card key={call.id}>
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <Avatar className="h-10 w-10 bg-[#FF6B35]">
                              <AvatarFallback className="bg-[#FF6B35] text-white">
                                {getInitials(patient.firstName, patient.lastName)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-semibold text-[#1E3A5F]">
                                {patient.firstName} {patient.lastName}
                              </p>
                              <p className="text-sm text-muted-foreground">{formatDateTime(call.timestamp)}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge className={getStatusColor(call.status)}>{call.status}</Badge>
                            <Button size="sm" variant="outline">
                              <PhoneCall className="h-4 w-4 mr-2" />
                              Retry
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
            </TabsContent>
          </Tabs>

          {/* AI Capabilities */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Natural Conversations</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  AI understands context, handles interruptions, and responds naturally to patient questions.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">24/7 Availability</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Automated calls and responses available round the clock, reducing staff workload.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Multi-Language Support</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Communicate with patients in their preferred language for better engagement.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
