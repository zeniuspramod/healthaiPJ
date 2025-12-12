'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/auth-context'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { 
  FileText, 
  Search,
  Filter,
  Calendar,
  User,
  Download,
  Eye
} from 'lucide-react'
import { PatientMedicalRecordsService } from '@/lib/services/patient-medical-records-service'
import type { MedicalRecord } from '@/lib/types'

export default function MedicalRecordsPage() {
  const { user } = useAuth()
  const [records, setRecords] = useState<MedicalRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filteredRecords, setFilteredRecords] = useState<MedicalRecord[]>([])

  useEffect(() => {
    if (user?.patientId && user?.tenantId) {
      loadMedicalRecords()
    }
  }, [user])

  useEffect(() => {
    // Filter records based on search term
    if (searchTerm.trim() === '') {
      setFilteredRecords(records)
    } else {
      const filtered = records.filter(record =>
        record.diagnosis.toLowerCase().includes(searchTerm.toLowerCase()) ||
        record.chiefComplaint.toLowerCase().includes(searchTerm.toLowerCase()) ||
        record.symptoms.toLowerCase().includes(searchTerm.toLowerCase()) ||
        record.notes.toLowerCase().includes(searchTerm.toLowerCase()) ||
        `${record.doctor?.firstName} ${record.doctor?.lastName}`.toLowerCase().includes(searchTerm.toLowerCase())
      )
      setFilteredRecords(filtered)
    }
  }, [searchTerm, records])

  const loadMedicalRecords = async () => {
    if (!user?.patientId || !user?.tenantId) return

    try {
      setLoading(true)
      const medicalRecords = await PatientMedicalRecordsService.getMyRecords(
        user.patientId,
        user.tenantId,
        { limit: 100 }
      )
      setRecords(medicalRecords)
      setFilteredRecords(medicalRecords)
    } catch (error) {
      console.error('Failed to load medical records:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    })
  }

  const MedicalRecordCard = ({ record }: { record: MedicalRecord }) => (
    <Card className="mb-4">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg">
              Visit with Dr. {record.doctor?.firstName} {record.doctor?.lastName}
            </CardTitle>
            <CardDescription className="flex items-center gap-4 mt-1">
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                {formatDate(record.visitDate)}
              </div>
              <div className="flex items-center gap-1">
                <User className="h-4 w-4" />
                {record.doctor?.role}
              </div>
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              <Eye className="h-4 w-4 mr-2" />
              View Details
            </Button>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <h4 className="font-semibold mb-2">Chief Complaint</h4>
            <p className="text-muted-foreground">{record.chiefComplaint}</p>
          </div>

          {record.symptoms && (
            <div>
              <h4 className="font-semibold mb-2">Symptoms</h4>
              <p className="text-muted-foreground">{record.symptoms}</p>
            </div>
          )}

          <div>
            <h4 className="font-semibold mb-2">Diagnosis</h4>
            <p className="text-muted-foreground">{record.diagnosis}</p>
          </div>

          {record.prescription && (
            <div>
              <h4 className="font-semibold mb-2">Treatment/Prescription</h4>
              <p className="text-muted-foreground">{record.prescription}</p>
            </div>
          )}

          {record.notes && (
            <div>
              <h4 className="font-semibold mb-2">Additional Notes</h4>
              <p className="text-muted-foreground">{record.notes}</p>
            </div>
          )}

          {record.followUpDate && (
            <div>
              <h4 className="font-semibold mb-2">Follow-up</h4>
              <Badge variant="outline">
                Follow-up scheduled for {formatDate(record.followUpDate)}
              </Badge>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <FileText className="h-8 w-8 text-primary mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">Loading your medical records...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Medical Records</h1>
              <p className="text-muted-foreground mt-1">
                Your complete medical history and visit records
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Export All
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search and Filters */}
        <div className="flex items-center gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search records, diagnoses, symptoms..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button variant="outline">
            <Filter className="h-4 w-4 mr-2" />
            Filter by Date
          </Button>
          <Button variant="outline">
            <User className="h-4 w-4 mr-2" />
            Filter by Doctor
          </Button>
        </div>

        {/* Results Summary */}
        {searchTerm && (
          <div className="mb-4">
            <p className="text-sm text-muted-foreground">
              Showing {filteredRecords.length} of {records.length} records
              {searchTerm && ` for "${searchTerm}"`}
            </p>
          </div>
        )}

        {/* Medical Records List */}
        {filteredRecords.length > 0 ? (
          <div>
            {filteredRecords.map((record) => (
              <MedicalRecordCard key={record.id} record={record} />
            ))}
          </div>
        ) : records.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Medical Records</h3>
              <p className="text-muted-foreground">
                Your medical records from healthcare visits will appear here.
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <Search className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Records Found</h3>
              <p className="text-muted-foreground mb-4">
                No medical records match your search criteria.
              </p>
              <Button variant="outline" onClick={() => setSearchTerm('')}>
                Clear Search
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}