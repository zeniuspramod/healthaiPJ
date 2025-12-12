"use client"

import { useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Activity, AlertTriangle, Wifi, WifiOff, Plus, Settings, Bell } from "lucide-react"
import { formatDate, formatTime } from "@/lib/utils/date-utils"

// Mock medical device data
const mockDevices = [
  {
    id: "dev-1",
    name: "Ventilator #1",
    type: "Ventilator",
    location: "ICU - Room 101",
    status: "active",
    patient: "John Doe (PT001)",
    lastReading: new Date(),
    metrics: {
      respiratoryRate: 16,
      tidalVolume: 450,
      peep: 5,
      fio2: 40,
    },
    alerts: [],
  },
  {
    id: "dev-2",
    name: "Cardiac Monitor #3",
    type: "Cardiac Monitor",
    location: "ICU - Room 102",
    status: "active",
    patient: "Jane Smith (PT002)",
    lastReading: new Date(),
    metrics: {
      heartRate: 78,
      bloodPressure: "120/80",
      spo2: 98,
      temperature: 98.6,
    },
    alerts: [],
  },
  {
    id: "dev-3",
    name: "Infusion Pump #5",
    type: "Infusion Pump",
    location: "Ward A - Room 205",
    status: "warning",
    patient: "Robert Johnson (PT003)",
    lastReading: new Date(),
    metrics: {
      flowRate: 100,
      volumeInfused: 450,
      volumeRemaining: 550,
    },
    alerts: ["Low fluid level - 55% remaining"],
  },
  {
    id: "dev-4",
    name: "Ventilator #2",
    type: "Ventilator",
    location: "ICU - Room 103",
    status: "critical",
    patient: "Mary Williams (PT004)",
    lastReading: new Date(),
    metrics: {
      respiratoryRate: 24,
      tidalVolume: 380,
      peep: 8,
      fio2: 60,
    },
    alerts: ["High respiratory rate detected", "Pressure alarm triggered"],
  },
  {
    id: "dev-5",
    name: "Defibrillator #1",
    type: "Defibrillator",
    location: "Emergency Room",
    status: "standby",
    patient: null,
    lastReading: new Date(),
    metrics: {
      batteryLevel: 95,
      lastMaintenance: "2025-01-10",
    },
    alerts: [],
  },
  {
    id: "dev-6",
    name: "Cardiac Monitor #1",
    type: "Cardiac Monitor",
    location: "ICU - Room 104",
    status: "offline",
    patient: null,
    lastReading: new Date(Date.now() - 3600000),
    metrics: {},
    alerts: ["Device offline - No signal for 1 hour"],
  },
]

const mockEmergencyAlerts = [
  {
    id: "alert-1",
    type: "critical",
    device: "Ventilator #2",
    location: "ICU - Room 103",
    patient: "Mary Williams (PT004)",
    message: "High respiratory rate detected - Immediate attention required",
    timestamp: new Date(),
    status: "active",
  },
  {
    id: "alert-2",
    type: "warning",
    device: "Infusion Pump #5",
    location: "Ward A - Room 205",
    patient: "Robert Johnson (PT003)",
    message: "Low fluid level - 55% remaining",
    timestamp: new Date(Date.now() - 600000),
    status: "active",
  },
  {
    id: "alert-3",
    type: "critical",
    device: "Cardiac Monitor #1",
    location: "ICU - Room 104",
    patient: null,
    message: "Device offline - No signal detected",
    timestamp: new Date(Date.now() - 3600000),
    status: "active",
  },
  {
    id: "alert-4",
    type: "info",
    device: "Defibrillator #1",
    location: "Emergency Room",
    patient: null,
    message: "Maintenance due in 7 days",
    timestamp: new Date(Date.now() - 86400000),
    status: "acknowledged",
  },
]

