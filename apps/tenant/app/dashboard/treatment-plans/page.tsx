"use client"

import { useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { Input } from "@healthai/ui"
import {
  ClipboardList,
  User,
  Calendar,
  Target,
  Activity,
  CheckCircle2,
  Clock,
  AlertCircle,
  Users,
  FileText,
  TrendingUp,
  Search,
  Plus,
} from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"

export default function TreatmentPlansPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null)

  interface TreatmentPlan {
    id: string
    diagnosis: string
    status: string
    startDate: Date
    endDate?: Date
    reviewDate?: Date
    patient: {
      id: string
      firstName: string
      lastName: string
      mrn: string
    }
    doctor: {
      firstName: string
      lastName: string
    }
    milestones: {
      id: string
      status: string
    }[]
    goals: string[]
    interventions: {
      id: string
      type: string
      status: string
    }[]
  }

  interface ClinicalPathway {
    id: string
    name: string
    specialty: string
    status: string
    description: string
    version: string
    updatedAt: Date
    steps: {
      id: string
      order: number
      title: string
      required: boolean
      description: string
      duration: number
    }[]
    outcomes: string[]
  }

  // Placeholder empty arrays since mock data doesn't exist
  const mockTreatmentPlans: TreatmentPlan[] = []
  const mockClinicalPathways: ClinicalPathway[] = []

  const filteredPlans = mockTreatmentPlans.filter((plan) => {
    const patient = plan.patient
    const doctor = plan.doctor
    const searchLower = searchQuery.toLowerCase()

    return (
      plan.diagnosis?.toLowerCase().includes(searchLower) ||
      patient?.firstName.toLowerCase().includes(searchLower) ||
      patient?.lastName.toLowerCase().includes(searchLower) ||
      doctor?.firstName.toLowerCase().includes(searchLower) ||
      doctor?.lastName.toLowerCase().includes(searchLower)
    )
  })

  const activePlans = filteredPlans.filter((p) => p.status === "active")
  const completedPlans = filteredPlans.filter((p) => p.status === "completed")

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-500"
      case "completed":
        return "bg-blue-500"
      case "on-hold":
        return "bg-yellow-500"
      case "discontinued":
        return "bg-red-500"
      default:
        return "bg-gray-500"
    }
  }

  const getMilestoneStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="h-4 w-4 text-green-600" />
      case "in-progress":
        return <Clock className="h-4 w-4 text-blue-600" />
      case "pending":
        return <AlertCircle className="h-4 w-4 text-gray-400" />
      default:
        return null
    }
  }

  const getInterventionTypeColor = (type: string) => {
    switch (type) {
      case "medication":
        return "bg-blue-100 text-blue-800"
      case "procedure":
        return "bg-purple-100 text-purple-800"
      case "therapy":
        return "bg-green-100 text-green-800"
      case "lifestyle":
        return "bg-orange-100 text-orange-800"
      case "diet":
        return "bg-yellow-100 text-yellow-800"
      case "monitoring":
        return "bg-cyan-100 text-cyan-800"
      case "education":
        return "bg-pink-100 text-pink-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Treatment Plans</h1>
              <p className="text-muted-foreground">Manage patient treatment plans and clinical pathways</p>
            </div>
            <Button className="bg-primary hover:bg-primary/90">
              <Plus className="mr-2 h-4 w-4" />
              New Treatment Plan
            </Button>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Plans</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{activePlans.length}</div>
                <p className="text-xs text-muted-foreground">Currently in treatment</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completed Plans</CardTitle>
                <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{completedPlans.length}</div>
                <p className="text-xs text-muted-foreground">Successfully completed</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Clinical Pathways</CardTitle>
                <FileText className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{mockClinicalPathways.length}</div>
                <p className="text-xs text-muted-foreground">Available protocols</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Avg. Completion</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">87%</div>
                <p className="text-xs text-muted-foreground">Milestone achievement rate</p>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <Tabs defaultValue="active" className="space-y-4">
            <div className="flex items-center justify-between">
              <TabsList>
                <TabsTrigger value="active">Active Plans ({activePlans.length})</TabsTrigger>
                <TabsTrigger value="completed">Completed ({completedPlans.length})</TabsTrigger>
                <TabsTrigger value="pathways">Clinical Pathways</TabsTrigger>
              </TabsList>

              <div className="relative w-64">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search plans..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>

            <TabsContent value="active" className="space-y-4">
              {activePlans.map((plan) => {
                const patient = plan.patient
                const doctor = plan.doctor
                const completedMilestones = plan.milestones?.filter((m) => m.status === "completed").length || 0
                const totalMilestones = plan.milestones?.length || 1
                const progress = (completedMilestones / totalMilestones) * 100

                return (
                  <Card key={plan.id} className="hover:shadow-md transition-shadow">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <CardTitle className="text-lg">{plan.diagnosis}</CardTitle>
                            <Badge className={getStatusColor(plan.status)}>{plan.status}</Badge>
                          </div>
                          <CardDescription className="flex items-center gap-4">
                            <span className="flex items-center gap-1">
                              <User className="h-3 w-3" />
                              {patient?.firstName} {patient?.lastName}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              Started {formatDate(plan.startDate)}
                            </span>
                            <span className="flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              Dr. {doctor?.firstName} {doctor?.lastName}
                            </span>
                          </CardDescription>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => setSelectedPlan(plan.id)}>
                          View Details
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Progress */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Treatment Progress</span>
                          <span className="font-medium">
                            {completedMilestones}/{totalMilestones} milestones
                          </span>
                        </div>
                        <div className="h-2 bg-secondary rounded-full overflow-hidden">
                          <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                        </div>
                      </div>

                      {/* Goals */}
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <Target className="h-4 w-4 text-primary" />
                          Treatment Goals
                        </div>
                        <div className="grid gap-2">
                          {plan.goals.slice(0, 3).map((goal, index) => (
                            <div key={index} className="flex items-start gap-2 text-sm">
                              <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                              <span className="text-muted-foreground">{goal}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Active Interventions */}
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <Activity className="h-4 w-4 text-primary" />
                          Active Interventions ({plan.interventions.filter((i) => i.status === "active").length})
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {plan.interventions
                            .filter((i) => i.status === "active")
                            .slice(0, 4)
                            .map((intervention) => (
                              <Badge
                                key={intervention.id}
                                variant="outline"
                                className={getInterventionTypeColor(intervention.type)}
                              >
                                {intervention.type}
                              </Badge>
                            ))}
                        </div>
                      </div>

                      {/* Next Review */}
                      {plan.reviewDate && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground pt-2 border-t">
                          <Calendar className="h-4 w-4" />
                          Next review: {formatDate(plan.reviewDate)}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )
              })}

              {activePlans.length === 0 && (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <ClipboardList className="h-12 w-12 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No active treatment plans found</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="completed" className="space-y-4">
              {completedPlans.map((plan) => {
                const patient = plan.patient
                const doctor = plan.doctor

                return (
                  <Card key={plan.id}>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <CardTitle className="text-lg">{plan.diagnosis}</CardTitle>
                            <Badge className={getStatusColor(plan.status)}>{plan.status}</Badge>
                          </div>
                          <CardDescription className="flex items-center gap-4">
                            <span className="flex items-center gap-1">
                              <User className="h-3 w-3" />
                              {patient?.firstName} {patient?.lastName}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {formatDate(plan.startDate)} - {plan.endDate ? formatDate(plan.endDate) : "Ongoing"}
                            </span>
                          </CardDescription>
                        </div>
                        <Button variant="outline" size="sm">
                          View Summary
                        </Button>
                      </div>
                    </CardHeader>
                  </Card>
                )
              })}

              {completedPlans.length === 0 && (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <CheckCircle2 className="h-12 w-12 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No completed treatment plans found</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="pathways" className="space-y-4">
              {mockClinicalPathways.map((pathway) => (
                <Card key={pathway.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-lg">{pathway.name}</CardTitle>
                          <Badge variant="outline">{pathway.specialty}</Badge>
                          <Badge className={pathway.status === "active" ? "bg-green-500" : "bg-gray-500"}>
                            {pathway.status}
                          </Badge>
                        </div>
                        <CardDescription>{pathway.description}</CardDescription>
                      </div>
                      <Button variant="outline" size="sm">
                        Use Pathway
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Pathway Steps */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <FileText className="h-4 w-4 text-primary" />
                        Pathway Steps ({pathway.steps.length})
                      </div>
                      <div className="space-y-2">
                        {pathway.steps.map((step) => (
                          <div key={step.id} className="flex items-start gap-3 p-3 bg-secondary/50 rounded-lg">
                            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-medium flex-shrink-0">
                              {step.order}
                            </div>
                            <div className="flex-1 space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-sm">{step.title}</span>
                                {step.required && (
                                  <Badge variant="outline" className="text-xs">
                                    Required
                                  </Badge>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground">{step.description}</p>
                              <p className="text-xs text-muted-foreground">Duration: {step.duration} minutes</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Expected Outcomes */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <TrendingUp className="h-4 w-4 text-primary" />
                        Expected Outcomes
                      </div>
                      <div className="grid gap-2">
                        {pathway.outcomes.map((outcome, index) => (
                          <div key={index} className="flex items-start gap-2 text-sm">
                            <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                            <span className="text-muted-foreground">{outcome}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Version Info */}
                    <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
                      <span>Version {pathway.version}</span>
                      <span>Last updated: {formatDate(pathway.updatedAt)}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>
          </Tabs>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}

