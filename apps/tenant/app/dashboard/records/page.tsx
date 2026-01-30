"use client"

import { useState, useEffect } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { FileText, Search, Plus, Eye, Calendar, User, Stethoscope } from "lucide-react"
import { format } from "date-fns"
import { AddMedicalRecordDialog } from "@/components/records/add-medical-record-dialog"
import { ViewMedicalRecordDialog } from "@/components/records/view-medical-record-dialog"

interface MedicalRecord {
  id: string
  patientId: string
  doctorId: string
  visitDate: string
  chiefComplaint: string
  diagnosis: string
  prescription?: string
  notes: string
  patient: {
    firstName: string
    lastName: string
    dateOfBirth: string
  }
  doctor: {
    firstName: string
    lastName: string
  }
}

export default function MedicalRecordsPage() {
  const [records, setRecords] = useState<MedicalRecord[]>([])
  const [filteredRecords, setFilteredRecords] = useState<MedicalRecord[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<MedicalRecord | null>(null)
  const [showViewDialog, setShowViewDialog] = useState(false)

  useEffect(() => {
    loadRecords()
  }, [])

  useEffect(() => {
    filterRecords()
  }, [searchQuery, records])

  const loadRecords = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/medical-records")
      if (response.ok) {
        const data = await response.json()
        setRecords(data.records || [])
      }
    } catch (error) {
      console.error("Failed to load medical records:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const filterRecords = () => {
    if (!searchQuery.trim()) {
      setFilteredRecords(records)
      return
    }

    const query = searchQuery.toLowerCase()
    const filtered = records.filter(
      (record) =>
        record.patient.firstName.toLowerCase().includes(query) ||
        record.patient.lastName.toLowerCase().includes(query) ||
        record.diagnosis.toLowerCase().includes(query) ||
        record.chiefComplaint.toLowerCase().includes(query)
    )
    setFilteredRecords(filtered)
  }

  const handleViewRecord = (record: MedicalRecord) => {
    setSelectedRecord(record)
    setShowViewDialog(true)
  }

  const handleRecordAdded = () => {
    loadRecords()
    setShowAddDialog(false)
  }

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Medical Records</h1>
              <p className="text-muted-foreground">
                Access and manage patient medical records
              </p>
            </div>
            <Button
              onClick={() => setShowAddDialog(true)}
              className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Record
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <FileText className="h-8 w-8 text-[#FF6B35]" />
                  <div>
                    <p className="text-2xl font-bold">{records.length}</p>
                    <p className="text-sm text-muted-foreground">Total Records</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <Calendar className="h-8 w-8 text-blue-600" />
                  <div>
                    <p className="text-2xl font-bold">
                      {records.filter(r => {
                        const visitDate = new Date(r.visitDate)
                        const today = new Date()
                        return visitDate.toDateString() === today.toDateString()
                      }).length}
                    </p>
                    <p className="text-sm text-muted-foreground">Today's Records</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <User className="h-8 w-8 text-green-600" />
                  <div>
                    <p className="text-2xl font-bold">
                      {new Set(records.map(r => r.patientId)).size}
                    </p>
                    <p className="text-sm text-muted-foreground">Unique Patients</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Search */}
          <Card>
            <CardContent className="pt-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by patient name, diagnosis, or complaint..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </CardContent>
          </Card>

          {/* Records List */}
          <Card>
            <CardHeader>
              <CardTitle>Medical Records ({filteredRecords.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-12 text-muted-foreground">
                  Loading records...
                </div>
              ) : filteredRecords.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  {searchQuery ? "No records found matching your search" : "No medical records yet"}
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredRecords.map((record) => (
                    <Card key={record.id} className="hover:shadow-md transition-all">
                      <CardContent className="pt-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-3">
                              <User className="h-5 w-5 text-muted-foreground" />
                              <div>
                                <p className="font-semibold">
                                  {record.patient.firstName} {record.patient.lastName}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  DOB: {format(new Date(record.patient.dateOfBirth), "MMM d, yyyy")}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              <Stethoscope className="h-5 w-5 text-muted-foreground" />
                              <div>
                                <p className="text-sm">
                                  Dr. {record.doctor.firstName} {record.doctor.lastName}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  {format(new Date(record.visitDate), "EEEE, MMMM d, yyyy")}
                                </p>
                              </div>
                            </div>

                            <div className="pt-2">
                              <p className="text-sm font-medium">Chief Complaint:</p>
                              <p className="text-sm text-muted-foreground">{record.chiefComplaint}</p>
                            </div>

                            <div>
                              <p className="text-sm font-medium">Diagnosis:</p>
                              <p className="text-sm text-muted-foreground">{record.diagnosis}</p>
                            </div>

                            {record.prescription && (
                              <Badge variant="secondary" className="bg-green-100 text-green-800">
                                Prescription Available
                              </Badge>
                            )}
                          </div>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewRecord(record)}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Dialogs */}
        <AddMedicalRecordDialog
          open={showAddDialog}
          onOpenChange={setShowAddDialog}
          onRecordAdded={handleRecordAdded}
        />

        {selectedRecord && (
          <ViewMedicalRecordDialog
            record={selectedRecord}
            open={showViewDialog}
            onOpenChange={setShowViewDialog}
          />
        )}
      </DashboardLayout>
    </ProtectedRoute>
  )
}
