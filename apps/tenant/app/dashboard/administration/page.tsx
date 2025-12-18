"use client"

import { useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Building2,
  Settings,
  FileText,
  Shield,
  Database,
  Bell,
  Users,
  Calendar,
  Activity,
  CheckCircle,
  AlertCircle,
  Download,
} from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"

// Placeholder data - will be replaced with API calls
const mockDepartments: any[] = []
const mockHospitalInfo = {
  name: "City General Hospital",
  address: "123 Medical Center Drive, Healthcare City, HC 12345",
  phone: "(555) 123-4567",
  email: "info@citygeneralhospital.com",
  license: "HOS-2024-CGH-001",
  accreditation: "Joint Commission Accredited",
  capacity: 500,
  established: "1985",
}

const mockComplianceReports = [
  {
    id: "comp-1",
    title: "HIPAA Compliance Audit",
    status: "completed",
    date: new Date("2025-01-10"),
    score: 98,
    findings: 2,
  },
  {
    id: "comp-2",
    title: "Fire Safety Inspection",
    status: "completed",
    date: new Date("2025-01-05"),
    score: 100,
    findings: 0,
  },
  {
    id: "comp-3",
    title: "Infection Control Review",
    status: "in-progress",
    date: new Date("2025-01-15"),
    score: null,
    findings: null,
  },
  {
    id: "comp-4",
    title: "Equipment Maintenance Audit",
    status: "scheduled",
    date: new Date("2025-01-20"),
    score: null,
    findings: null,
  },
]

const mockAuditLogs = [
  {
    id: "log-1",
    action: "User Login",
    user: "Dr. Sarah Johnson",
    timestamp: new Date(),
    details: "Successful login from IP 192.168.1.100",
    severity: "info",
  },
  {
    id: "log-2",
    action: "Patient Record Access",
    user: "Nurse Emily Davis",
    timestamp: new Date(Date.now() - 300000),
    details: "Accessed patient record PT001",
    severity: "info",
  },
  {
    id: "log-3",
    action: "Failed Login Attempt",
    user: "Unknown",
    timestamp: new Date(Date.now() - 600000),
    details: "Failed login attempt from IP 203.0.113.45",
    severity: "warning",
  },
  {
    id: "log-4",
    action: "System Configuration Change",
    user: "Admin User",
    timestamp: new Date(Date.now() - 900000),
    details: "Updated security settings",
    severity: "critical",
  },
]

const mockSystemMetrics = {
  uptime: "99.98%",
  activeUsers: 247,
  totalPatients: 1842,
  storageUsed: "2.4 TB",
  storageTotal: "10 TB",
  backupStatus: "Completed",
  lastBackup: new Date(Date.now() - 3600000),
}

