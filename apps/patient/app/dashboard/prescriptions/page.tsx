'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/auth-context'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Pill, 
  Calendar,
  User,
  Clock,
  AlertCircle,
  CheckCircle,
  RefreshCw
} from 'lucide-react'
import { PatientMedicalRecordsService } from '@/lib/services/patient-medical-records-service'
import type { PrescriptionOrder } from '@/lib/types'

export default function PrescriptionsPage() {
  const { user } = useAuth()
  const [activePrescriptions, setActivePrescriptions] = useState<PrescriptionOrder[]>([])
  const [allPrescriptions, setAllPrescriptions] = useState<PrescriptionOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('active')

  useEffect(() => {
    if (user?.patientId && user?.tenantId) {
      loadPrescriptions()
    }
  }, [user])

  const loadPrescriptions = async () => {
    if (!user?.patientId || !user?.tenantId) return

    try {
      setLoading(true)
      
      // Load active prescriptions
      const active = await PatientMedicalRecordsService.getActivePrescriptions(
        user.patientId,
        user.tenantId
      )

      // Load all prescriptions
      const all = await PatientMedicalRecordsService.getMyPrescriptions(
        user.patientId,
        user.tenantId,
        { limit: 100 }
      )

      setActivePrescriptions(active)
      setAllPrescriptions(all)
    } catch (error) {
      console.error('Failed to load prescriptions:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'dispensed':
        return 'default'
      case 'pending':
        return 'secondary'
      case 'partially-dispensed':
        return 'outline'
      case 'cancelled':
        return 'destructive'
      default:
        return 'secondary'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'dispensed':
        return <CheckCircle className="h-4 w-4" />
      case 'pending':
        return <Clock className="h-4 w-4" />
      case 'partially-dispensed':
        return <RefreshCw className="h-4 w-4" />
      case 'cancelled':
        return <AlertCircle className="h-4 w-4" />
      default:
        return <Clock className="h-4 w-4" />
    }
  }

  const PrescriptionCard = ({ prescription }: { prescription: PrescriptionOrder }) => (
    <Card className="mb-4">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <Pill className="h-5 w-5 text-primary" />
              {prescription.medicationName}
            </CardTitle>
            <CardDescription className="flex items-center gap-4 mt-1">
              <div className="flex items-center gap-1">
                <User className="h-4 w-4" />
                Dr. {prescription.doctor?.firstName} {prescription.doctor?.lastName}
              </div>
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                Prescribed {formatDate(prescription.prescribedDate)}
              </div>
            </CardDescription>
          </div>
          <Badge variant={getStatusColor(prescription.status)} className="flex items-center gap-1">
            {getStatusIcon(prescription.status)}
            {prescription.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <h4 className="font-semibold mb-2">Dosage & Instructions</h4>
            <div className="space-y-1 text-sm">
              <p><strong>Dosage:</strong> {prescription.dosage}</p>
              <p><strong>Frequency:</strong> {prescription.frequency}</p>
              <p><strong>Duration:</strong> {prescription.duration}</p>
              <p><strong>Quantity:</strong> {prescription.quantity}</p>
              {prescription.refills > 0 && (
                <p><strong>Refills:</strong> {prescription.refills} remaining</p>
              )}
            </div>
          </div>

          <div>
            <h4 className="font-semibold mb-2">Instructions</h4>
            <p className="text-sm text-muted-foreground">{prescription.instructions}</p>
          </div>
        </div>

        {prescription.dispensedDate && (
          <div className="mb-4">
            <h4 className="font-semibold mb-2">Dispensing Information</h4>
            <p className="text-sm text-muted-foreground">
              Dispensed on {formatDate(prescription.dispensedDate)}
            </p>
          </div>
        )}

        {prescription.status === 'pending' && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              Contact Pharmacy
            </Button>
            <Button variant="outline" size="sm">
              Cancel Prescription
            </Button>
          </div>
        )}

        {prescription.status === 'dispensed' && prescription.refills > 0 && (
          <div className="flex gap-2">
            <Button size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Request Refill
            </Button>
            <Button variant="outline" size="sm">
              Set Reminder
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Pill className="h-8 w-8 text-primary mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">Loading your prescriptions...</p>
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
              <h1 className="text-3xl font-bold text-foreground">Prescriptions</h1>
              <p className="text-muted-foreground mt-1">
                Manage your medications and prescriptions
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="active">
              Active ({activePrescriptions.length})
            </TabsTrigger>
            <TabsTrigger value="all">
              All Prescriptions ({allPrescriptions.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active">
            {activePrescriptions.length > 0 ? (
              <div>
                <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-blue-900">Medication Reminders</h3>
                      <p className="text-sm text-blue-700">
                        Remember to take your medications as prescribed. Set up reminders to help you stay on track.
                      </p>
                    </div>
                  </div>
                </div>

                {activePrescriptions.map((prescription) => (
                  <PrescriptionCard key={prescription.id} prescription={prescription} />
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <Pill className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Active Prescriptions</h3>
                  <p className="text-muted-foreground">
                    You don't have any active prescriptions at the moment.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="all">
            {allPrescriptions.length > 0 ? (
              <div>
                {allPrescriptions.map((prescription) => (
                  <PrescriptionCard key={prescription.id} prescription={prescription} />
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <Pill className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Prescriptions</h3>
                  <p className="text-muted-foreground">
                    Your prescription history will appear here when you receive prescriptions from your healthcare providers.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}