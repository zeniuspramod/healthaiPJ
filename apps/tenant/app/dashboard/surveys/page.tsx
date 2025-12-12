"use client"

import { useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ClipboardList, Plus, Search, BarChart3, Users, TrendingUp, FileText, CheckCircle2, Clock } from "lucide-react"
import { mockSurveys, mockSurveyResponses, getSurveyResponsesBySurvey } from "@/lib/mock-data"
import type { Survey } from "@/lib/types"

export default function SurveysPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedSurvey, setSelectedSurvey] = useState<Survey | null>(null)

  const filteredSurveys = mockSurveys.filter(
    (survey) =>
      survey.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      survey.description.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const activeSurveys = mockSurveys.filter((s) => s.status === "active")
  const totalResponses = mockSurveyResponses.length
  const avgSatisfaction = (
    mockSurveyResponses.reduce((sum, r) => sum + (r.score || 0), 0) / mockSurveyResponses.length
  ).toFixed(1)

  const getSurveyStats = (surveyId: string) => {
    const responses = getSurveyResponsesBySurvey(surveyId)
    const avgScore = responses.length
      ? (responses.reduce((sum, r) => sum + (r.score || 0), 0) / responses.length).toFixed(1)
      : "N/A"
    return {
      responses: responses.length,
      avgScore,
    }
  }

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Survey Management</h1>
              <p className="text-muted-foreground">Create and manage patient surveys</p>
            </div>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Survey
            </Button>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Surveys</CardTitle>
                <ClipboardList className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{activeSurveys.length}</div>
                <p className="text-xs text-muted-foreground">Currently running</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Responses</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalResponses}</div>
                <p className="text-xs text-muted-foreground">All time</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Avg Satisfaction</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{avgSatisfaction}/5</div>
                <p className="text-xs text-muted-foreground">Patient rating</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
                <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">87%</div>
                <p className="text-xs text-muted-foreground">Survey completion</p>
              </CardContent>
            </Card>
          </div>

          {/* Search */}
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search surveys..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Surveys List */}
          <Tabs defaultValue="all" className="space-y-4">
            <TabsList>
              <TabsTrigger value="all">All Surveys</TabsTrigger>
              <TabsTrigger value="active">Active</TabsTrigger>
              <TabsTrigger value="draft">Draft</TabsTrigger>
              <TabsTrigger value="completed">Completed</TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {filteredSurveys.map((survey) => {
                  const stats = getSurveyStats(survey.id)
                  return (
                    <Card key={survey.id} className="hover:shadow-md transition-shadow">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <CardTitle className="text-lg">{survey.title}</CardTitle>
                            <CardDescription>{survey.description}</CardDescription>
                          </div>
                          <Badge
                            variant={
                              survey.status === "active"
                                ? "default"
                                : survey.status === "draft"
                                  ? "secondary"
                                  : "outline"
                            }
                          >
                            {survey.status}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="flex items-center gap-4 text-sm">
                          <div className="flex items-center gap-1">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            <span>{survey.questions.length} questions</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Users className="h-4 w-4 text-muted-foreground" />
                            <span>{stats.responses} responses</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <BarChart3 className="h-4 w-4 text-muted-foreground" />
                            <span>Avg: {stats.avgScore}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          <span>Created {new Date(survey.createdAt).toLocaleDateString()}</span>
                        </div>

                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                            View Results
                          </Button>
                          <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                            Edit
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </TabsContent>

            <TabsContent value="active">
              <div className="grid gap-4 md:grid-cols-2">
                {filteredSurveys
                  .filter((s) => s.status === "active")
                  .map((survey) => {
                    const stats = getSurveyStats(survey.id)
                    return (
                      <Card key={survey.id}>
                        <CardHeader>
                          <CardTitle>{survey.title}</CardTitle>
                          <CardDescription>{survey.description}</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2 text-sm">
                            <div>Responses: {stats.responses}</div>
                            <div>Avg Score: {stats.avgScore}</div>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
              </div>
            </TabsContent>

            <TabsContent value="draft">
              <p className="text-muted-foreground">No draft surveys</p>
            </TabsContent>

            <TabsContent value="completed">
              <p className="text-muted-foreground">No completed surveys</p>
            </TabsContent>
          </Tabs>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
