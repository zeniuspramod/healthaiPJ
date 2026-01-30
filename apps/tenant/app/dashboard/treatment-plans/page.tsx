"use client"

import { useState, useEffect } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { ClipboardList, Search, Plus, Eye, Calendar, User, Stethoscope, Activity } from "lucide-react"
import { format } from "date-fns"
import { AddTreatmentPlanDialog } from "@/components/treatment-plans/add-treatment-plan-dialog"
import { ViewTreatmentPlanDialog } from "@/components/treatment-plans/view-treatment-plan-dialog"

interface TreatmentPlan {
  id: string
  patientId: string
  doctorId: string
  diagnosis: string
  goals?: string
  medications?: string
  procedures?: string
  followUp?: string
  startDate: string
  endDate?: string
  status: string
  patient: {
    firstName: string
    lastName: string
    dateOfBirth: string
    mrn?: string
  }
  doctor: {
    firstName: string
    lastName: string
  }
  createdAt: string
}

export default function TreatmentPlansPage() {
  const [plans, setPlans] = useState<TreatmentPlan[]>([])
  const [filteredPlans, setFilteredPlans] = useState<TreatmentPlan[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [isLoading, setIsLoading] = useState(true)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<TreatmentPlan | null>(null)
  const [showViewDialog, setShowViewDialog] = useState(false)

  useEffect(() => {
    loadPlans()
  }, [])

  useEffect(() => {
    filterPlans()
  }, [searchQuery, statusFilter, plans])

  const loadPlans = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/treatment-plans")
      if (response.ok) {
        const data = await response.json()
        setPlans(data.plans || [])
      }
    } catch (error) {
      console.error("Failed to load treatment plans:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const filterPlans = () => {
    let filtered = plans

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        (plan) =>
          plan.patient.firstName.toLowerCase().includes(query) ||
          plan.patient.lastName.toLowerCase().includes(query) ||
          plan.diagnosis.toLowerCase().includes(query) ||
          plan.patient.mrn?.toLowerCase().includes(query)
      )
    }

    // Filter by status
    if (statusFilter !== "all") {
      filtered = filtered.filter((plan) => plan.status === statusFilter)
    }

    setFilteredPlans(filtered)
  }

  const handleViewPlan = (plan: TreatmentPlan) => {
    setSelectedPlan(plan)
    setShowViewDialog(true)
  }

  const handlePlanAdded = () => {
    loadPlans()
    setShowAddDialog(false)
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "active":
        return "bg-green-100 text-green-800"
      case "completed":
        return "bg-blue-100 text-blue-800"
      case "on-hold":
        return "bg-yellow-100 text-yellow-800"
      case "cancelled":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const activePlans = plans.filter((p) => p.status.toLowerCase() === "active")
  const completedPlans = plans.filter((p) => p.status.toLowerCase() === "completed")

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Treatment Plans P</h1>
              <p className="text-muted-foreground">
                Manage patient treatment plans and clinical pathways
              </p>
            </div>
            <Button
              onClick={() => setShowAddDialog(true)}
              className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Plan
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <ClipboardList className="h-8 w-8 text-[#FF6B35]" />
                  <div>
                    <p className="text-2xl font-bold">{plans.length}</p>
                    <p className="text-sm text-muted-foreground">Total Plans</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <Activity className="h-8 w-8 text-green-600" />
                  <div>
                    <p className="text-2xl font-bold">{activePlans.length}</p>
                    <p className="text-sm text-muted-foreground">Active Plans</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <Calendar className="h-8 w-8 text-blue-600" />
                  <div>
                    <p className="text-2xl font-bold">{completedPlans.length}</p>
                    <p className="text-sm text-muted-foreground">Completed</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <User className="h-8 w-8 text-purple-600" />
                  <div>
                    <p className="text-2xl font-bold">
                      {new Set(plans.map((p) => p.patientId)).size}
                    </p>
                    <p className="text-sm text-muted-foreground">Patients</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by patient name, diagnosis, or MRN..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                  <option value="on-hold">On Hold</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </CardContent>
          </Card>

          {/* Plans List */}
          <Card>
            <CardHeader>
              <CardTitle>Treatment Plans ({filteredPlans.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-12 text-muted-foreground">
                  Loading treatment plans...
                </div>
              ) : filteredPlans.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  {searchQuery || statusFilter !== "all"
                    ? "No treatment plans found matching your filters"
                    : "No treatment plans yet"}
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredPlans.map((plan) => (
                    <Card key={plan.id} className="hover:shadow-md transition-all">
                      <CardContent className="pt-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 space-y-3">
                            <div className="flex items-center gap-3">
                              <User className="h-5 w-5 text-muted-foreground" />
                              <div>
                                <p className="font-semibold">
                                  {plan.patient.firstName} {plan.patient.lastName}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  {plan.patient.mrn && `MRN: ${plan.patient.mrn} • `}
                                  DOB: {format(new Date(plan.patient.dateOfBirth), "MMM d, yyyy")}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              <Stethoscope className="h-5 w-5 text-muted-foreground" />
                              <div>
                                <p className="text-sm">
                                  Dr. {plan.doctor.firstName} {plan.doctor.lastName}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  Started: {format(new Date(plan.startDate), "MMM d, yyyy")}
                                  {plan.endDate &&
                                    ` • Ends: ${format(new Date(plan.endDate), "MMM d, yyyy")}`}
                                </p>
                              </div>
                            </div>

                            <div className="pt-2">
                              <p className="text-sm font-medium">Diagnosis:</p>
                              <p className="text-sm text-muted-foreground line-clamp-2">
                                {plan.diagnosis}
                              </p>
                            </div>

                            <div className="flex items-center gap-2">
                              <Badge
                                variant="secondary"
                                className={getStatusColor(plan.status)}
                              >
                                {plan.status}
                              </Badge>
                              {plan.medications && (
                                <Badge variant="outline">Medications</Badge>
                              )}
                              {plan.procedures && (
                                <Badge variant="outline">Procedures</Badge>
                              )}
                            </div>
                          </div>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewPlan(plan)}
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
        <AddTreatmentPlanDialog
          open={showAddDialog}
          onOpenChange={setShowAddDialog}
          onPlanAdded={handlePlanAdded}
        />

        {selectedPlan && (
          <ViewTreatmentPlanDialog
            plan={selectedPlan}
            open={showViewDialog}
            onOpenChange={setShowViewDialog}
            onPlanUpdated={loadPlans}
          />
        )}
      </DashboardLayout>
    </ProtectedRoute>
  )
}
