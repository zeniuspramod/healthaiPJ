"use client"

import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Activity, Clock, User, AlertCircle, Heart, Thermometer, Wind, Droplets } from "lucide-react"
import { useState } from "react"
import {
  useTriageQueue,
  useTriageAssessment,
  updateTriageAssessment,
  createTriageAssessment,
} from "@/lib/hooks/use-triage"
import { usePatients } from "@/lib/hooks/use-patients"
import { toast } from "sonner"
import { formatDistanceToNow } from "date-fns"
import { EDTriageCard } from "@/components/ai/ed-triage-card"

export default function TriagePage() {
  const { queue, isLoading: queueLoading, mutate: mutateQueue } = useTriageQueue()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
      <DashboardLayout>
        <div className="h-[calc(100vh-8rem)] flex flex-col gap-6 p-8">
          {/* Header Section - Standardized */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Emergency Triage</h1>
              <p className="text-muted-foreground">Real-time patient prioritization and assessment</p>
            </div>
            <Button
              onClick={() => {
                setSelectedId(null)
                setIsCreating(true)
              }}
              className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
            >
              <Activity className="mr-2 h-4 w-4" />
              New Triage Entry
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 flex-1 min-h-0">
            {/* Left Column: Queue */}
            <Card className="md:col-span-1 flex flex-col overflow-hidden border-l-4 border-l-[#FF6B35]">
              <CardHeader className="bg-muted/30 pb-3">
                <CardTitle className="text-lg flex items-center justify-between">
                  <span>Waiting Queue</span>
                  <Badge variant="secondary">{queue.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 overflow-y-auto p-0">
                {queueLoading ? (
                  <div className="p-4 text-center text-muted-foreground">Loading queue...</div>
                ) : queue.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No patients in waiting queue</p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {queue.map((item) => (
                      <div
                        key={item.id}
                        className={`p-4 cursor-pointer hover:bg-muted/50 transition-colors ${selectedId === item.id ? "bg-muted" : ""}`}
                        onClick={() => {
                          setIsCreating(false)
                          setSelectedId(item.id)
                        }}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div className="font-medium text-[#1E3A5F]">
                            {item.patient.firstName} {item.patient.lastName}
                          </div>
                          <Badge className={getTriageColor(item.triageLevel)}>Level {item.triageLevel}</Badge>
                        </div>
                        <div className="text-sm text-muted-foreground line-clamp-2 mb-2">{item.chiefComplaint}</div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          <span>Wait: {formatDistanceToNow(new Date(item.arrivalTime))}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Right Column: Assessment/Detail */}
            <Card className="md:col-span-2 flex flex-col overflow-hidden">
              {isCreating ? (
                <CreateTriageForm
                  onCancel={() => setIsCreating(false)}
                  onSuccess={() => {
                    setIsCreating(false)
                    mutateQueue()
                  }}
                />
              ) : selectedId ? (
                <TriageDetail id={selectedId} onUpdate={() => mutateQueue()} />
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8">
                  <Activity className="h-16 w-16 mb-4 opacity-20" />
                  <p className="text-lg font-medium">Select a patient from the queue</p>
                  <p className="text-sm">or create a new triage entry</p>
                </div>
              )}
            </Card>
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}

function getTriageColor(level: number) {
  switch (level) {
    case 1:
      return "bg-red-600 hover:bg-red-700" // Resuscitation
    case 2:
      return "bg-orange-500 hover:bg-orange-600" // Emergent
    case 3:
      return "bg-yellow-500 hover:bg-yellow-600" // Urgent
    case 4:
      return "bg-green-500 hover:bg-green-600" // Less Urgent
    case 5:
      return "bg-blue-500 hover:bg-blue-600" // Non Urgent
    default:
      return "bg-gray-500"
  }
}

function CreateTriageForm({ onCancel, onSuccess }: { onCancel: () => void; onSuccess: () => void }) {
  const { patients } = usePatients()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    patientId: "",
    chiefComplaint: "",
    triageLevel: "3",
    painLevel: "",
    consciousLevel: "",
    temperature: "",
    heartRate: "",
    bloodPressure: "",
    respiratoryRate: "",
    oxygenSaturation: "",
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await createTriageAssessment({
        ...formData,
        triageLevel: parseInt(formData.triageLevel),
        painLevel: parseInt(formData.painLevel),
        consciousLevel: formData.consciousLevel,
        temperature: formData.temperature ? parseFloat(formData.temperature) : undefined,
        heartRate: formData.heartRate ? parseInt(formData.heartRate) : undefined,
        respiratoryRate: formData.respiratoryRate ? parseInt(formData.respiratoryRate) : undefined,
        oxygenSaturation: formData.oxygenSaturation ? parseFloat(formData.oxygenSaturation) : undefined,
      })
      toast.success("Patient checked in successfully")
      onSuccess()
    } catch (error) {
      toast.error("Failed to create triage entry")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-full">
      <CardHeader className="border-b">
        <CardTitle>New Triage Assessment</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto p-6">
        <form id="triage-form" onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label>Patient</Label>
            <Select value={formData.patientId} onValueChange={(v) => setFormData({ ...formData, patientId: v })}>
              <SelectTrigger>
                <SelectValue placeholder="Select patient..." />
              </SelectTrigger>
              <SelectContent>
                {patients?.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.firstName} {p.lastName} (MRN: {p.mrn})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Chief Complaint</Label>
            <Textarea
              required
              value={formData.chiefComplaint}
              onChange={(e) => setFormData({ ...formData, chiefComplaint: e.target.value })}
              placeholder="Describe the patient's main symptoms..."
            />
          </div>

          <div className="space-y-2">
            <Label>Triage Level (ESI)</Label>
            <Select value={formData.triageLevel} onValueChange={(v) => setFormData({ ...formData, triageLevel: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Level 1 - Resuscitation (Immediate)</SelectItem>
                <SelectItem value="2">Level 2 - Emergent (Very Urgent)</SelectItem>
                <SelectItem value="3">Level 3 - Urgent</SelectItem>
                <SelectItem value="4">Level 4 - Less Urgent</SelectItem>
                <SelectItem value="5">Level 5 - Non Urgent</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Pain Level (1-10)</Label>
              <Input
                type="number"
                min="1"
                max="10"
                required
                value={formData.painLevel}
                onChange={(e) => setFormData({ ...formData, painLevel: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Conscious Level</Label>
              <Select
                value={formData.consciousLevel}
                onValueChange={(v) => setFormData({ ...formData, consciousLevel: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Alert">Alert</SelectItem>
                  <SelectItem value="Verbal">Verbal</SelectItem>
                  <SelectItem value="Pain">Pain</SelectItem>
                  <SelectItem value="Unresponsive">Unresponsive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Temperature (Â°C)</Label>
              <div className="relative">
                <Thermometer className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-8"
                  type="number"
                  step="0.1"
                  value={formData.temperature}
                  onChange={(e) => setFormData({ ...formData, temperature: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Heart Rate (bpm)</Label>
              <div className="relative">
                <Heart className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-8"
                  type="number"
                  value={formData.heartRate}
                  onChange={(e) => setFormData({ ...formData, heartRate: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Blood Pressure</Label>
              <div className="relative">
                <Activity className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-8"
                  placeholder="120/80"
                  value={formData.bloodPressure}
                  onChange={(e) => setFormData({ ...formData, bloodPressure: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>O2 Saturation (%)</Label>
              <div className="relative">
                <Wind className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-8"
                  type="number"
                  value={formData.oxygenSaturation}
                  onChange={(e) => setFormData({ ...formData, oxygenSaturation: e.target.value })}
                />
              </div>
            </div>
          </div>
        </form>
      </CardContent>
      <div className="p-4 border-t bg-muted/10 flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" form="triage-form" disabled={loading} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
          {loading ? "Checking In..." : "Check In Patient"}
        </Button>
      </div>
    </div>
  )
}

function TriageDetail({ id, onUpdate }: { id: string; onUpdate: () => void }) {
  const { assessment, isLoading, mutate } = useTriageAssessment(id)
  const [updating, setUpdating] = useState(false)

  if (isLoading) return <div className="p-8 text-center">Loading details...</div>
  if (!assessment) return <div className="p-8 text-center">Assessment not found</div>

  const handleStatusUpdate = async (newStatus: any) => {
    setUpdating(true)
    try {
      // TODO: When starting treatment, consider creating an Inpatient Admission or Outpatient Visit record
      // based on the triage assessment.
      // TODO: When discharging, consider finalizing the visit record.

      await updateTriageAssessment(id, { status: newStatus })
      await mutate()
      onUpdate()
      toast.success(`Status updated to ${newStatus}`)
    } catch (error) {
      toast.error("Failed to update status")
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className="flex flex-col h-full">
      <CardHeader className="border-b bg-muted/10">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-xl text-[#1E3A5F]">
              {assessment.patient.firstName} {assessment.patient.lastName}
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              MRN: {assessment.patient.mrn} â€¢ {assessment.patient.gender} â€¢{" "}
              {new Date().getFullYear() - new Date(assessment.patient.dateOfBirth).getFullYear()} yo
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={assessment.status === "in-progress" ? "default" : "outline"}
              onClick={() => handleStatusUpdate("in-progress")}
              disabled={updating || assessment.status === "in-progress"}
            >
              Start Treatment
            </Button>
            <Button
              size="sm"
              variant={assessment.status === "completed" ? "default" : "outline"}
              className={assessment.status === "completed" ? "bg-green-600 hover:bg-green-700" : ""}
              onClick={() => handleStatusUpdate("completed")}
              disabled={updating || assessment.status === "completed"}
            >
              Discharge / Admit
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 overflow-y-auto p-6 space-y-8">
        {/* AI Triage Card */}
        <EDTriageCard
          patientId={assessment.patientId}
          vitals={{
            heartRate: assessment.heartRate,
            bloodPressure: assessment.bloodPressure,
            temperature: assessment.temperature,
            oxygenSaturation: assessment.oxygenSaturation,
          }}
          chiefComplaint={assessment.chiefComplaint}
          onAccept={(level) => handleStatusUpdate("in-progress")} // Mock accept action
        />

        {/* Vitals Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <Heart className="h-5 w-5 text-red-500 mb-2" />
              <div className="text-2xl font-bold">{assessment.heartRate || "--"}</div>
              <div className="text-xs text-muted-foreground">BPM</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <Activity className="h-5 w-5 text-blue-500 mb-2" />
              <div className="text-2xl font-bold">{assessment.bloodPressure || "--"}</div>
              <div className="text-xs text-muted-foreground">mmHg</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <Thermometer className="h-5 w-5 text-orange-500 mb-2" />
              <div className="text-2xl font-bold">{assessment.temperature || "--"}</div>
              <div className="text-xs text-muted-foreground">Â°C</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex flex-col items-center justify-center text-center">
              <Wind className="h-5 w-5 text-cyan-500 mb-2" />
              <div className="text-2xl font-bold">{assessment.oxygenSaturation || "--"}%</div>
              <div className="text-xs text-muted-foreground">SpO2</div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <div>
            <h3 className="font-semibold text-[#1E3A5F] mb-2">Chief Complaint</h3>
            <div className="p-4 bg-muted/30 rounded-lg border">{assessment.chiefComplaint}</div>
          </div>

          <div className="grid grid-cols-2 gap-8">
            <div>
              <h3 className="font-semibold text-[#1E3A5F] mb-2">Triage Assessment</h3>
              <div className="space-y-2">
                <div className="flex justify-between py-2 border-b">
                  <span className="text-muted-foreground">Level</span>
                  <Badge className={getTriageColor(assessment.triageLevel)}>ESI Level {assessment.triageLevel}</Badge>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="text-muted-foreground">Arrival Time</span>
                  <span>{new Date(assessment.arrivalTime).toLocaleTimeString()}</span>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="text-muted-foreground">Wait Time</span>
                  <span>{formatDistanceToNow(new Date(assessment.arrivalTime))}</span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-[#1E3A5F] mb-2">Notes</h3>
              <div className="p-4 bg-muted/30 rounded-lg border min-h-[100px] text-sm text-muted-foreground">
                {assessment.notes || "No additional notes."}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </div>
  )
}
