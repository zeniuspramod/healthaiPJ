"use client"

import { SuperAdminLayout } from "@/components/super-admin-layout"
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Badge,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@healthai/ui"
import { Plus, Loader2, AlertCircle, MoreVertical, Trash2, BarChart, Share2, Users, Package } from "lucide-react"
import { useState, useEffect, Suspense } from "react"
import { withSuperAdminPage } from "@/lib/with-super-admin-page"
import { useRouter, useSearchParams } from "next/navigation"
import { format } from "date-fns"
import { AssignIntegrationDialog } from "@/components/super-admin/assign-integration-dialog"
import { BulkAssignIntegrationDialog } from "@/components/super-admin/bulk-assign-integration-dialog"
import { RevokeAssignmentDialog } from "@/components/super-admin/revoke-assignment-dialog"

interface IntegrationAssignment {
  id: string
  templateId: string
  tenantId: string
  isShared: boolean
  requestsPerDay: number | null
  requestsPerMonth: number | null
  rateLimit: number | null
  enforcementPolicy: string | null
  assignedAt: string
  assignedBy: string
  template: {
    id: string
    name: string
    provider: string
    category: string
  }
  tenant: {
    id: string
    name: string
    type: string
    status: string
  }
  integrations: Array<{
    id: string
    status: string
  }>
}

