"use client"

import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Search, FileText, Download, Filter, Calendar } from "lucide-react"
import { formatDateTime } from "@/lib/utils/date-utils"
import { useState } from "react"

export default function MedicalRecordsPage() {
  const [searchQuery, setSearchQuery] = useState("")

  interface MedicalRecord {
    id: string
    chiefComplaint: string
    diagnosis: string
    symptoms?: string
    date: Date
    patient: {
      id: string
      firstName: string
      lastName: string
      mrn: string
    }
    vitalSigns?: {
      temperature?: number
      bloodPressure?: string
      heartRate?: number
      oxygenSaturation?: number
    }
    prescriptions: {
      id: string
      medication: string
      dosage: string
      frequency: string
    }[]
  }

  // Placeholder empty array since mockMedicalRecords doesn't exist
  const mockMedicalRecords: MedicalRecord[] = []

  const filteredRecords = mockMedicalRecords.filter((record) => {
    const patient = record.patient
    if (!patient) return false

    const patientName = `${patient.firstName} ${patient.lastName}`.toLowerCase()
    const query = searchQuery.toLowerCase()

    return (
      patientName.includes(query) ||
      record.chiefComplaint?.toLowerCase().includes(query) ||
      record.diagnosis?.toLowerCase().includes(query)
    )
  })

  const recentRecords = filteredRecords
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 20)

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-[#1E3A5F]">Medical Records</h1>
              <p className="text-muted-foreground">Access and manage patient medical records</p>
            </div>
            <Button className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
              <FileText className="mr-2 h-4 w-4" />
              New Record
            </Button>
          </div>

          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by patient name, diagnosis, or complaint..."
                    className="pl-9"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <Button variant="outline">
                  <Filter className="mr-2 h-4 w-4" />
                  Filters
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentRecords.map((record) => {
                  const patient = record.patient
                  if (!patient) return null

                  return (
                    <div
                      key={record.id}
                      className="p-4 rounded-lg border border-border hover:border-[#FF6B35] hover:bg-[#FF6B35]/5 transition-colors"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold text-[#1E3A5F]">
                              {patient.firstName} {patient.lastName}
                            </h3>
                            <Badge variant="outline" className="text-xs">
                              {patient.mrn}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground flex items-center gap-2">
                            <Calendar className="h-3 w-3" />
                            {formatDateTime(record.date)}
                          </p>
                        </div>
                        <Button variant="ghost" size="sm">
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <p className="text-sm font-medium text-[#1E3A5F]">Chief Complaint</p>
                          <p className="text-sm text-muted-foreground">{record.chiefComplaint}</p>
                        </div>

                        <div>
                          <p className="text-sm font-medium text-[#1E3A5F]">Diagnosis</p>
                          <p className="text-sm text-muted-foreground">{record.diagnosis}</p>
                        </div>

                        {record.symptoms && (
                          <div>
                            <p className="text-sm font-medium text-[#1E3A5F] mb-2">Symptoms</p>
                            <p className="text-sm text-muted-foreground">{record.symptoms}</p>
                          </div>
                        )}

                        {record.vitalSigns && (
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t">
                            {record.vitalSigns.temperature && (
                              <div className="text-sm">
                                <span className="text-muted-foreground">Temp:</span>{" "}
                                <span className="font-medium">{record.vitalSigns.temperature}Â°F</span>
                              </div>
                            )}
                            {record.vitalSigns.bloodPressure && (
                              <div className="text-sm">
                                <span className="text-muted-foreground">BP:</span>{" "}
                                <span className="font-medium">{record.vitalSigns.bloodPressure}</span>
                              </div>
                            )}
                            {record.vitalSigns.heartRate && (
                              <div className="text-sm">
                                <span className="text-muted-foreground">HR:</span>{" "}
                                <span className="font-medium">{record.vitalSigns.heartRate} bpm</span>
                              </div>
                            )}
                            {record.vitalSigns.oxygenSaturation && (
                              <div className="text-sm">
                                <span className="text-muted-foreground">O2:</span>{" "}
                                <span className="font-medium">{record.vitalSigns.oxygenSaturation}%</span>
                              </div>
                            )}
                          </div>
                        )}

                        {record.prescriptions.length > 0 && (
                          <div className="pt-3 border-t">
                            <p className="text-sm font-medium text-[#1E3A5F] mb-2">Prescriptions</p>
                            <div className="space-y-2">
                              {record.prescriptions.map((rx) => (
                                <div key={rx.id} className="text-sm bg-muted/50 p-2 rounded">
                                  <span className="font-medium">{rx.medication}</span> - {rx.dosage}, {rx.frequency}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              {recentRecords.length === 0 && (
                <div className="text-center py-12">
                  <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No medical records found matching your search.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}

