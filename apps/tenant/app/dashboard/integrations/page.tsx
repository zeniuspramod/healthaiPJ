"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { IntegrationConfigService } from "@/lib/services/integration-config-service"
import { useSession } from "next-auth/react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  MessageSquare,
  Brain,
  Link2,
  Shield,
  Mail,
  CreditCard,
  Search,
  Plus,
  Settings,
  Activity,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  Video,
  Trash2,
  Star,
  ArrowDownFromLine,
  AlertTriangle,
  Info,
} from "lucide-react"
import { toast } from "sonner"
import type { IntegrationCategory } from "@/lib/integrations/types"
import { AssignmentNotificationBanner } from "@/components/integrations/assignment-notification-banner"

const categoryIcons = {
  communication: MessageSquare,
  "llm": Brain,
  "sms": MessageSquare,
  "voice": MessageSquare,
  "messaging": MessageSquare,
  "external-system": Link2,
  insurance: Shield,
  email: Mail,
  "sso-auth": Shield,
  payment: CreditCard,
  video: Video,
  other: Link2,
}

const categoryLabels = {
  llm: "AI Models",
  sms: "SMS",
  voice: "Voice",
  messaging: "Messaging",
  email: "Email",
  video: "Video",
  other: "Other",
}

function IntegrationsPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [configDialogOpen, setConfigDialogOpen] = useState(false)
  const [selectedIntegration, setSelectedIntegration] = useState<any>(null)
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [loadingConfig, setLoadingConfig] = useState<string | null>(null)
  const [testing, setTesting] = useState<string | null>(null)
  const [integrations, setIntegrations] = useState<any[]>([])
  const [availableIntegrations, setAvailableIntegrations] = useState<any[]>([])
  const [templates, setTemplates] = useState<any[]>([])
  const [formData, setFormData] = useState<Record<string, any>>({})
  const [tenantInfo, setTenantInfo] = useState<any>(null)
  const [overrideDialogOpen, setOverrideDialogOpen] = useState(false)
  const [selectedOverrideIntegration, setSelectedOverrideIntegration] = useState<any>(null)

  useEffect(() => {
    fetchIntegrations()
    fetchTenantInfo()
  }, [])

  const fetchIntegrations = async () => {
    try {
      setLoading(true)
      
      // Get tenant ID from session
      const session = await fetch('/api/auth/session').then(res => res.json())
      const tenantId = session?.user?.tenantId
      
      if (!tenantId) {
        throw new Error("No tenant ID found")
      }

      // Fetch integrations using the integration config service
      const activeIntegrations = await IntegrationConfigService.getActiveIntegrations(tenantId)
      setIntegrations(activeIntegrations || [])
      
      // Fetch available integrations from API (these are templates from Super Admin)
      const res = await fetch("/api/integrations?includeAvailable=true")
      if (res.ok) {
        const data = await res.json()
        setAvailableIntegrations(data.available || [])
      }
    } catch (error) {
      console.error("Failed to load integrations:", error)
      // Fallback to API call if service fails
      try {
        const res = await fetch("/api/integrations?includeAvailable=true")
        if (res.ok) {
          const data = await res.json()
          setIntegrations(data.integrations || [])
          setAvailableIntegrations(data.available || [])
        }
      } catch (fallbackError) {
        console.error("Fallback integration fetch failed:", fallbackError)
      }
    } finally {
      setLoading(false)
    }
  }

  const fetchTenantInfo = async () => {
    try {
      // Fetch tenant info to check if it's a child tenant
      const res = await fetch("/api/tenants/current")
      if (res.ok) {
        const data = await res.json()
        setTenantInfo(data.tenant)
      }
    } catch (error) {
      console.error("Failed to fetch tenant info:", error)
    }
  }

  const handleAddIntegration = async () => {
    if (!selectedTemplate) return

    try {
      const config: Record<string, any> = {}
      selectedTemplate.configFields.forEach((field: any) => {
        if (formData[field.key]) {
          config[field.key] = formData[field.key]
        }
      })

      const res = await fetch("/api/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignmentId: selectedTemplate.assignmentId,
          name: formData.name || `${selectedTemplate.name} Integration`,
          config,
          isPrimary: formData.isPrimary || false,
          priority: parseInt(formData.priority || "0"),
        }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "Failed to create integration")
      }

      toast.success("Integration added successfully")
      setAddDialogOpen(false)
      setFormData({})
      fetchIntegrations()
    } catch (error: any) {
      console.error(error)
      toast.error(error.message || "Failed to add integration")
    }
  }

  const handleUpdateIntegration = async () => {
    if (!selectedIntegration) return

    try {
      // Build config object from form data
      const config: Record<string, any> = {}
      const template = templates.find(t => t.provider === selectedIntegration.provider)
      
      if (template) {
        template.configFields.forEach((field: any) => {
          if (formData[`config_${field.key}`] !== undefined && formData[`config_${field.key}`] !== '') {
            config[field.key] = formData[`config_${field.key}`]
          }
        })
      }

      const res = await fetch(`/api/integrations/${selectedIntegration.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          config: Object.keys(config).length > 0 ? config : undefined,
          status: formData.status,
          isPrimary: formData.isPrimary,
          priority: formData.priority,
        }),
      })

      if (!res.ok) throw new Error("Failed to update integration")

      toast.success("Integration updated successfully")
      setConfigDialogOpen(false)
      fetchIntegrations()
    } catch (error) {
      console.error(error)
      toast.error("Failed to update integration")
    }
  }

  const handleDeleteIntegration = async (id: string) => {
    if (!confirm("Are you sure you want to delete this integration?")) return

    try {
      const res = await fetch(`/api/integrations/${id}`, {
        method: "DELETE",
      })

      if (!res.ok) throw new Error("Failed to delete integration")

      toast.success("Integration deleted successfully")
      fetchIntegrations()
    } catch (error) {
      console.error(error)
      toast.error("Failed to delete integration")
    }
  }

  const handleTestConnection = async (id: string) => {
    try {
      setTesting(id)
      const res = await fetch(`/api/integrations/${id}/test`, {
        method: "POST",
      })

      if (!res.ok) throw new Error("Test failed")

      const data = await res.json()

      if (data.result.success) {
        toast.success(`Connection successful! Latency: ${data.result.latency}ms`)
      } else {
        toast.error(data.result.message || "Connection failed")
      }

      fetchIntegrations()
    } catch (error) {
      console.error(error)
      toast.error("Failed to test connection")
    } finally {
      setTesting(null)
    }
  }

  const handleSetPrimary = async (id: string, category: string) => {
    try {
      const res = await fetch(`/api/integrations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPrimary: true }),
      })

      if (!res.ok) throw new Error("Failed to set primary")

      toast.success("Set as primary provider")
      fetchIntegrations()
    } catch (error) {
      console.error(error)
      toast.error("Failed to set primary")
    }
  }

  const handleCreateOverride = async () => {
    if (!selectedOverrideIntegration) return

    try {
      const config: Record<string, any> = {}
      
      // Get template to know config fields
      const template = await fetch(`/api/super-admin/integration-templates/${selectedOverrideIntegration.templateId || selectedOverrideIntegration.assignmentId}`)
      if (template.ok) {
        const templateData = await template.json()
        templateData.template.configFields?.forEach((field: any) => {
          if (formData[field.key]) {
            config[field.key] = formData[field.key]
          }
        })
      }

      const res = await fetch(`/api/integrations/${selectedOverrideIntegration.id}/override`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name || `${selectedOverrideIntegration.name} (Override)`,
          config,
          isPrimary: formData.isPrimary || false,
          priority: parseInt(formData.priority || "0"),
        }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "Failed to create override")
      }

      toast.success("Override created successfully")
      setOverrideDialogOpen(false)
      setFormData({})
      fetchIntegrations()
    } catch (error: any) {
      console.error(error)
      toast.error(error.message || "Failed to create override")
    }
  }

  const handleRemoveOverride = async (integrationId: string) => {
    if (!confirm("Are you sure you want to remove this override? You will revert to using the parent's configuration.")) return

    try {
      const res = await fetch(`/api/integrations/${integrationId}/override`, {
        method: "DELETE",
      })

      if (!res.ok) throw new Error("Failed to remove override")

      toast.success("Override removed. Now using parent configuration.")
      fetchIntegrations()
    } catch (error) {
      console.error(error)
      toast.error("Failed to remove override")
    }
  }

  const filteredIntegrations = integrations.filter((integration) => {
    const matchesSearch =
      integration.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      integration.provider.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = selectedCategory === "all" || integration.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const filteredAvailable = availableIntegrations.filter((available) => {
    const matchesSearch =
      available.templateName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      available.templateProvider.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = selectedCategory === "all" || available.templateCategory === selectedCategory
    return matchesSearch && matchesCategory
  })

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <CheckCircle2 className="h-4 w-4 text-green-600" />
      case "inactive":
        return <Clock className="h-4 w-4 text-gray-400" />
      case "error":
        return <XCircle className="h-4 w-4 text-red-600" />
      default:
        return <AlertCircle className="h-4 w-4 text-yellow-600" />
    }
  }

  const getHealthBadge = (status?: string) => {
    switch (status) {
      case "healthy":
        return <Badge className="bg-green-100 text-green-800">Healthy</Badge>
      case "degraded":
        return <Badge className="bg-yellow-100 text-yellow-800">Degraded</Badge>
      case "down":
        return <Badge className="bg-red-100 text-red-800">Down</Badge>
      default:
        return <Badge className="bg-gray-100 text-gray-800">Unknown</Badge>
    }
  }

  const stats = {
    total: integrations.length,
    active: integrations.filter((i) => i.status === "active").length,
    inactive: integrations.filter((i) => i.status === "inactive").length,
    errors: integrations.filter((i) => i.status === "error").length,
  }

  return (
    <ProtectedRoute allowedRoles={["admin", "super_admin"]}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div>
            <h1 className="text-3xl font-bold text-foreground">Integration Hub</h1>
            <p className="text-muted-foreground mt-2">Manage all your system integrations and external connections</p>
          </div>

          {/* Assignment Notifications */}
          <AssignmentNotificationBanner />

          {/* Stats */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Integrations</CardTitle>
                <Link2 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.total}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active</CardTitle>
                <CheckCircle2 className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{stats.active}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Inactive</CardTitle>
                <Clock className="h-4 w-4 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-600">{stats.inactive}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Errors</CardTitle>
                <XCircle className="h-4 w-4 text-red-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">{stats.errors}</div>
              </CardContent>
            </Card>
          </div>

          {/* Search and Filter */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search integrations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="llm">AI Models</SelectItem>
                <SelectItem value="sms">SMS</SelectItem>
                <SelectItem value="messaging">Messaging</SelectItem>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="video">Video</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="configured" className="space-y-4">
            <TabsList>
              <TabsTrigger value="configured">Configured ({integrations.length})</TabsTrigger>
              <TabsTrigger value="available">Available ({availableIntegrations.length})</TabsTrigger>
            </TabsList>

            {/* Configured Integrations */}
            <TabsContent value="configured" className="space-y-4">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : filteredIntegrations.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <Info className="h-12 w-12 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground text-center">
                      No configured integrations found.
                      <br />
                      Check the Available tab to configure new integrations.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {filteredIntegrations.map((integration) => {
                    const Icon = categoryIcons[integration.category as keyof typeof categoryIcons] || Link2
                    const isInherited = integration.source === "inherited"
                    const isOverride = integration.source === "override"
                    const isDeprecated = integration.isDeprecated
                    
                    return (
                      <Card key={integration.id} className={`hover:shadow-md transition-shadow ${isDeprecated ? 'border-orange-200' : ''}`}>
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
                                <Icon className="h-5 w-5 text-primary" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <CardTitle className="text-base">{integration.name}</CardTitle>
                                  {integration.isPrimary && (
                                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                                  )}
                                </div>
                                <CardDescription className="text-xs">
                                  {categoryLabels[integration.category as keyof typeof categoryLabels] || integration.category}
                                </CardDescription>
                                {/* Source indicator */}
                                {isInherited && (
                                  <Badge variant="outline" className="text-xs mt-1 bg-blue-50 text-blue-700 border-blue-200">
                                    <ArrowDownFromLine className="h-3 w-3 mr-1" />
                                    Inherited
                                  </Badge>
                                )}
                                {isOverride && (
                                  <Badge variant="outline" className="text-xs mt-1 bg-purple-50 text-purple-700 border-purple-200">
                                    Override
                                  </Badge>
                                )}
                              </div>
                            </div>
                            {getStatusIcon(integration.status)}
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {/* Deprecation Warning */}
                          {isDeprecated && (
                            <Alert className="bg-orange-50 border-orange-200">
                              <AlertTriangle className="h-4 w-4 text-orange-600" />
                              <AlertDescription className="text-xs text-orange-800">
                                <strong>Deprecated:</strong> {integration.deprecationReason || 'This integration is deprecated.'}
                                {integration.recommendedAlternative && (
                                  <span className="block mt-1">
                                    Consider migrating to: {integration.recommendedAlternative}
                                  </span>
                                )}
                                {integration.endOfLifeDate && (
                                  <span className="block mt-1">
                                    End of life: {new Date(integration.endOfLifeDate).toLocaleDateString()}
                                  </span>
                                )}
                              </AlertDescription>
                            </Alert>
                          )}

                          {/* Integration Source Details */}
                          <div className="rounded-lg bg-muted/50 p-3 space-y-2 text-xs">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Source:</span>
                              <span className="font-medium capitalize">
                                {integration.source === 'direct' ? 'Directly Assigned' : 
                                 integration.source === 'inherited' ? 'Inherited from Parent' :
                                 integration.source === 'override' ? 'Local Override' : integration.source}
                              </span>
                            </div>
                            {integration.parentTenantId && (
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Parent Tenant:</span>
                                <span className="font-medium">Parent Organization</span>
                              </div>
                            )}
                            {isOverride && (
                              <div className="text-xs text-muted-foreground mt-1">
                                Using custom configuration instead of parent's settings
                              </div>
                            )}
                          </div>

                          {integration.healthStatus && (
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-muted-foreground">Health Status</span>
                              {getHealthBadge(integration.healthStatus)}
                            </div>
                          )}

                          {integration.usageStats && (
                            <div className="space-y-1 text-xs">
                              <div className="font-medium text-xs mb-1">Usage Statistics</div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Requests Today</span>
                                <span className="font-medium">{integration.usageStats.requestsToday || 0}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">This Month</span>
                                <span className="font-medium">{integration.usageStats.requestsThisMonth || 0}</span>
                              </div>
                              {integration.usageStats.errorRate !== undefined && (
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">Error Rate</span>
                                  <span className="font-medium">{(integration.usageStats.errorRate * 100).toFixed(1)}%</span>
                                </div>
                              )}
                            </div>
                          )}

                          <div className="flex gap-2 flex-wrap">
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1 bg-transparent"
                              onClick={() => handleTestConnection(integration.id)}
                              disabled={testing === integration.id}
                            >
                              {testing === integration.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Activity className="h-4 w-4 mr-1" />
                              )}
                              Test
                            </Button>
                            
                            {/* Show override button for inherited integrations */}
                            {isInherited && !isOverride && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="flex-1 bg-transparent"
                                onClick={() => {
                                  setSelectedOverrideIntegration(integration)
                                  setFormData({})
                                  setOverrideDialogOpen(true)
                                }}
                              >
                                <Settings className="h-4 w-4 mr-1" />
                                Override
                              </Button>
                            )}
                            
                            {/* Show remove override button for overrides */}
                            {isOverride && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="flex-1 bg-transparent"
                                onClick={() => handleRemoveOverride(integration.id)}
                              >
                                <XCircle className="h-4 w-4 mr-1" />
                                Remove Override
                              </Button>
                            )}
                            
                            {/* Show edit button for direct integrations and overrides */}
                            {!isInherited && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="flex-1 bg-transparent"
                                onClick={async () => {
                                  setLoadingConfig(integration.id)
                                  setSelectedIntegration(integration)
                                  
                                  // Fetch decrypted config
                                  try {
                                    const res = await fetch(`/api/integrations/${integration.id}`)
                                    if (res.ok) {
                                      const data = await res.json()
                                      const decryptedConfig = data.integration?.config || {}
                                      
                                      console.log('Fetched integration config:', decryptedConfig)
                                      
                                      // Prepare form data with config fields
                                      const initialFormData: Record<string, any> = {
                                        name: integration.name,
                                        status: integration.status,
                                        isPrimary: integration.isPrimary,
                                        priority: integration.priority,
                                      }
                                      
                                      // Add config fields with prefix
                                      Object.keys(decryptedConfig).forEach(key => {
                                        initialFormData[`config_${key}`] = decryptedConfig[key]
                                      })
                                      
                                      console.log('Initial form data:', initialFormData)
                                      setFormData(initialFormData)
                                      setConfigDialogOpen(true)
                                    } else {
                                      console.error('Failed to fetch integration config')
                                      toast.error('Failed to load integration details')
                                      // Fallback if fetch fails
                                      setFormData({
                                        name: integration.name,
                                        status: integration.status,
                                        isPrimary: integration.isPrimary,
                                        priority: integration.priority,
                                      })
                                    }
                                  } catch (error) {
                                    console.error('Error fetching integration config:', error)
                                    toast.error('Failed to load integration details')
                                    setFormData({
                                      name: integration.name,
                                      status: integration.status,
                                      isPrimary: integration.isPrimary,
                                      priority: integration.priority,
                                    })
                                  } finally {
                                    setLoadingConfig(null)
                                  }
                                }}
                                disabled={loadingConfig === integration.id}
                              >
                                {loadingConfig === integration.id ? (
                                  <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                ) : (
                                  <Settings className="h-4 w-4 mr-1" />
                                )}
                                Edit
                              </Button>
                            )}
                            
                            {!integration.isPrimary && !isInherited && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleSetPrimary(integration.id, integration.category)}
                              >
                                <Star className="h-4 w-4" />
                              </Button>
                            )}
                            {!isInherited && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDeleteIntegration(integration.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              )}
            </TabsContent>

            {/* Available Integrations */}
            <TabsContent value="available" className="space-y-4">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : filteredAvailable.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <Info className="h-12 w-12 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground text-center">
                      No available integrations to configure.
                      <br />
                      Contact your administrator to assign integrations to your organization.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {filteredAvailable.map((available) => {
                    const Icon = categoryIcons[available.templateCategory as keyof typeof categoryIcons] || Link2
                    const isInherited = available.source === "inherited"
                    const isDeprecated = available.isDeprecated
                    
                    return (
                      <Card key={available.assignmentId} className={`hover:shadow-md transition-shadow ${isDeprecated ? 'border-orange-200' : ''}`}>
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
                                <Icon className="h-5 w-5 text-primary" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <CardTitle className="text-base">{available.templateName}</CardTitle>
                                <CardDescription className="text-xs">
                                  {categoryLabels[available.templateCategory as keyof typeof categoryLabels] || available.templateCategory}
                                </CardDescription>
                                {isInherited && (
                                  <Badge variant="outline" className="text-xs mt-1 bg-blue-50 text-blue-700 border-blue-200">
                                    <ArrowDownFromLine className="h-3 w-3 mr-1" />
                                    Inherited
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {/* Deprecation Warning */}
                          {isDeprecated && (
                            <Alert className="bg-orange-50 border-orange-200">
                              <AlertTriangle className="h-4 w-4 text-orange-600" />
                              <AlertDescription className="text-xs text-orange-800">
                                <strong>Deprecated:</strong> {available.deprecationReason || 'This integration is deprecated.'}
                                {available.recommendedAlternative && (
                                  <span className="block mt-1">
                                    Recommended: {available.recommendedAlternative}
                                  </span>
                                )}
                              </AlertDescription>
                            </Alert>
                          )}
                          
                          <p className="text-sm text-muted-foreground">
                            This integration is available for configuration.
                          </p>

                          <Button
                            className="w-full"
                            onClick={async () => {
                              // Fetch template details
                              try {
                                const res = await fetch(`/api/super-admin/integration-templates/${available.templateId}`)
                                if (res.ok) {
                                  const data = await res.json()
                                  setSelectedTemplate({
                                    ...data.template,
                                    assignmentId: available.assignmentId,
                                  })
                                  setFormData({})
                                  setAddDialogOpen(true)
                                } else {
                                  toast.error("Failed to load integration details")
                                }
                              } catch (error) {
                                console.error(error)
                                toast.error("Failed to load integration details")
                              }
                            }}
                          >
                            <Plus className="h-4 w-4 mr-1" />
                            Configure Integration
                          </Button>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Add Integration Dialog */}
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Configure {selectedTemplate?.name}</DialogTitle>
              <DialogDescription>{selectedTemplate?.description}</DialogDescription>
            </DialogHeader>
            {selectedTemplate && (
              <div className="space-y-4">
                {/* Show deprecation warning if applicable */}
                {selectedTemplate.isDeprecated && (
                  <Alert className="bg-orange-50 border-orange-200">
                    <AlertTriangle className="h-4 w-4 text-orange-600" />
                    <AlertDescription className="text-sm text-orange-800">
                      <strong>Warning:</strong> This integration is deprecated. {selectedTemplate.deprecationReason}
                      {selectedTemplate.recommendedAlternative && (
                        <span className="block mt-1">
                          Consider using: {selectedTemplate.recommendedAlternative}
                        </span>
                      )}
                    </AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <Label htmlFor="name">Integration Name</Label>
                  <Input
                    id="name"
                    placeholder={`${selectedTemplate.name} Integration`}
                    value={formData.name || ""}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">
                    A friendly name to identify this integration instance
                  </p>
                </div>

                <div className="border-t pt-4">
                  <h4 className="text-sm font-medium mb-4">Configuration Fields</h4>
                  <div className="grid gap-4">
                    {selectedTemplate.configFields && selectedTemplate.configFields.map((field: any) => (
                      <div key={field.key} className="space-y-2">
                        <Label htmlFor={field.key}>
                          {field.label}
                          {field.required && <span className="text-red-500 ml-1">*</span>}
                        </Label>
                        {field.type === "select" && field.options ? (
                          <Select
                            value={formData[field.key] || ""}
                            onValueChange={(value) => setFormData({ ...formData, [field.key]: value })}
                          >
                            <SelectTrigger id={field.key}>
                              <SelectValue placeholder={`Select ${field.label}`} />
                            </SelectTrigger>
                            <SelectContent>
                              {field.options.map((option: any) => (
                                <SelectItem key={option.value} value={option.value}>
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <Input
                            id={field.key}
                            type={field.type}
                            placeholder={field.placeholder || `Enter ${field.label}`}
                            required={field.required}
                            value={formData[field.key] || ""}
                            onChange={(e) => setFormData({ ...formData, [field.key]: e.target.value })}
                          />
                        )}
                        {field.description && (
                          <p className="text-xs text-muted-foreground">{field.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-4 border-t pt-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="isPrimary"
                      checked={formData.isPrimary || false}
                      onChange={(e) => setFormData({ ...formData, isPrimary: e.target.checked })}
                    />
                    <Label htmlFor="isPrimary" className="cursor-pointer">Set as primary provider</Label>
                  </div>
                </div>

                <DialogFooter>
                  <Button variant="outline" onClick={() => setAddDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleAddIntegration}
                    disabled={!selectedTemplate.assignmentId}
                  >
                    Configure Integration
                  </Button>
                </DialogFooter>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Override Integration Dialog */}
        <Dialog open={overrideDialogOpen} onOpenChange={setOverrideDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Override Inherited Integration</DialogTitle>
              <DialogDescription>
                Create a custom configuration for this inherited integration
              </DialogDescription>
            </DialogHeader>
            {selectedOverrideIntegration && (
              <div className="space-y-4">
                {/* Explanation */}
                <Alert className="bg-blue-50 border-blue-200">
                  <Info className="h-4 w-4 text-blue-600" />
                  <AlertDescription className="text-sm text-blue-800">
                    <strong>About Overrides:</strong> By creating an override, you'll use your own configuration instead of the parent organization's settings. 
                    This allows you to customize credentials and settings specific to your location.
                  </AlertDescription>
                </Alert>

                {/* Parent Integration Info */}
                <div className="rounded-lg bg-muted p-4">
                  <h4 className="text-sm font-medium mb-2">Parent Integration</h4>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Name:</span>
                      <span className="font-medium">{selectedOverrideIntegration.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Provider:</span>
                      <span className="font-medium">{selectedOverrideIntegration.provider}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Category:</span>
                      <span className="font-medium capitalize">{selectedOverrideIntegration.category}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="override-name">Integration Name</Label>
                  <Input
                    id="override-name"
                    placeholder={`${selectedOverrideIntegration.name} (Override)`}
                    value={formData.name || ""}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">
                    A name to identify your custom configuration
                  </p>
                </div>

                <div className="border-t pt-4">
                  <h4 className="text-sm font-medium mb-4">Configuration Fields</h4>
                  <p className="text-sm text-muted-foreground mb-4">
                    Enter your own credentials and settings for this integration.
                  </p>
                  {/* Note: Config fields would be loaded dynamically based on template */}
                  <div className="text-sm text-muted-foreground">
                    Configuration fields will be loaded based on the integration template.
                  </div>
                </div>

                <div className="flex items-center gap-4 border-t pt-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="override-isPrimary"
                      checked={formData.isPrimary || false}
                      onChange={(e) => setFormData({ ...formData, isPrimary: e.target.checked })}
                    />
                    <Label htmlFor="override-isPrimary" className="cursor-pointer">Set as primary provider</Label>
                  </div>
                </div>

                <DialogFooter>
                  <Button variant="outline" onClick={() => setOverrideDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreateOverride}>
                    Create Override
                  </Button>
                </DialogFooter>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Edit Integration Dialog */}
        <Dialog open={configDialogOpen} onOpenChange={setConfigDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Integration</DialogTitle>
              <DialogDescription>Update integration settings and configuration</DialogDescription>
            </DialogHeader>
            {selectedIntegration && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-name">Integration Name</Label>
                  <Input
                    id="edit-name"
                    value={formData.name || ""}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-status">Status</Label>
                  <Select
                    value={formData.status || "active"}
                    onValueChange={(value) => setFormData({ ...formData, status: value })}
                  >
                    <SelectTrigger id="edit-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                      <SelectItem value="error">Error</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-priority">Priority</Label>
                  <Input
                    id="edit-priority"
                    type="number"
                    value={formData.priority || 0}
                    onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) })}
                  />
                  <p className="text-xs text-muted-foreground">
                    Higher priority integrations are tried first in fallback scenarios
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="edit-isPrimary"
                    checked={formData.isPrimary || false}
                    onChange={(e) => setFormData({ ...formData, isPrimary: e.target.checked })}
                  />
                  <Label htmlFor="edit-isPrimary" className="cursor-pointer">Set as primary provider</Label>
                </div>

                {/* Configuration Fields */}
                {(() => {
                  const template = templates.find(t => t.provider === selectedIntegration.provider)
                  if (template && template.configFields) {
                    return (
                      <div className="space-y-4 border-t pt-4">
                        <h4 className="text-sm font-medium">Configuration</h4>
                        <div className="grid gap-4">
                          {template.configFields.map((field: any) => (
                            <div key={field.key} className="space-y-2">
                              <Label htmlFor={`edit-config-${field.key}`}>
                                {field.label}
                                {field.required && <span className="text-red-500 ml-1">*</span>}
                              </Label>
                              {field.type === "select" && field.options ? (
                                <Select
                                  value={formData[`config_${field.key}`] || ""}
                                  onValueChange={(value) => setFormData({ ...formData, [`config_${field.key}`]: value })}
                                >
                                  <SelectTrigger id={`edit-config-${field.key}`}>
                                    <SelectValue placeholder={`Select ${field.label}`} />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {field.options.map((option: any) => (
                                      <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              ) : (
                                <Input
                                  id={`edit-config-${field.key}`}
                                  type={field.type}
                                  placeholder={field.placeholder || `Enter ${field.label}`}
                                  value={formData[`config_${field.key}`] || ""}
                                  onChange={(e) => setFormData({ ...formData, [`config_${field.key}`]: e.target.value })}
                                />
                              )}
                              {field.description && (
                                <p className="text-xs text-muted-foreground">{field.description}</p>
                              )}
                            </div>
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          💡 Leave fields empty to keep existing values
                        </p>
                      </div>
                    )
                  }
                  return null
                })()}

                <div className="rounded-lg bg-muted p-4">
                  <h4 className="text-sm font-medium mb-2">Integration Details</h4>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Provider:</span>
                      <span className="font-medium">{selectedIntegration.provider}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Category:</span>
                      <span className="font-medium capitalize">{selectedIntegration.category}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Created:</span>
                      <span className="font-medium">
                        {new Date(selectedIntegration.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>

                <DialogFooter>
                  <Button variant="outline" onClick={() => setConfigDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleUpdateIntegration}>Save Changes</Button>
                </DialogFooter>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </DashboardLayout>
    </ProtectedRoute>
  )
}

export default IntegrationsPage
