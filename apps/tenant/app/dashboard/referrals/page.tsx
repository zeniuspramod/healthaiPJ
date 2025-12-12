"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  UserPlus,
  Search,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Calendar,
  User,
  Loader2,
} from "lucide-react"
import type { ReferralStatus } from "@/lib/types"
import { formatDate, formatDateTime } from "@/lib/utils/date-utils"
import { NewReferralDialog } from "@/components/referrals/new-referral-dialog"
import { ViewReferralDialog } from "@/components/referrals/view-referral-dialog"
import { useToast } from "@/components/ui/use-toast"

interface Referral {
  id: string
  patientId: string
  referringDoctorId: string
  specialistId?: string | null
  status: ReferralStatus
  priority: string
  reason: string
  referralType: string
  requestedDate: string
  appointmentDate?: string | null
  clinicalNotes?: string | null
  responseNotes?: string | null
  patient: {
    id: string
    firstName: string
    lastName: string
    mrn: string
    dateOfBirth: string
  }
}

export default function ReferralsPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [referrals, setReferrals] = useState<Referral[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedReferral, setSelectedReferral] = useState<Referral | null>(null)
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    fetchReferrals()
  }, [])

  const fetchReferrals = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/referrals")
      if (!response.ok) throw new Error("Failed to fetch referrals")
      const data = await response.json()
      setReferrals(data)
    } catch (error) {
      console.error("Error fetching referrals:", error)
      toast({
        title: "Error",
        description: "Failed to load referrals",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateStatus = async (id: string, status: ReferralStatus) => {
    try {
      const response = await fetch(`/api/referrals/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      })

      if (!response.ok) throw new Error("Failed to update referral status")

      toast({
        title: "Success",
        description: `Referral ${status} successfully`,
      })

      fetchReferrals()
    } catch (error) {
      console.error("Error updating referral:", error)
      toast({
        title: "Error",
        description: "Failed to update referral status",
        variant: "destructive",
      })
    }
  }

  const filteredReferrals = referrals.filter(
    (referral) =>
      referral.patient.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      referral.patient.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      referral.reason.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const pendingReferrals = referrals.filter((r) => r.status === "pending")
  const acceptedReferrals = referrals.filter((r) => r.status === "accepted")
  const completedReferrals = referrals.filter((r) => r.status === "completed")

  const getPatientName = (patient: Referral["patient"]) => {
    return `${patient.firstName} ${patient.lastName}`
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "emergency":
        return "destructive"
      case "urgent":
        return "default"
      case "routine":
        return "secondary"
      default:
        return "outline"
    }
  }

  const getStatusIcon = (status: ReferralStatus) => {
    switch (status) {
      case "pending":
        return <Clock className="h-4 w-4" />
      case "accepted":
        return <CheckCircle2 className="h-4 w-4" />
      case "rejected":
        return <XCircle className="h-4 w-4" />
      case "completed":
        return <CheckCircle2 className="h-4 w-4" />
      default:
        return <AlertCircle className="h-4 w-4" />
    }
  }

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Referral Management</h1>
              <p className="text-muted-foreground">Manage patient referrals to specialists and facilities</p>
            </div>
            <NewReferralDialog onSuccess={fetchReferrals} />
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{pendingReferrals.length}</div>
                <p className="text-xs text-muted-foreground">Awaiting response</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Accepted</CardTitle>
                <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{acceptedReferrals.length}</div>
                <p className="text-xs text-muted-foreground">Appointments scheduled</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completed</CardTitle>
                <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{completedReferrals.length}</div>
                <p className="text-xs text-muted-foreground">Consultations done</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Referrals</CardTitle>
                <UserPlus className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{referrals.length}</div>
                <p className="text-xs text-muted-foreground">All time</p>
              </CardContent>
            </Card>
          </div>

          {/* Search */}
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search referrals by patient name or reason..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {loading && (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          )}

          {!loading && (
            <Tabs defaultValue="all" className="space-y-4">
              <TabsList>
                <TabsTrigger value="all">All Referrals</TabsTrigger>
                <TabsTrigger value="pending">Pending</TabsTrigger>
                <TabsTrigger value="accepted">Accepted</TabsTrigger>
                <TabsTrigger value="completed">Completed</TabsTrigger>
              </TabsList>

              <TabsContent value="all" className="space-y-4">
                {filteredReferrals.map((referral) => (
                  <Card key={referral.id} className="hover:shadow-md transition-shadow">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <CardTitle className="text-lg">{getPatientName(referral.patient)}</CardTitle>
                            <Badge variant={getPriorityColor(referral.priority)}>{referral.priority}</Badge>
                            <Badge variant="outline" className="flex items-center gap-1">
                              {getStatusIcon(referral.status)}
                              {referral.status}
                            </Badge>
                          </div>
                          <CardDescription>{referral.reason}</CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-sm">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">MRN:</span>
                            <span>{referral.patient.mrn}</span>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-sm">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">Requested:</span>
                            <span>{formatDate(referral.requestedDate)}</span>
                          </div>
                          {referral.appointmentDate && (
                            <div className="flex items-center gap-2 text-sm">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              <span className="font-medium">Appointment:</span>
                              <span>{formatDateTime(referral.appointmentDate)}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {referral.clinicalNotes && (
                        <div className="text-sm">
                          <span className="font-medium">Clinical Notes:</span> {referral.clinicalNotes}
                        </div>
                      )}
                      {referral.responseNotes && (
                        <div className="text-sm">
                          <span className="font-medium">Response:</span> {referral.responseNotes}
                        </div>
                      )}

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedReferral(referral)
                            setIsViewDialogOpen(true)
                          }}
                        >
                          View Details
                        </Button>
                        {referral.status === "pending" && (
                          <>
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => handleUpdateStatus(referral.id, "accepted")}
                            >
                              Accept
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleUpdateStatus(referral.id, "rejected")}
                            >
                              Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {filteredReferrals.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    No referrals found
                  </div>
                )}
              </TabsContent>

              <TabsContent value="pending">
                {pendingReferrals.map((referral) => (
                  <Card key={referral.id}>
                    <CardHeader>
                      <CardTitle>{getPatientName(referral.patient)}</CardTitle>
                      <CardDescription>{referral.reason}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex gap-2 mt-4">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedReferral(referral)
                            setIsViewDialogOpen(true)
                          }}
                        >
                          View Details
                        </Button>
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => handleUpdateStatus(referral.id, "accepted")}
                        >
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleUpdateStatus(referral.id, "rejected")}
                        >
                          Reject
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              <TabsContent value="accepted">
                {acceptedReferrals.map((referral) => (
                  <Card key={referral.id}>
                    <CardHeader>
                      <CardTitle>{getPatientName(referral.patient)}</CardTitle>
                      <CardDescription>{referral.reason}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedReferral(referral)
                          setIsViewDialogOpen(true)
                        }}
                      >
                        View Details
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              <TabsContent value="completed">
                {completedReferrals.map((referral) => (
                  <Card key={referral.id}>
                    <CardHeader>
                      <CardTitle>{getPatientName(referral.patient)}</CardTitle>
                      <CardDescription>{referral.reason}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedReferral(referral)
                          setIsViewDialogOpen(true)
                        }}
                      >
                        View Details
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>
            </Tabs>
          )}
        </div>

        <ViewReferralDialog
          referral={selectedReferral}
          open={isViewDialogOpen}
          onOpenChange={setIsViewDialogOpen}
          onStatusUpdate={handleUpdateStatus}
        />
      </DashboardLayout>
    </ProtectedRoute>
  )
}