export default function AdministrationPage() {
  const [selectedTab, setSelectedTab] = useState("overview")

  return (
    <ProtectedRoute allowedRoles={["admin", "super_admin"]}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Hospital Administration</h1>
              <p className="text-muted-foreground">Manage hospital settings, compliance, and operations</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="gap-2 bg-transparent">
                <Download className="h-4 w-4" />
                Export Report
              </Button>
              <Button className="gap-2">
                <Settings className="h-4 w-4" />
                Settings
              </Button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">System Uptime</CardTitle>
                <Activity className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{mockSystemMetrics.uptime}</div>
                <p className="text-xs text-muted-foreground">Last 30 days</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Users</CardTitle>
                <Users className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{mockSystemMetrics.activeUsers}</div>
                <p className="text-xs text-muted-foreground">Currently online</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Patients</CardTitle>
                <Users className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{mockSystemMetrics.totalPatients}</div>
                <p className="text-xs text-muted-foreground">In database</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Storage Used</CardTitle>
                <Database className="h-4 w-4 text-orange-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{mockSystemMetrics.storageUsed}</div>
                <p className="text-xs text-muted-foreground">
                  of {mockSystemMetrics.storageTotal} (
                  {(
                    (Number.parseFloat(mockSystemMetrics.storageUsed) /
                      Number.parseFloat(mockSystemMetrics.storageTotal)) *
                    100
                  ).toFixed(0)}
                  %)
                </p>
              </CardContent>
            </Card>
          </div>

          <Tabs value={selectedTab} onValueChange={(val) => setSelectedTab(val)} className="space-y-4">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="departments">Departments</TabsTrigger>
              <TabsTrigger value="compliance">Compliance</TabsTrigger>
              <TabsTrigger value="audit">Audit Logs</TabsTrigger>
              <TabsTrigger value="system">System</TabsTrigger>
            </TabsList>

            {/* Overview */}
            <TabsContent value="overview" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Hospital Information</CardTitle>
                    <CardDescription>Basic hospital details and credentials</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Name:</span>
                        <span className="font-medium">{mockHospitalInfo.name}</span>
                      </div>
                      <div className="flex items-start justify-between text-sm">
                        <span className="text-muted-foreground">Address:</span>
                        <span className="font-medium text-right max-w-xs">{mockHospitalInfo.address}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Phone:</span>
                        <span className="font-medium">{mockHospitalInfo.phone}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Email:</span>
                        <span className="font-medium">{mockHospitalInfo.email}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">License:</span>
                        <span className="font-medium">{mockHospitalInfo.license}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Accreditation:</span>
                        <Badge className="bg-green-600">{mockHospitalInfo.accreditation}</Badge>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Capacity:</span>
                        <span className="font-medium">{mockHospitalInfo.capacity} beds</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Established:</span>
                        <span className="font-medium">{mockHospitalInfo.established}</span>
                      </div>
                    </div>
                    <Button className="w-full mt-4">Edit Information</Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                    <CardDescription>Common administrative tasks</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Button variant="outline" className="w-full justify-start gap-2 bg-transparent">
                      <Users className="h-4 w-4" />
                      Manage Staff Permissions
                    </Button>
                    <Button variant="outline" className="w-full justify-start gap-2 bg-transparent">
                      <FileText className="h-4 w-4" />
                      Generate Reports
                    </Button>
                    <Button variant="outline" className="w-full justify-start gap-2 bg-transparent">
                      <Database className="h-4 w-4" />
                      Backup Database
                    </Button>
                    <Button variant="outline" className="w-full justify-start gap-2 bg-transparent">
                      <Shield className="h-4 w-4" />
                      Security Settings
                    </Button>
                    <Button variant="outline" className="w-full justify-start gap-2 bg-transparent">
                      <Bell className="h-4 w-4" />
                      Notification Settings
                    </Button>
                    <Button variant="outline" className="w-full justify-start gap-2 bg-transparent">
                      <Calendar className="h-4 w-4" />
                      Schedule Maintenance
                    </Button>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Compliance Reports</CardTitle>
                  <CardDescription>Latest compliance and audit reports</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {mockComplianceReports.slice(0, 3).map((report) => (
                      <div key={report.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          {report.status === "completed" && <CheckCircle className="h-5 w-5 text-green-600" />}
                          {report.status === "in-progress" && <Activity className="h-5 w-5 text-blue-600" />}
                          {report.status === "scheduled" && <Calendar className="h-5 w-5 text-gray-600" />}
                          <div>
                            <p className="font-medium">{report.title}</p>
                            <p className="text-sm text-muted-foreground">{formatDate(report.date)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {report.score !== null && (
                            <div className="text-right">
                              <p className="text-lg font-bold">{report.score}%</p>
                              <p className="text-xs text-muted-foreground">{report.findings} findings</p>
                            </div>
                          )}
                          <Badge
                            variant={
                              report.status === "completed"
                                ? "default"
                                : report.status === "in-progress"
                                  ? "secondary"
                                  : "outline"
                            }
                            className={report.status === "completed" ? "bg-green-600" : ""}
                          >
                            {report.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Departments */}
            <TabsContent value="departments" className="space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Department Management</CardTitle>
                      <CardDescription>Manage hospital departments and their settings</CardDescription>
                    </div>
                    <Button className="gap-2">
                      <Building2 className="h-4 w-4" />
                      Add Department
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2">
                    {mockDepartments.map((dept) => (
                      <Card key={dept.id}>
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div>
                              <CardTitle className="text-base">{dept.name}</CardTitle>
                              <CardDescription className="text-xs">{dept.description}</CardDescription>
                            </div>
                            <Badge variant="default">Active</Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Head:</span>
                            <span className="font-medium text-xs">{dept.headOfDepartment}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Location:</span>
                            <span className="text-xs">{dept.location}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Contact:</span>
                            <span className="text-xs">{dept.contactNumber}</span>
                          </div>
                          <div className="flex gap-2 pt-2">
                            <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                              Edit
                            </Button>
                            <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                              View Staff
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Compliance */}
            <TabsContent value="compliance" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Compliance & Audits</CardTitle>
                  <CardDescription>Track compliance reports and regulatory audits</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {mockComplianceReports.map((report) => (
                      <Card key={report.id}>
                        <CardContent className="pt-6">
                          <div className="flex items-start justify-between">
                            <div className="space-y-2 flex-1">
                              <div className="flex items-center gap-2">
                                <h3 className="font-semibold">{report.title}</h3>
                                <Badge
                                  variant={
                                    report.status === "completed"
                                      ? "default"
                                      : report.status === "in-progress"
                                        ? "secondary"
                                        : "outline"
                                  }
                                  className={report.status === "completed" ? "bg-green-600" : ""}
                                >
                                  {report.status}
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground">
                                {report.status === "scheduled" ? "Scheduled for" : "Completed on"}{" "}
                                {formatDate(report.date)}
                              </p>
                              {report.score !== null && (
                                <div className="flex items-center gap-4 text-sm">
                                  <div>
                                    <span className="text-muted-foreground">Score: </span>
                                    <span className="font-bold text-lg">{report.score}%</span>
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">Findings: </span>
                                    <span className="font-medium">{report.findings}</span>
                                  </div>
                                </div>
                              )}
                            </div>
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm">
                                View Report
                              </Button>
                              {report.status === "scheduled" && <Button size="sm">Start Audit</Button>}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Audit Logs */}
            <TabsContent value="audit" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>System Audit Logs</CardTitle>
                  <CardDescription>Track all system activities and user actions</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {mockAuditLogs.map((log) => (
                      <div key={log.id} className="flex items-start justify-between p-3 border rounded-lg">
                        <div className="flex items-start gap-3 flex-1">
                          {log.severity === "critical" && <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />}
                          {log.severity === "warning" && <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />}
                          {log.severity === "info" && <Activity className="h-5 w-5 text-blue-600 mt-0.5" />}
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-medium">{log.action}</p>
                              <Badge
                                variant={
                                  log.severity === "critical"
                                    ? "destructive"
                                    : log.severity === "warning"
                                      ? "default"
                                      : "secondary"
                                }
                                className={log.severity === "warning" ? "bg-yellow-600" : ""}
                              >
                                {log.severity}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">
                              User: {log.user} | {log.details}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">{log.timestamp.toLocaleString()}</p>
                          </div>
                        </div>
                        <Button variant="ghost" size="sm">
                          Details
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* System */}
            <TabsContent value="system" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>System Status</CardTitle>
                    <CardDescription>Current system health and performance</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Uptime:</span>
                      <Badge className="bg-green-600">{mockSystemMetrics.uptime}</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Active Users:</span>
                      <span className="font-medium">{mockSystemMetrics.activeUsers}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Storage Used:</span>
                      <span className="font-medium">
                        {mockSystemMetrics.storageUsed} / {mockSystemMetrics.storageTotal}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Last Backup:</span>
                      <span className="font-medium">{mockSystemMetrics.lastBackup.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Backup Status:</span>
                      <Badge className="bg-green-600">{mockSystemMetrics.backupStatus}</Badge>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>System Actions</CardTitle>
                    <CardDescription>Manage system operations</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Button variant="outline" className="w-full justify-start gap-2 bg-transparent">
                      <Database className="h-4 w-4" />
                      Run Backup Now
                    </Button>
                    <Button variant="outline" className="w-full justify-start gap-2 bg-transparent">
                      <Activity className="h-4 w-4" />
                      System Health Check
                    </Button>
                    <Button variant="outline" className="w-full justify-start gap-2 bg-transparent">
                      <FileText className="h-4 w-4" />
                      Generate System Report
                    </Button>
                    <Button variant="outline" className="w-full justify-start gap-2 bg-transparent">
                      <Settings className="h-4 w-4" />
                      Advanced Settings
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full justify-start gap-2 text-red-600 hover:text-red-700 bg-transparent"
                    >
                      <AlertCircle className="h-4 w-4" />
                      Emergency Shutdown
                    </Button>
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