export default function DevicesPage() {
  const [selectedType, setSelectedType] = useState<string>("all")

  const deviceTypes = Array.from(new Set(mockDevices.map((d) => d.type)))

  const filteredDevices = mockDevices.filter((device) => {
    return selectedType === "all" || device.type === selectedType
  })

  const activeDevices = mockDevices.filter((d) => d.status === "active").length
  const criticalAlerts = mockEmergencyAlerts.filter((a) => a.type === "critical" && a.status === "active").length
  const warningAlerts = mockEmergencyAlerts.filter((a) => a.type === "warning" && a.status === "active").length
  const offlineDevices = mockDevices.filter((d) => d.status === "offline").length

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-500"
      case "warning":
        return "bg-yellow-500"
      case "critical":
        return "bg-red-500"
      case "offline":
        return "bg-gray-500"
      case "standby":
        return "bg-blue-500"
      default:
        return "bg-gray-500"
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-600">Active</Badge>
      case "warning":
        return <Badge className="bg-yellow-600">Warning</Badge>
      case "critical":
        return <Badge className="bg-red-600">Critical</Badge>
      case "offline":
        return <Badge variant="secondary">Offline</Badge>
      case "standby":
        return <Badge className="bg-blue-600">Standby</Badge>
      default:
        return <Badge variant="secondary">{status}</Badge>
    }
  }

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Medical Devices & Emergency</h1>
              <p className="text-muted-foreground">Monitor devices and manage emergency alerts</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="gap-2 bg-transparent">
                <Settings className="h-4 w-4" />
                Configure
              </Button>
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Add Device
              </Button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Devices</CardTitle>
                <Activity className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{activeDevices}</div>
                <p className="text-xs text-muted-foreground">Out of {mockDevices.length} total</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Critical Alerts</CardTitle>
                <AlertTriangle className="h-4 w-4 text-red-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{criticalAlerts}</div>
                <p className="text-xs text-muted-foreground">Require immediate action</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Warnings</CardTitle>
                <Bell className="h-4 w-4 text-yellow-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{warningAlerts}</div>
                <p className="text-xs text-muted-foreground">Need attention</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Offline Devices</CardTitle>
                <WifiOff className="h-4 w-4 text-gray-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{offlineDevices}</div>
                <p className="text-xs text-muted-foreground">Connection lost</p>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="devices" className="space-y-4">
            <TabsList>
              <TabsTrigger value="devices">Device Monitor</TabsTrigger>
              <TabsTrigger value="alerts">Emergency Alerts</TabsTrigger>
              <TabsTrigger value="integrations">Integrations</TabsTrigger>
            </TabsList>

            {/* Device Monitor */}
            <TabsContent value="devices" className="space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Connected Devices</CardTitle>
                      <CardDescription>Real-time monitoring of medical devices</CardDescription>
                    </div>
                    <select
                      value={selectedType}
                      onChange={(e) => setSelectedType(e.target.value)}
                      className="rounded-md border border-input bg-background px-3 py-2"
                    >
                      <option value="all">All Device Types</option>
                      {deviceTypes.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>
                </CardHeader>
              </Card>

              <div className="grid gap-4 md:grid-cols-2">
                {filteredDevices.map((device) => (
                  <Card key={device.id} className={device.status === "critical" ? "border-red-500 border-2" : ""}>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`h-3 w-3 rounded-full ${getStatusColor(device.status)} animate-pulse`} />
                          <div>
                            <CardTitle className="text-lg">{device.name}</CardTitle>
                            <p className="text-sm text-muted-foreground">{device.type}</p>
                          </div>
                        </div>
                        {getStatusBadge(device.status)}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Location:</span>
                          <span className="font-medium">{device.location}</span>
                        </div>
                        {device.patient && (
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Patient:</span>
                            <span className="font-medium">{device.patient}</span>
                          </div>
                        )}
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Last Reading:</span>
                          <span className="font-medium">{formatTime(device.lastReading)}</span>
                        </div>
                      </div>

                      {Object.keys(device.metrics).length > 0 && (
                        <div className="border-t pt-3">
                          <p className="text-sm font-medium mb-2">Current Metrics</p>
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            {Object.entries(device.metrics).map(([key, value]) => (
                              <div key={key} className="flex flex-col">
                                <span className="text-muted-foreground text-xs capitalize">
                                  {key.replace(/([A-Z])/g, " $1").trim()}
                                </span>
                                <span className="font-medium">{value}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {device.alerts.length > 0 && (
                        <div className="border-t pt-3">
                          <div className="space-y-2">
                            {device.alerts.map((alert, index) => (
                              <div key={index} className="flex items-start gap-2 text-sm">
                                <AlertTriangle className="h-4 w-4 text-red-600 mt-0.5" />
                                <span className="text-red-600">{alert}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex gap-2 pt-2">
                        <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                          View Details
                        </Button>
                        <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                          Configure
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            {/* Emergency Alerts */}
            <TabsContent value="alerts" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Emergency Alerts</CardTitle>
                  <CardDescription>Active alerts requiring attention</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {mockEmergencyAlerts.map((alert) => (
                      <Card
                        key={alert.id}
                        className={
                          alert.type === "critical"
                            ? "border-red-500 border-2"
                            : alert.type === "warning"
                              ? "border-yellow-500 border-2"
                              : ""
                        }
                      >
                        <CardContent className="pt-6">
                          <div className="flex items-start justify-between">
                            <div className="flex items-start gap-3 flex-1">
                              {alert.type === "critical" && <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5" />}
                              {alert.type === "warning" && <Bell className="h-5 w-5 text-yellow-600 mt-0.5" />}
                              {alert.type === "info" && <Activity className="h-5 w-5 text-blue-600 mt-0.5" />}
                              <div className="space-y-2 flex-1">
                                <div className="flex items-center gap-2">
                                  <Badge
                                    variant={
                                      alert.type === "critical"
                                        ? "destructive"
                                        : alert.type === "warning"
                                          ? "default"
                                          : "secondary"
                                    }
                                    className={alert.type === "warning" ? "bg-yellow-600" : ""}
                                  >
                                    {alert.type}
                                  </Badge>
                                  <Badge variant="outline">{alert.status}</Badge>
                                </div>
                                <div>
                                  <p className="font-medium">{alert.message}</p>
                                  <p className="text-sm text-muted-foreground mt-1">
                                    {alert.device} - {alert.location}
                                  </p>
                                  {alert.patient && (
                                    <p className="text-sm text-muted-foreground">Patient: {alert.patient}</p>
                                  )}
                                  <p className="text-xs text-muted-foreground mt-1">
                                    {formatTime(alert.timestamp)} - {formatDate(alert.timestamp)}
                                  </p>
                                </div>
                              </div>
                            </div>
                            {alert.status === "active" && (
                              <div className="flex gap-2">
                                <Button size="sm" variant="default">
                                  Acknowledge
                                </Button>
                                <Button size="sm" variant="outline">
                                  Resolve
                                </Button>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Integrations */}
            <TabsContent value="integrations" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Device Integrations</CardTitle>
                  <CardDescription>Manage connections to medical device systems</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2">
                    <Card>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">Philips IntelliVue</CardTitle>
                          <Badge className="bg-green-600">Connected</Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <p className="text-sm text-muted-foreground">Patient monitoring system integration</p>
                        <div className="flex items-center gap-2 text-sm">
                          <Wifi className="h-4 w-4 text-green-600" />
                          <span>12 devices connected</span>
                        </div>
                        <div className="flex gap-2 pt-2">
                          <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                            Configure
                          </Button>
                          <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                            Test
                          </Button>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">GE Healthcare CARESCAPE</CardTitle>
                          <Badge className="bg-green-600">Connected</Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <p className="text-sm text-muted-foreground">Vital signs monitoring integration</p>
                        <div className="flex items-center gap-2 text-sm">
                          <Wifi className="h-4 w-4 text-green-600" />
                          <span>8 devices connected</span>
                        </div>
                        <div className="flex gap-2 pt-2">
                          <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                            Configure
                          </Button>
                          <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                            Test
                          </Button>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">Medtronic CareLink</CardTitle>
                          <Badge variant="secondary">Disconnected</Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <p className="text-sm text-muted-foreground">Cardiac device monitoring</p>
                        <div className="flex items-center gap-2 text-sm">
                          <WifiOff className="h-4 w-4 text-gray-600" />
                          <span>Not connected</span>
                        </div>
                        <div className="flex gap-2 pt-2">
                          <Button size="sm" className="flex-1">
                            Connect
                          </Button>
                          <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                            Setup
                          </Button>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">Baxter Infusion Systems</CardTitle>
                          <Badge className="bg-green-600">Connected</Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <p className="text-sm text-muted-foreground">Infusion pump management</p>
                        <div className="flex items-center gap-2 text-sm">
                          <Wifi className="h-4 w-4 text-green-600" />
                          <span>15 devices connected</span>
                        </div>
                        <div className="flex gap-2 pt-2">
                          <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                            Configure
                          </Button>
                          <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                            Test
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