const IntegrationAssignmentsContent = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [assignments, setAssignments] = useState<IntegrationAssignment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [tenantFilter, setTenantFilter] = useState<string>(searchParams.get("tenantId") || "all")
  const [templateFilter, setTemplateFilter] = useState<string>(searchParams.get("templateId") || "all")

  // Dialogs
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false)
  const [isBulkAssignDialogOpen, setIsBulkAssignDialogOpen] = useState(false)
  const [isRevokeDialogOpen, setIsRevokeDialogOpen] = useState(false)
  const [selectedAssignment, setSelectedAssignment] = useState<IntegrationAssignment | null>(null)

  // Data for filters
  const [tenants, setTenants] = useState<Array<{ id: string; name: string }>>([])
  const [templates, setTemplates] = useState<Array<{ id: string; name: string }>>([])

  useEffect(() => {
    fetchAssignments()
    fetchFilterData()
  }, [tenantFilter, templateFilter])

  const fetchAssignments = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const params = new URLSearchParams()
      if (tenantFilter && tenantFilter !== "all") {
        params.append("tenantId", tenantFilter)
      }
      if (templateFilter && templateFilter !== "all") {
        params.append("templateId", templateFilter)
      }

      const response = await fetch(`/api/integration-assignments?${params}`)

      if (!response.ok) {
        throw new Error("Failed to fetch assignments")
      }

      const data = await response.json()
      setAssignments(data.assignments || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load assignments")
    } finally {
      setIsLoading(false)
    }
  }

  const fetchFilterData = async () => {
    try {
      const [tenantsRes, templatesRes] = await Promise.all([
        fetch("/api/tenants?pageSize=1000"),
        fetch("/api/integration-templates?pageSize=1000"),
      ])

      if (tenantsRes.ok) {
        const tenantsData = await tenantsRes.json()
        setTenants(tenantsData.tenants || [])
      }

      if (templatesRes.ok) {
        const templatesData = await templatesRes.json()
        setTemplates(templatesData.templates || [])
      }
    } catch (err) {
      console.error("Failed to load filter data:", err)
    }
  }

  const getCategoryBadge = (category: string) => {
    const colors: Record<string, string> = {
      llm: "bg-purple-100 text-purple-800",
      sms: "bg-blue-100 text-blue-800",
      email: "bg-green-100 text-green-800",
      video: "bg-red-100 text-red-800",
      messaging: "bg-yellow-100 text-yellow-800",
      payment: "bg-indigo-100 text-indigo-800",
      analytics: "bg-pink-100 text-pink-800",
      storage: "bg-cyan-100 text-cyan-800",
    }
    return (
      <Badge variant="outline" className={colors[category] || "bg-gray-100 text-gray-800"}>
        {category.toUpperCase()}
      </Badge>
    )
  }

  const getTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      hospital: "bg-blue-100 text-blue-800",
      clinic: "bg-purple-100 text-purple-800",
      practice: "bg-indigo-100 text-indigo-800",
    }
    return (
      <Badge variant="outline" className={colors[type] || "bg-gray-100 text-gray-800"}>
        {type.charAt(0).toUpperCase() + type.slice(1)}
      </Badge>
    )
  }

  const handleViewUsage = (assignmentId: string) => {
    router.push(`/super-admin/integration-assignments/${assignmentId}/usage`)
  }

  const handleRevoke = (assignment: IntegrationAssignment) => {
    setSelectedAssignment(assignment)
    setIsRevokeDialogOpen(true)
  }

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#1E3A5F]">Integration Assignments</h1>
            <p className="text-muted-foreground">
              Manage integration template assignments to tenants
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => setIsBulkAssignDialogOpen(true)}
              variant="outline"
            >
              <Users className="h-4 w-4 mr-2 flex-shrink-0" />
              <span className="truncate">Bulk Assign</span>
            </Button>
            <Button
              onClick={() => setIsAssignDialogOpen(true)}
              className="bg-secondary hover:bg-secondary/90"
            >
              <Plus className="h-4 w-4 mr-2 flex-shrink-0" />
              <span className="truncate">Assign Integration</span>
            </Button>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex gap-4">
              <div className="flex-1">
                <Select value={tenantFilter} onValueChange={setTenantFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by tenant" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Tenants</SelectItem>
                    {tenants.map((tenant) => (
                      <SelectItem key={tenant.id} value={tenant.id}>
                        {tenant.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1">
                <Select value={templateFilter} onValueChange={setTemplateFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by template" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Templates</SelectItem>
                    {templates.map((template) => (
                      <SelectItem key={template.id} value={template.id}>
                        {template.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Assignments List */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F] flex items-center justify-between">
              <span>
                Assignments {assignments.length > 0 && `(${assignments.length})`}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-secondary" />
              </div>
            ) : error ? (
              <div className="text-center py-12">
                <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                <p className="text-red-600">{error}</p>
                <Button
                  variant="outline"
                  onClick={fetchAssignments}
                  className="mt-4"
                >
                  Try Again
                </Button>
              </div>
            ) : assignments.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Template</TableHead>
                      <TableHead>Tenant</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Usage Quota</TableHead>
                      <TableHead>Assigned</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {assignments.map((assignment) => (
                      <TableRow key={assignment.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="bg-secondary/10 p-2 rounded-lg">
                              <Package className="h-4 w-4 text-secondary" />
                            </div>
                            <div>
                              <p className="font-medium text-[#1E3A5F]">
                                {assignment.template.name}
                              </p>
                              <div className="flex items-center gap-2 mt-1">
                                <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">
                                  {assignment.template.provider}
                                </code>
                                {getCategoryBadge(assignment.template.category)}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium text-[#1E3A5F]">
                              {assignment.tenant.name}
                            </p>
                            <div className="mt-1">
                              {getTypeBadge(assignment.tenant.type)}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            {assignment.isShared && (
                              <Badge
                                variant="outline"
                                className="bg-blue-50 text-blue-700 border-blue-200"
                              >
                                <Share2 className="h-3 w-3 mr-1" />
                                Shared
                              </Badge>
                            )}
                            {assignment.integrations.length > 0 ? (
                              <Badge
                                variant="outline"
                                className="bg-green-50 text-green-700 border-green-200"
                              >
                                {assignment.integrations.length} instance
                                {assignment.integrations.length !== 1 ? "s" : ""}
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="bg-gray-50 text-gray-700 border-gray-200"
                              >
                                Not configured
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {assignment.requestsPerDay ||
                            assignment.requestsPerMonth ||
                            assignment.rateLimit ? (
                            <div className="text-sm space-y-1">
                              {assignment.requestsPerDay && (
                                <div className="text-muted-foreground">
                                  {assignment.requestsPerDay.toLocaleString()}/day
                                </div>
                              )}
                              {assignment.requestsPerMonth && (
                                <div className="text-muted-foreground">
                                  {assignment.requestsPerMonth.toLocaleString()}/month
                                </div>
                              )}
                              {assignment.rateLimit && (
                                <div className="text-muted-foreground">
                                  {assignment.rateLimit}/min
                                </div>
                              )}
                              {assignment.enforcementPolicy && (
                                <Badge variant="outline" className="text-xs">
                                  {assignment.enforcementPolicy}
                                </Badge>
                              )}
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">No limits</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <div className="text-muted-foreground">
                              {format(new Date(assignment.assignedAt), "MMM d, yyyy")}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {format(new Date(assignment.assignedAt), "h:mm a")}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => handleViewUsage(assignment.id)}
                              >
                                <BarChart className="h-4 w-4 mr-2" />
                                View Usage
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => router.push(`/super-admin/tenants/${assignment.tenantId}`)}
                              >
                                <Users className="h-4 w-4 mr-2" />
                                View Tenant
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => router.push(`/super-admin/integration-templates/${assignment.templateId}`)}
                              >
                                <Package className="h-4 w-4 mr-2" />
                                View Template
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => handleRevoke(assignment)}
                                className="text-red-600"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Revoke Assignment
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-12">
                <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No assignments found</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {tenantFilter !== "all" || templateFilter !== "all"
                    ? "Try adjusting your filters"
                    : "Assign integrations to tenants to get started"}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <AssignIntegrationDialog
        open={isAssignDialogOpen}
        onOpenChange={setIsAssignDialogOpen}
        onSuccess={fetchAssignments}
        preselectedTemplateId={templateFilter !== "all" ? templateFilter : undefined}
        preselectedTenantId={tenantFilter !== "all" ? tenantFilter : undefined}
      />

      <BulkAssignIntegrationDialog
        open={isBulkAssignDialogOpen}
        onOpenChange={setIsBulkAssignDialogOpen}
        onSuccess={fetchAssignments}
      />

      <RevokeAssignmentDialog
        open={isRevokeDialogOpen}
        onOpenChange={setIsRevokeDialogOpen}
        assignment={selectedAssignment}
        onSuccess={fetchAssignments}
      />
    </>
  )
}

function IntegrationAssignmentsPage() {
  return (
    <SuperAdminLayout>
      <Suspense fallback={
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-secondary" />
        </div>
      }>
        <IntegrationAssignmentsContent />
      </Suspense>
    </SuperAdminLayout>
  )
}

export default withSuperAdminPage(IntegrationAssignmentsPage)



