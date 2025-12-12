"use client"

import { useState, useEffect } from "react"
import { SuperAdminLayout } from "@/components/super-admin-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui"
import { Badge } from "@/components/ui"
import { Button } from "@/components/ui"
import { Input } from "@/components/ui"
import { Label } from "@/components/ui"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui"
import {
  Loader2,
  Download,
  Shield,
  AlertTriangle,
  Info,
  Search,
  Calendar,
  Filter,
  ChevronLeft,
  ChevronRight,
  Eye,
} from "lucide-react"
import { format } from "date-fns"
import { withSuperAdminPage } from "@/lib/with-super-admin-page"

interface AuditLog {
  id: string
  action: string
  entityType: string
  entityId: string
  severity: string
  createdAt: string
  ipAddress?: string
  userAgent?: string
  beforeState?: any
  afterState?: any
  admin: {
    firstName: string
    lastName: string
    email: string
  }
  adminType: string
}

interface Tenant {
  id: string
  name: string
}

interface IntegrationTemplate {
  id: string
  name: string
  provider: string
}

function IntegrationAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [templates, setTemplates] = useState<IntegrationTemplate[]>([])
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 50,
    total: 0,
    totalPages: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isError, setIsError] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null)
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)

  const [filters, setFilters] = useState({
    action: "",
    entityType: "integration",
    severity: "",
    tenantId: "",
    integrationId: "",
    startDate: "",
    endDate: "",
    page: 1,
    pageSize: 50,
  })

  useEffect(() => {
    fetchTenants()
    fetchTemplates()
  }, [])

  useEffect(() => {
    fetchAuditLogs()
  }, [filters])

  const fetchTenants = async () => {
    try {
      const response = await fetch('/api/tenants')
      if (!response.ok) throw new Error('Failed to fetch tenants')
      const data = await response.json()
      setTenants(data.tenants || [])
    } catch (error) {
      console.error('Error fetching tenants:', error)
    }
  }

  const fetchTemplates = async () => {
    try {
      const response = await fetch('/api/integration-templates')
      if (!response.ok) throw new Error('Failed to fetch templates')
      const data = await response.json()
      setTemplates(data.templates || [])
    } catch (error) {
      console.error('Error fetching templates:', error)
    }
  }

  const fetchAuditLogs = async () => {
    setIsLoading(true)
    setIsError(false)
    try {
      const params = new URLSearchParams()
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value.toString())
      })

      const response = await fetch(`/api/audit-logs?${params}`)
      if (!response.ok) throw new Error('Failed to fetch audit logs')

      const data = await response.json()
      setLogs(data.logs || [])
      setPagination(data.pagination || {
        page: 1,
        pageSize: 50,
        total: 0,
        totalPages: 0,
      })
    } catch (error) {
      console.error('Error fetching audit logs:', error)
      setIsError(true)
    } finally {
      setIsLoading(false)
    }
  }

  const handleExport = async () => {
    if (!filters.startDate || !filters.endDate) {
      alert("Please select both start and end dates for export")
      return
    }

    setIsExporting(true)
    try {
      const params = new URLSearchParams({
        startDate: filters.startDate,
        endDate: filters.endDate,
        entityType: filters.entityType,
      })
      if (filters.action) params.append('action', filters.action)
      if (filters.tenantId) params.append('tenantId', filters.tenantId)
      if (filters.integrationId) params.append('integrationId', filters.integrationId)

      const response = await fetch(`/api/audit-logs/export?${params}`)

      if (!response.ok) {
        throw new Error("Export failed")
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `integration-audit-logs-${filters.startDate}-${filters.endDate}.csv`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      console.error("Export error:", error)
      alert("Failed to export audit logs")
    } finally {
      setIsExporting(false)
    }
  }

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }))
  }

  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }))
  }

  const handleViewDetails = (log: AuditLog) => {
    setSelectedLog(log)
    setIsDetailsOpen(true)
  }

  const clearFilters = () => {
    setFilters({
      action: "",
      entityType: "integration",
      severity: "",
      tenantId: "",
      integrationId: "",
      startDate: "",
      endDate: "",
      page: 1,
      pageSize: 50,
    })
  }

  const getSeverityBadge = (severity: string) => {
    const config = {
      critical: { color: "bg-red-100 text-red-800", icon: AlertTriangle },
      warning: { color: "bg-yellow-100 text-yellow-800", icon: AlertTriangle },
      info: { color: "bg-blue-100 text-blue-800", icon: Info },
    }
    const { color, icon: Icon } = config[severity as keyof typeof config] || config.info
    return (
      <Badge variant="outline" className={`${color} flex items-center gap-1`}>
        <Icon className="h-3 w-3" />
        {severity.charAt(0).toUpperCase() + severity.slice(1)}
      </Badge>
    )
  }

  const getActionBadge = (action: string) => {
    const colors: Record<string, string> = {
      assign_integration: "bg-green-100 text-green-800",
      revoke_integration: "bg-red-100 text-red-800",
      configure_integration: "bg-blue-100 text-blue-800",
      update_integration: "bg-purple-100 text-purple-800",
      test_integration: "bg-teal-100 text-teal-800",
      create_template: "bg-green-100 text-green-800",
      update_template: "bg-blue-100 text-blue-800",
      deprecate_template: "bg-orange-100 text-orange-800",
    }
    return (
      <Badge variant="outline" className={colors[action] || "bg-gray-100 text-gray-800"}>
        {action.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
      </Badge>
    )
  }

  // Get security event highlights (critical severity logs)
  const securityHighlights = logs.filter((log) => log.severity === "critical").slice(0, 5)

  return (
    <SuperAdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#1E3A5F]">Integration Audit Logs</h1>
            <p className="text-muted-foreground">
              Track all integration management actions and configuration changes
            </p>
          </div>
          <Button
            onClick={handleExport}
            disabled={isExporting || !filters.startDate || !filters.endDate}
            className="bg-secondary hover:bg-secondary/90"
          >
            {isExporting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </>
            )}
          </Button>
        </div>

        {/* Security Event Highlights */}
        {securityHighlights.length > 0 && (
          <Card className="border-red-200 bg-red-50">
            <CardHeader>
              <CardTitle className="text-red-800 flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Security Event Highlights
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {securityHighlights.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between p-3 bg-white rounded-lg border border-red-200"
                  >
                    <div className="flex items-center gap-3">
                      <AlertTriangle className="h-4 w-4 text-red-600" />
                      <div>
                        <p className="text-sm font-medium text-[#1E3A5F]">
                          {log.action.replace(/_/g, " ").replace(/\b\w/g, (l: string) => l.toUpperCase())}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {log.admin.firstName} {log.admin.lastName} • {format(new Date(log.createdAt), "PPp")}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewDetails(log)}
                    >
                      <Eye className="h-3 w-3 mr-1" />
                      View
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F] flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="startDate">Start Date</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="startDate"
                    type="date"
                    value={filters.startDate}
                    onChange={(e) => handleFilterChange("startDate", e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="endDate">End Date</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="endDate"
                    type="date"
                    value={filters.endDate}
                    onChange={(e) => handleFilterChange("endDate", e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="action">Action</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="action"
                    placeholder="Search action..."
                    value={filters.action}
                    onChange={(e) => handleFilterChange("action", e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="tenant">Tenant</Label>
                <Select
                  value={filters.tenantId || "all"}
                  onValueChange={(value: string) => handleFilterChange("tenantId", value === "all" ? "" : value)}
                >
                  <SelectTrigger id="tenant">
                    <SelectValue placeholder="All tenants" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All tenants</SelectItem>
                    {tenants.map((tenant) => (
                      <SelectItem key={tenant.id} value={tenant.id}>
                        {tenant.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="integration">Integration Template</Label>
                <Select
                  value={filters.integrationId || "all"}
                  onValueChange={(value: string) => handleFilterChange("integrationId", value === "all" ? "" : value)}
                >
                  <SelectTrigger id="integration">
                    <SelectValue placeholder="All templates" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All templates</SelectItem>
                    {templates.map((template) => (
                      <SelectItem key={template.id} value={template.id}>
                        {template.name} ({template.provider})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="severity">Severity</Label>
                <Select
                  value={filters.severity || "all"}
                  onValueChange={(value: string) => handleFilterChange("severity", value === "all" ? "" : value)}
                >
                  <SelectTrigger id="severity">
                    <SelectValue placeholder="All severities" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All severities</SelectItem>
                    <SelectItem value="info">Info</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex justify-end mt-4">
              <Button variant="outline" onClick={clearFilters}>
                Clear Filters
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Audit Logs Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F]">
              Audit Logs {pagination && `(${pagination.total})`}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-secondary" />
              </div>
            ) : isError ? (
              <div className="text-center py-12">
                <p className="text-red-600">Failed to load audit logs. Please try again.</p>
              </div>
            ) : logs && logs.length > 0 ? (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Timestamp</TableHead>
                        <TableHead>Admin</TableHead>
                        <TableHead>Action</TableHead>
                        <TableHead>Entity Type</TableHead>
                        <TableHead>Entity ID</TableHead>
                        <TableHead>Severity</TableHead>
                        <TableHead>IP Address</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {logs.map((log) => (
                        <TableRow key={log.id}>
                          <TableCell className="font-mono text-xs">
                            {format(new Date(log.createdAt), "MMM dd, yyyy HH:mm:ss")}
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="text-sm font-medium text-[#1E3A5F]">
                                {log.admin.firstName} {log.admin.lastName}
                              </p>
                              <p className="text-xs text-muted-foreground">{log.admin.email}</p>
                            </div>
                          </TableCell>
                          <TableCell>{getActionBadge(log.action)}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="bg-gray-50">
                              {log.entityType}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs">{log.entityId.slice(0, 8)}...</TableCell>
                          <TableCell>{getSeverityBadge(log.severity)}</TableCell>
                          <TableCell className="font-mono text-xs">
                            {log.ipAddress || "N/A"}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewDetails(log)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                {pagination && pagination.totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4">
                    <p className="text-sm text-muted-foreground">
                      Showing {(pagination.page - 1) * pagination.pageSize + 1} to{" "}
                      {Math.min(pagination.page * pagination.pageSize, pagination.total)} of{" "}
                      {pagination.total} results
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange(pagination.page - 1)}
                        disabled={pagination.page === 1}
                      >
                        <ChevronLeft className="h-4 w-4" />
                        Previous
                      </Button>
                      <span className="text-sm text-muted-foreground">
                        Page {pagination.page} of {pagination.totalPages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange(pagination.page + 1)}
                        disabled={pagination.page === pagination.totalPages}
                      >
                        Next
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12">
                <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No audit logs found</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Try adjusting your filters
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Details Dialog */}
      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[#1E3A5F]">Audit Log Details</DialogTitle>
            <DialogDescription>
              Complete information about this integration management action
            </DialogDescription>
          </DialogHeader>
          {selectedLog && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Timestamp</Label>
                  <p className="text-sm font-medium text-[#1E3A5F]">
                    {format(new Date(selectedLog.createdAt), "PPpp")}
                  </p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Severity</Label>
                  <div className="mt-1">{getSeverityBadge(selectedLog.severity)}</div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Admin</Label>
                  <p className="text-sm font-medium text-[#1E3A5F]">
                    {selectedLog.admin.firstName} {selectedLog.admin.lastName}
                  </p>
                  <p className="text-xs text-muted-foreground">{selectedLog.admin.email}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Admin Type</Label>
                  <p className="text-sm font-medium text-[#1E3A5F]">
                    {selectedLog.adminType.replace(/_/g, " ").replace(/\b\w/g, (l: string) => l.toUpperCase())}
                  </p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Action</Label>
                  <div className="mt-1">{getActionBadge(selectedLog.action)}</div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Entity Type</Label>
                  <p className="text-sm font-medium text-[#1E3A5F]">{selectedLog.entityType}</p>
                </div>
                <div className="col-span-2">
                  <Label className="text-muted-foreground">Entity ID</Label>
                  <p className="text-sm font-mono text-[#1E3A5F]">{selectedLog.entityId}</p>
                </div>
                {selectedLog.ipAddress && (
                  <div>
                    <Label className="text-muted-foreground">IP Address</Label>
                    <p className="text-sm font-mono text-[#1E3A5F]">{selectedLog.ipAddress}</p>
                  </div>
                )}
                {selectedLog.userAgent && (
                  <div className="col-span-2">
                    <Label className="text-muted-foreground">User Agent</Label>
                    <p className="text-sm text-[#1E3A5F] break-all">{selectedLog.userAgent}</p>
                  </div>
                )}
              </div>

              {selectedLog.beforeState && (
                <div>
                  <Label className="text-muted-foreground">Before State</Label>
                  <pre className="mt-2 p-4 bg-gray-50 rounded-lg text-xs overflow-x-auto">
                    {JSON.stringify(selectedLog.beforeState, null, 2)}
                  </pre>
                </div>
              )}

              {selectedLog.afterState && (
                <div>
                  <Label className="text-muted-foreground">After State</Label>
                  <pre className="mt-2 p-4 bg-gray-50 rounded-lg text-xs overflow-x-auto">
                    {JSON.stringify(selectedLog.afterState, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </SuperAdminLayout>
  )
}

export default withSuperAdminPage(IntegrationAuditLogsPage)

