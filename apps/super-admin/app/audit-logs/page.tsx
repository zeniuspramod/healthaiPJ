'use client'

import { SuperAdminLayout } from '@/components/super-admin-layout'
import {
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
  Button,
} from "@/components/ui"
import { FileText, Loader2, AlertCircle, Info, AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState, useEffect } from 'react'
import { format } from 'date-fns'

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([])
  const [severityFilter, setSeverityFilter] = useState<string>('all')
  const [actionFilter, setActionFilter] = useState<string>('all')
  const [isLoading, setIsLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    loadLogs()
  }, [severityFilter, actionFilter, page])

  const loadLogs = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (severityFilter !== 'all') params.append('severity', severityFilter)
      if (actionFilter !== 'all') params.append('action', actionFilter)
      params.append('page', page.toString())

      const response = await fetch(`/api/audit-logs?${params}`)
      if (response.ok) {
        const data = await response.json()
        setLogs(data.logs || [])
        setTotalPages(data.totalPages || 1)
      }
    } catch (error) {
      console.error('Error loading audit logs:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const getSeverityBadge = (severity: string) => {
    const variants: Record<string, { icon: any; className: string }> = {
      info: { icon: Info, className: 'bg-blue-100 text-blue-800' },
      warning: { icon: AlertTriangle, className: 'bg-yellow-100 text-yellow-800' },
      critical: { icon: AlertCircle, className: 'bg-red-100 text-red-800' },
    }
    const config = variants[severity] || variants.info
    const Icon = config.icon

    return (
      <Badge className={config.className}>
        <Icon className="h-3 w-3 mr-1" />
        {severity.charAt(0).toUpperCase() + severity.slice(1)}
      </Badge>
    )
  }

  return (
    <SuperAdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-[#1E3A5F]">Audit Logs</h1>
          <p className="text-muted-foreground">
            Track all super admin actions and system events
          </p>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="grid gap-4 md:grid-cols-2">
              <Select value={severityFilter} onValueChange={setSeverityFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by severity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Severities</SelectItem>
                  <SelectItem value="info">Info</SelectItem>
                  <SelectItem value="warning">Warning</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
              <Select value={actionFilter} onValueChange={setActionFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by action" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Actions</SelectItem>
                  <SelectItem value="create_tenant">Create Tenant</SelectItem>
                  <SelectItem value="update_tenant">Update Tenant</SelectItem>
                  <SelectItem value="suspend_tenant">Suspend Tenant</SelectItem>
                  <SelectItem value="assign_license">Assign License</SelectItem>
                  <SelectItem value="revoke_license">Revoke License</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Audit Logs Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F]">Audit Trail</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-secondary" />
              </div>
            ) : logs.length > 0 ? (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Timestamp</TableHead>
                        <TableHead>Admin</TableHead>
                        <TableHead>Action</TableHead>
                        <TableHead>Entity</TableHead>
                        <TableHead>Severity</TableHead>
                        <TableHead>IP Address</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {logs.map((log) => (
                        <TableRow key={log.id}>
                          <TableCell>
                            <div className="text-sm">
                              {format(new Date(log.createdAt), 'MMM d, yyyy')}
                              <br />
                              <span className="text-muted-foreground">
                                {format(new Date(log.createdAt), 'HH:mm:ss')}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium text-[#1E3A5F]">
                                {log.admin?.firstName} {log.admin?.lastName}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {log.admin?.email}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                              {log.action}
                            </code>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="text-sm font-medium">{log.entityType}</p>
                              <p className="text-xs text-muted-foreground">
                                {log.entityId.substring(0, 8)}...
                              </p>
                            </div>
                          </TableCell>
                          <TableCell>{getSeverityBadge(log.severity)}</TableCell>
                          <TableCell>
                            <span className="text-sm text-muted-foreground">
                              {log.ipAddress || 'N/A'}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between mt-4">
                  <p className="text-sm text-muted-foreground">
                    Page {page} of {totalPages}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(page - 1)}
                      disabled={page === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(page + 1)}
                      disabled={page === totalPages}
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-12">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No audit logs found</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {severityFilter !== 'all' || actionFilter !== 'all'
                    ? 'Try adjusting your filters'
                    : 'Audit logs will appear here as actions are performed'}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </SuperAdminLayout>
  )
}

