"use client"

import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Brain,
  Activity,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Clock,
  DollarSign,
  FileText,
  Sparkles,
  Plus,
} from "lucide-react"
import { useState } from "react"

export default function ClinicalAIPage() {
  const [selectedPatient, setSelectedPatient] = useState("")
  const [symptoms, setSymptoms] = useState("")
  const [labReportFile, setLabReportFile] = useState<string>("")

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-[#1E3A5F]">AI Clinical Assistant</h1>
            <p className="text-muted-foreground">AI-powered clinical decision support and analysis</p>
          </div>

          <Tabs defaultValue="symptoms" className="space-y-6">
            <TabsList>
              <TabsTrigger value="symptoms">Symptom Analysis</TabsTrigger>
              <TabsTrigger value="lab-analysis">Lab Report Analysis</TabsTrigger>
              <TabsTrigger value="recommendations">Treatment Recommendations</TabsTrigger>
              <TabsTrigger value="costs">Treatment Costs</TabsTrigger>
            </TabsList>

            <TabsContent value="symptoms" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-[#FF6B35]" />
                    Symptom Capture & Analysis
                  </CardTitle>
                  <CardDescription>Record patient symptoms and get AI-powered analysis</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Select Patient</Label>
                    <Select value={selectedPatient} onValueChange={setSelectedPatient}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a patient" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="patient-1">John Smith - MRN: 12345</SelectItem>
                        <SelectItem value="patient-2">Sarah Johnson - MRN: 12346</SelectItem>
                        <SelectItem value="patient-3">Michael Brown - MRN: 12347</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Describe Symptoms</Label>
                    <Textarea
                      placeholder="Enter patient symptoms, duration, severity, and any relevant details..."
                      value={symptoms}
                      onChange={(e) => setSymptoms(e.target.value)}
                      rows={6}
                    />
                  </div>

                  <Button className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                    <Sparkles className="mr-2 h-4 w-4" />
                    Analyze Symptoms with AI
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Symptom Analyses</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[
                      {
                        patient: "John Smith",
                        symptoms: "Persistent cough, fever, fatigue",
                        analysis: "Possible respiratory infection",
                        confidence: 92,
                        recommendations: ["Chest X-ray", "CBC test", "Prescribe antibiotics"],
                        timestamp: "2 hours ago",
                      },
                      {
                        patient: "Sarah Johnson",
                        symptoms: "Severe headache, nausea, light sensitivity",
                        analysis: "Migraine with aura",
                        confidence: 88,
                        recommendations: ["Prescribe triptans", "Recommend rest", "Follow-up in 1 week"],
                        timestamp: "5 hours ago",
                      },
                      {
                        patient: "Michael Brown",
                        symptoms: "Joint pain, morning stiffness, swelling",
                        analysis: "Rheumatoid arthritis suspected",
                        confidence: 85,
                        recommendations: ["Rheumatology referral", "RF and anti-CCP tests", "NSAIDs"],
                        timestamp: "1 day ago",
                      },
                    ].map((item, index) => (
                      <div key={index} className="border rounded-lg p-4 space-y-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-semibold text-[#1E3A5F]">{item.patient}</p>
                            <p className="text-sm text-muted-foreground">{item.symptoms}</p>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {item.timestamp}
                          </Badge>
                        </div>

                        <div className="bg-[#F1F5F9] p-3 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-sm font-medium text-[#1E3A5F]">AI Analysis</p>
                            <Badge className="bg-[#FF6B35]">{item.confidence}% confidence</Badge>
                          </div>
                          <p className="text-sm">{item.analysis}</p>
                        </div>

                        <div>
                          <p className="text-sm font-medium text-[#1E3A5F] mb-2">Recommendations</p>
                          <div className="flex flex-wrap gap-2">
                            {item.recommendations.map((rec, i) => (
                              <Badge key={i} variant="secondary">
                                {rec}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="lab-analysis" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-[#FF6B35]" />
                    Lab Report AI Analysis
                  </CardTitle>
                  <CardDescription>Upload lab reports for AI-powered interpretation</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Select Patient</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a patient" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="patient-1">John Smith - MRN: 12345</SelectItem>
                        <SelectItem value="patient-2">Sarah Johnson - MRN: 12346</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Upload Lab Report</Label>
                    <div className="border-2 border-dashed rounded-lg p-8 text-center">
                      <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground mb-2">Drag and drop lab report or click to browse</p>
                      <Button variant="outline" size="sm">
                        Choose File
                      </Button>
                    </div>
                  </div>

                  <Button className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                    <Brain className="mr-2 h-4 w-4" />
                    Analyze Lab Report with AI
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Lab Analyses</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[
                      {
                        patient: "John Smith",
                        test: "Complete Blood Count (CBC)",
                        date: "2024-01-15",
                        findings: [
                          { parameter: "WBC", value: "12.5", normal: "4.5-11.0", status: "high" },
                          { parameter: "Hemoglobin", value: "13.8", normal: "13.5-17.5", status: "normal" },
                          { parameter: "Platelets", value: "245", normal: "150-400", status: "normal" },
                        ],
                        aiInsights:
                          "Elevated WBC count suggests possible infection or inflammation. Recommend clinical correlation with symptoms.",
                        criticalFlags: 1,
                      },
                      {
                        patient: "Sarah Johnson",
                        test: "Lipid Panel",
                        date: "2024-01-14",
                        findings: [
                          { parameter: "Total Cholesterol", value: "245", normal: "<200", status: "high" },
                          { parameter: "LDL", value: "165", normal: "<100", status: "high" },
                          { parameter: "HDL", value: "45", normal: ">40", status: "normal" },
                          { parameter: "Triglycerides", value: "180", normal: "<150", status: "high" },
                        ],
                        aiInsights:
                          "Elevated cholesterol and LDL levels indicate cardiovascular risk. Recommend lifestyle modifications and consider statin therapy.",
                        criticalFlags: 0,
                      },
                    ].map((report, index) => (
                      <div key={index} className="border rounded-lg p-4 space-y-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-semibold text-[#1E3A5F]">{report.patient}</p>
                            <p className="text-sm text-muted-foreground">{report.test}</p>
                          </div>
                          <div className="text-right">
                            <Badge variant="outline">{report.date}</Badge>
                            {report.criticalFlags > 0 && (
                              <Badge variant="destructive" className="ml-2">
                                {report.criticalFlags} Critical
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="space-y-2">
                          {report.findings.map((finding, i) => (
                            <div key={i} className="flex items-center justify-between text-sm">
                              <span className="font-medium">{finding.parameter}</span>
                              <div className="flex items-center gap-2">
                                <span>{finding.value}</span>
                                <span className="text-muted-foreground text-xs">({finding.normal})</span>
                                {finding.status === "high" ? (
                                  <AlertCircle className="h-4 w-4 text-destructive" />
                                ) : (
                                  <CheckCircle className="h-4 w-4 text-green-600" />
                                )}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="bg-blue-50 p-3 rounded-lg">
                          <div className="flex items-start gap-2">
                            <Brain className="h-5 w-5 text-blue-600 mt-0.5" />
                            <div>
                              <p className="text-sm font-medium text-blue-900 mb-1">AI Insights</p>
                              <p className="text-sm text-blue-800">{report.aiInsights}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="recommendations" className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-[#FF6B35]" />
                      AI Treatment Recommendations
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {[
                        {
                          condition: "Type 2 Diabetes",
                          patient: "John Smith",
                          recommendations: [
                            "Start Metformin 500mg twice daily",
                            "Lifestyle modifications: diet and exercise",
                            "HbA1c monitoring every 3 months",
                            "Referral to diabetes educator",
                          ],
                          confidence: 94,
                          evidence: "Based on ADA guidelines 2024",
                        },
                        {
                          condition: "Hypertension",
                          patient: "Sarah Johnson",
                          recommendations: [
                            "Initiate ACE inhibitor therapy",
                            "Sodium restriction (<2g/day)",
                            "Regular BP monitoring",
                            "Cardiovascular risk assessment",
                          ],
                          confidence: 91,
                          evidence: "Based on ACC/AHA guidelines",
                        },
                      ].map((item, index) => (
                        <div key={index} className="border rounded-lg p-4 space-y-3">
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-semibold text-[#1E3A5F]">{item.condition}</p>
                              <p className="text-sm text-muted-foreground">{item.patient}</p>
                            </div>
                            <Badge className="bg-[#FF6B35]">{item.confidence}%</Badge>
                          </div>

                          <div className="space-y-2">
                            {item.recommendations.map((rec, i) => (
                              <div key={i} className="flex items-start gap-2">
                                <CheckCircle className="h-4 w-4 text-green-600 mt-0.5" />
                                <p className="text-sm">{rec}</p>
                              </div>
                            ))}
                          </div>

                          <div className="text-xs text-muted-foreground italic">{item.evidence}</div>

                          <div className="flex gap-2">
                            <Button size="sm" className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                              Apply Recommendations
                            </Button>
                            <Button size="sm" variant="outline">
                              View Details
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-[#FF6B35]" />
                      Clinical Pathways
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {[
                        {
                          pathway: "Post-Surgical Recovery",
                          steps: 5,
                          duration: "2 weeks",
                          compliance: 85,
                        },
                        {
                          pathway: "Cardiac Rehabilitation",
                          steps: 8,
                          duration: "12 weeks",
                          compliance: 92,
                        },
                        {
                          pathway: "Diabetes Management",
                          steps: 6,
                          duration: "Ongoing",
                          compliance: 78,
                        },
                      ].map((pathway, index) => (
                        <div key={index} className="border rounded-lg p-4 space-y-2">
                          <div className="flex items-center justify-between">
                            <p className="font-semibold text-[#1E3A5F]">{pathway.pathway}</p>
                            <Badge variant="outline">{pathway.steps} steps</Badge>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              {pathway.duration}
                            </div>
                            <div className="flex items-center gap-1">
                              <TrendingUp className="h-4 w-4" />
                              {pathway.compliance}% compliance
                            </div>
                          </div>
                          <Button size="sm" variant="outline" className="w-full bg-transparent">
                            View Pathway
                          </Button>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="costs" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-[#FF6B35]" />
                    Treatment Cost Management
                  </CardTitle>
                  <CardDescription>Manage treatment costs and pricing</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex gap-4">
                      <div className="flex-1">
                        <Input placeholder="Search treatments..." />
                      </div>
                      <Button className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                        <Plus className="mr-2 h-4 w-4" />
                        Add Treatment
                      </Button>
                    </div>

                    <div className="border rounded-lg overflow-hidden">
                      <table className="w-full">
                        <thead className="bg-[#F1F5F9]">
                          <tr>
                            <th className="text-left p-3 text-sm font-medium text-[#1E3A5F]">Treatment</th>
                            <th className="text-left p-3 text-sm font-medium text-[#1E3A5F]">Category</th>
                            <th className="text-right p-3 text-sm font-medium text-[#1E3A5F]">Base Cost</th>
                            <th className="text-right p-3 text-sm font-medium text-[#1E3A5F]">Insurance Rate</th>
                            <th className="text-right p-3 text-sm font-medium text-[#1E3A5F]">Self-Pay Rate</th>
                            <th className="text-center p-3 text-sm font-medium text-[#1E3A5F]">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {[
                            {
                              name: "General Consultation",
                              category: "Outpatient",
                              base: 150,
                              insurance: 120,
                              selfPay: 180,
                            },
                            {
                              name: "Specialist Consultation",
                              category: "Outpatient",
                              base: 250,
                              insurance: 200,
                              selfPay: 300,
                            },
                            {
                              name: "CT Scan",
                              category: "Diagnostic",
                              base: 800,
                              insurance: 650,
                              selfPay: 950,
                            },
                            {
                              name: "MRI Scan",
                              category: "Diagnostic",
                              base: 1200,
                              insurance: 950,
                              selfPay: 1400,
                            },
                            {
                              name: "Minor Surgery",
                              category: "Surgical",
                              base: 3500,
                              insurance: 2800,
                              selfPay: 4200,
                            },
                          ].map((treatment, index) => (
                            <tr key={index} className="border-t">
                              <td className="p-3 text-sm font-medium">{treatment.name}</td>
                              <td className="p-3 text-sm">
                                <Badge variant="outline">{treatment.category}</Badge>
                              </td>
                              <td className="p-3 text-sm text-right">${treatment.base}</td>
                              <td className="p-3 text-sm text-right">${treatment.insurance}</td>
                              <td className="p-3 text-sm text-right">${treatment.selfPay}</td>
                              <td className="p-3 text-center">
                                <Button size="sm" variant="ghost">
                                  Edit
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="grid gap-6 md:grid-cols-3">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Specialist Rates</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {[
                        { specialty: "Cardiology", rate: 350 },
                        { specialty: "Neurology", rate: 400 },
                        { specialty: "Orthopedics", rate: 325 },
                        { specialty: "Dermatology", rate: 275 },
                      ].map((item, index) => (
                        <div key={index} className="flex items-center justify-between">
                          <span className="text-sm">{item.specialty}</span>
                          <span className="font-semibold">${item.rate}/hr</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Procedure Costs</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {[
                        { procedure: "Appendectomy", cost: 8500 },
                        { procedure: "Knee Replacement", cost: 35000 },
                        { procedure: "Cataract Surgery", cost: 4500 },
                        { procedure: "Hernia Repair", cost: 6200 },
                      ].map((item, index) => (
                        <div key={index} className="flex items-center justify-between">
                          <span className="text-sm">{item.procedure}</span>
                          <span className="font-semibold">${item.cost.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Room Rates</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {[
                        { type: "General Ward", rate: 250 },
                        { type: "Semi-Private", rate: 450 },
                        { type: "Private Room", rate: 750 },
                        { type: "ICU", rate: 1500 },
                      ].map((item, index) => (
                        <div key={index} className="flex items-center justify-between">
                          <span className="text-sm">{item.type}</span>
                          <span className="font-semibold">${item.rate}/day</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
