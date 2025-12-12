"use client"

import React, { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui"
import { Button } from "@/components/ui"
import { Badge } from "@/components/ui"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui"
import { useToast } from "@/components/ui"
import { Loader2, Mail, RefreshCw, UserCog, Users, UserX, UserCheck, ChevronDown, ChevronRight, Phone, Shield, Clock, Eye, EyeOff, Trash2, RotateCcw, AlertCircle } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui"
import { format } from "date-fns"
import { TenantAdminPasswordResetDialog } from "./tenant-admin-password-reset-dialog"

interface TenantAdministrator {
  id: string
  name: string
  email: string
  phone?: string
  role: string
  status: string
  createdAt: string
  lastLoginAt?: string
  permissions?: string[]
  activityHistory?: ActivityLog[]
}

interface ActivityLog {
  id: string
  action: string
  timestamp: string
  details?: string
}

interface TenantAdministratorsListProps {
  tenantId: string
  tenantName: string
  refreshKey?: number
}

export function TenantAdministratorsList({
  tenantId,
  tenantName,
  refreshKey = 0,
}: TenantAdministratorsListProps) {
  const { toast } = useToast()
  const [administrators, setAdministrators] = useState<TenantAdministrator[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resettingAdmin, setResettingAdmin] = useState<TenantAdministrator | null>(null)
  const [isResetting, setIsResetting] = useState(false)
  const [statusChangeAdmin, setStatusChangeAdmin] = useState<TenantAdministrator | null>(null)
  const [isChangingStatus, setIsChangingStatus] = useState(false)
  const [expandedAdminId, setExpandedAdminId] = useState<string | null>(null)
  const [adminDetails, setAdminDetails] = useState<Record<string, TenantAdministrator>>({})
  const [loadingDetails, setLoadingDetails] = useState<string | null>(null)
  const [deleteAdmin, setDeleteAdmin] = useState<TenantAdministrator | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [viewPasswordAdmin, setViewPasswordAdmin] = useState<TenantAdministrator | null>(null)
  const [passwordInfo, setPasswordInfo] = useState<any>(null)
  const [isLoadingPassword, setIsLoadingPassword] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [enhancedResetAdmin, setEnhancedResetAdmin] = useState<TenantAdministrator | null>(null)

  useEffect(() => {
    fetchAdministrators()
  }, [tenantId, refreshKey])

  const fetchAdministrators = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/tenants/${tenantId}/admins`)
      if (!response.ok) {
        throw new Error("Failed to fetch administrators")
      }
      const data = await response.json()
      setAdministrators(data.administrators || [])
    } catch (err) {
      console.error("Error fetching administrators:", err)
      setError(err instanceof Error ? err.message : "Failed to load administrators")
      toast({
        title: "Error",
        description: "Failed to load tenant administrators. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handlePasswordReset = async () => {
    if (!resettingAdmin) return

    setIsResetting(true)
    try {
      const response = await fetch(
        `/api/tenants/${tenantId}/admins/${resettingAdmin.id}/reset-password`,
        {
          method: "POST",
        }
      )

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || "Failed to reset password")
      }

      toast({
        title: "Success",
        description: `Password reset email sent to ${resettingAdmin.email}`,
      })

      setResettingAdmin(null)
    } catch (error) {
      console.error("Error resetting password:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to reset password",
        variant: "destructive",
      })
    } finally {
      setIsResetting(false)
    }
  }

  const handleStatusChange = async () => {
    if (!statusChangeAdmin) return

    const newStatus = statusChangeAdmin.status.toLowerCase() === "active" ? "inactive" : "active"
    setIsChangingStatus(true)

    try {
      const response = await fetch(
        `/api/tenants/${tenantId}/admins/${statusChangeAdmin.id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: newStatus }),
        }
      )

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || "Failed to update administrator status")
      }

      toast({
        title: "Success",
        description: `Administrator ${newStatus === "active" ? "reactivated" : "deactivated"} successfully`,
      })

      setStatusChangeAdmin(null)
      fetchAdministrators() // Refresh the list
    } catch (error) {
      console.error("Error updating administrator status:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update administrator status",
        variant: "destructive",
      })
    } finally {
      setIsChangingStatus(false)
    }
  }

  const handleDeleteAdmin = async () => {
    if (!deleteAdmin) return

    setIsDeleting(true)
    try {
      const response = await fetch(
        `/api/tenants/${tenantId}/admins/${deleteAdmin.id}`,
        {
          method: "DELETE",
        }
      )

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || "Failed to delete administrator")
      }

      toast({
        title: "Success",
        description: `Administrator ${deleteAdmin.name} has been deleted successfully`,
      })

      setDeleteAdmin(null)
      fetchAdministrators() // Refresh the list
    } catch (error) {
      console.error("Error deleting administrator:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete administrator",
        variant: "destructive",
      })
    } finally {
      setIsDeleting(false)
    }
  }

  const handleViewPassword = async (admin: TenantAdministrator) => {
    setViewPasswordAdmin(admin)
    setIsLoadingPassword(true)
    setShowPassword(false)

    try {
      const response = await fetch(`/api/tenants/${tenantId}/admins/${admin.id}/password`)

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || "Failed to fetch password information")
      }

      const data = await response.json()
      setPasswordInfo(data)
    } catch (error) {
      console.error("Error fetching password info:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to fetch password information",
        variant: "destructive",
      })
      setViewPasswordAdmin(null)
    } finally {
      setIsLoadingPassword(false)
    }
  }

  const fetchAdministratorDetails = async (adminId: string) => {
    if (adminDetails[adminId]) {
      // Already have details, just toggle
      setExpandedAdminId(expandedAdminId === adminId ? null : adminId)
      return
    }

    setLoadingDetails(adminId)
    try {
      const response = await fetch(`/api/tenants/${tenantId}/admins/${adminId}`)
      if (!response.ok) {
        throw new Error("Failed to fetch administrator details")
      }
      const details = await response.json()
      setAdminDetails(prev => ({ ...prev, [adminId]: details }))
      setExpandedAdminId(adminId)
    } catch (error) {
      console.error("Error fetching administrator details:", error)
      toast({
        title: "Error",
        description: "Failed to load administrator details",
        variant: "destructive",
      })
    } finally {
      setLoadingDetails(null)
    }
  }

  const toggleAdminDetails = (adminId: string) => {
    if (expandedAdminId === adminId) {
      setExpandedAdminId(null)
    } else {
      fetchAdministratorDetails(adminId)
    }
  }

  const getStatusBadge = (status: string | undefined) => {
    const variants: Record<
      string,
      { variant: "default" | "secondary" | "destructive" | "outline"; className: string }
    > = {
      active: { variant: "default", className: "bg-green-100 text-green-800 hover:bg-green-100" },
      inactive: {
        variant: "secondary",
        className: "bg-gray-100 text-gray-800 hover:bg-gray-100",
      },
      suspended: {
        variant: "destructive",
        className: "bg-red-100 text-red-800 hover:bg-red-100",
      },
    }

    // Handle undefined status gracefully
    const safeStatus = status || 'active'
    const config = variants[safeStatus.toLowerCase()] || variants.active

    return (
      <Badge variant={config.variant} className={config.className}>
        {safeStatus.charAt(0).toUpperCase() + safeStatus.slice(1)}
      </Badge>
    )
  }

  return (
    <>
      <Card className="relative">
        <CardHeader>
          <div className="flex items-center justify-end">
            <Button
              onClick={fetchAdministrators}
              variant="outline"
              size="sm"
              disabled={isLoading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent className="relative">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-secondary" />
              <span className="ml-2 text-sm text-muted-foreground">
                Loading administrators...
              </span>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-red-600 text-sm mb-4">{error}</p>
              <Button variant="outline" size="sm" onClick={fetchAdministrators}>
                Retry
              </Button>
            </div>
          ) : administrators.length === 0 ? (
            <div className="text-center py-12">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No administrators found</p>
              <p className="text-sm text-muted-foreground mt-1">
                Create a tenant administrator to manage this tenant
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto overflow-y-visible">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {administrators.map((admin) => (
                    <React.Fragment key={admin.id}>
                      <TableRow
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => toggleAdminDetails(admin.id)}
                      >
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {loadingDetails === admin.id ? (
                              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                            ) : expandedAdminId === admin.id ? (
                              <ChevronDown className="h-4 w-4 text-muted-foreground" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-muted-foreground" />
                            )}
                            <div className="bg-secondary/10 p-2 rounded-lg">
                              <UserCog className="h-4 w-4 text-secondary" />
                            </div>
                            <span className="font-medium text-[#1E3A5F]">{admin.name}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">{admin.email}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {admin.role}
                          </Badge>
                        </TableCell>
                        <TableCell>{getStatusBadge(admin.status)}</TableCell>
                        <TableCell>
                          <span className="text-sm text-muted-foreground">
                            {format(new Date(admin.createdAt), "MMM d, yyyy")}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center gap-1 justify-end">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleViewPassword(admin)
                              }}
                              title="View password information"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>

                            <Select
                              disabled={admin.status.toLowerCase() !== "active"}
                              onValueChange={(value: string) => {
                                if (value === "quick-reset") {
                                  setResettingAdmin(admin)
                                } else if (value === "advanced-reset") {
                                  setEnhancedResetAdmin(admin)
                                }
                              }}
                            >
                              <SelectTrigger className="h-8 w-auto min-w-[120px] border-0 bg-transparent hover:bg-muted/50">
                                <div className="flex items-center gap-1">
                                  <RotateCcw className="h-4 w-4" />
                                  <span className="text-xs">Reset</span>
                                  <ChevronDown className="h-3 w-3" />
                                </div>
                              </SelectTrigger>
                              <SelectContent align="end" className="z-50">
                                <SelectItem value="quick-reset">
                                  <div className="flex items-center gap-2">
                                    <Mail className="h-4 w-4" />
                                    <span>Quick Reset (Email)</span>
                                  </div>
                                </SelectItem>
                                <SelectItem value="advanced-reset">
                                  <div className="flex items-center gap-2">
                                    <Shield className="h-4 w-4" />
                                    <span>Advanced Reset</span>
                                  </div>
                                </SelectItem>
                              </SelectContent>
                            </Select>

                            {admin.status.toLowerCase() === "active" ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setStatusChangeAdmin(admin)
                                }}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                title="Deactivate administrator"
                              >
                                <UserX className="h-4 w-4" />
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setStatusChangeAdmin(admin)
                                }}
                                className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                title="Reactivate administrator"
                              >
                                <UserCheck className="h-4 w-4" />
                              </Button>
                            )}

                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                setDeleteAdmin(admin)
                              }}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              title="Delete administrator"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>

                      {/* Expanded Details Row */}
                      {expandedAdminId === admin.id && adminDetails[admin.id] && (
                        <TableRow>
                          <TableCell colSpan={6} className="bg-muted/20 p-6">
                            <div className="space-y-4">
                              <h4 className="font-semibold text-[#1E3A5F] mb-3">Administrator Details</h4>

                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {/* Contact Information */}
                                <div className="space-y-2">
                                  <h5 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">Contact Information</h5>
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-2 text-sm">
                                      <Mail className="h-4 w-4 text-muted-foreground" />
                                      <span>{adminDetails[admin.id].email}</span>
                                    </div>
                                    {adminDetails[admin.id].phone && (
                                      <div className="flex items-center gap-2 text-sm">
                                        <Phone className="h-4 w-4 text-muted-foreground" />
                                        <span>{adminDetails[admin.id].phone}</span>
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* Account Information */}
                                <div className="space-y-2">
                                  <h5 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">Account Information</h5>
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-2 text-sm">
                                      <Shield className="h-4 w-4 text-muted-foreground" />
                                      <span>Role: {adminDetails[admin.id].role}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm">
                                      <Clock className="h-4 w-4 text-muted-foreground" />
                                      <span>
                                        Created: {format(new Date(adminDetails[admin.id].createdAt), "MMM d, yyyy 'at' h:mm a")}
                                      </span>
                                    </div>
                                    {adminDetails[admin.id].lastLoginAt && (
                                      <div className="flex items-center gap-2 text-sm">
                                        <Clock className="h-4 w-4 text-muted-foreground" />
                                        <span>
                                          Last Login: {format(new Date(adminDetails[admin.id].lastLoginAt!), "MMM d, yyyy 'at' h:mm a")}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* Permissions */}
                                {adminDetails[admin.id].permissions && adminDetails[admin.id].permissions!.length > 0 && (
                                  <div className="space-y-2">
                                    <h5 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">Permissions</h5>
                                    <div className="flex flex-wrap gap-1">
                                      {adminDetails[admin.id].permissions!.map((permission, index) => (
                                        <Badge key={index} variant="secondary" className="text-xs">
                                          {permission}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Activity History */}
                              {adminDetails[admin.id].activityHistory && adminDetails[admin.id].activityHistory!.length > 0 && (
                                <div className="space-y-2 mt-4">
                                  <h5 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">Recent Activity</h5>
                                  <div className="space-y-2 max-h-32 overflow-y-auto">
                                    {adminDetails[admin.id].activityHistory!.slice(0, 5).map((activity) => (
                                      <div key={activity.id} className="flex items-center justify-between text-sm p-2 bg-background rounded border">
                                        <div>
                                          <span className="font-medium">{activity.action}</span>
                                          {activity.details && (
                                            <span className="text-muted-foreground ml-2">- {activity.details}</span>
                                          )}
                                        </div>
                                        <span className="text-xs text-muted-foreground">
                                          {format(new Date(activity.timestamp), "MMM d, h:mm a")}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Password Reset Confirmation Dialog */}
      <AlertDialog
        open={!!resettingAdmin}
        onOpenChange={(open: boolean) => !open && setResettingAdmin(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset Password</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to reset the password for {resettingAdmin?.name}?
              <br />
              <br />
              A password reset email will be sent to {resettingAdmin?.email}. The administrator
              will need to follow the link in the email to set a new password.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isResetting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handlePasswordReset}
              disabled={isResetting}
              className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
            >
              {isResetting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                "Send Reset Email"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Status Change Confirmation Dialog */}
      <AlertDialog
        open={!!statusChangeAdmin}
        onOpenChange={(open: boolean) => !open && setStatusChangeAdmin(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {statusChangeAdmin?.status.toLowerCase() === "active" ? "Deactivate" : "Reactivate"} Administrator
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to {statusChangeAdmin?.status.toLowerCase() === "active" ? "deactivate" : "reactivate"} {statusChangeAdmin?.name}?
              <br />
              <br />
              {statusChangeAdmin?.status.toLowerCase() === "active" ? (
                <>
                  This will prevent the administrator from logging into the tenant portal.
                  You can reactivate their account at any time.
                </>
              ) : (
                <>
                  This will restore the administrator's access to the tenant portal.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isChangingStatus}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleStatusChange}
              disabled={isChangingStatus}
              className={
                statusChangeAdmin?.status.toLowerCase() === "active"
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-green-600 hover:bg-green-700"
              }
            >
              {isChangingStatus ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {statusChangeAdmin?.status.toLowerCase() === "active" ? "Deactivating..." : "Reactivating..."}
                </>
              ) : (
                <>
                  {statusChangeAdmin?.status.toLowerCase() === "active" ? (
                    <>
                      <UserX className="mr-2 h-4 w-4" />
                      Deactivate
                    </>
                  ) : (
                    <>
                      <UserCheck className="mr-2 h-4 w-4" />
                      Reactivate
                    </>
                  )}
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Administrator Confirmation Dialog */}
      <AlertDialog
        open={!!deleteAdmin}
        onOpenChange={(open: boolean) => !open && setDeleteAdmin(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Administrator</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete {deleteAdmin?.name}?
              <br />
              <br />
              <strong>This action cannot be undone.</strong> The administrator will lose access to the tenant portal
              and all their data will be removed from the system.
              <br />
              <br />
              Email: {deleteAdmin?.email}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAdmin}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Administrator
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* View Password Information Dialog */}
      <AlertDialog
        open={!!viewPasswordAdmin}
        onOpenChange={(open: boolean) => !open && setViewPasswordAdmin(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Password Information</AlertDialogTitle>
            <AlertDialogDescription>
              Password details for {viewPasswordAdmin?.name}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {isLoadingPassword ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-secondary" />
              <span className="ml-2 text-sm text-muted-foreground">
                Loading password information...
              </span>
            </div>
          ) : passwordInfo ? (
            <div className="space-y-4">
              <div className="p-4 bg-muted/20 rounded-lg">
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Administrator</label>
                    <p className="text-sm">{passwordInfo.adminName}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Email</label>
                    <p className="text-sm">{passwordInfo.adminEmail}</p>
                  </div>

                  {passwordInfo.hasTemporaryPassword ? (
                    <>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Temporary Password</label>
                        <div className="flex items-center gap-2 mt-1">
                          <code className="text-sm bg-background px-2 py-1 rounded border font-mono">
                            {showPassword ? passwordInfo.temporaryPassword : '••••••••••••••••'}
                          </code>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowPassword(!showPassword)}
                          >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </Button>
                        </div>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Expires At</label>
                        <p className="text-sm">
                          {passwordInfo.passwordExpiresAt ?
                            format(new Date(passwordInfo.passwordExpiresAt), "MMM d, yyyy 'at' h:mm a") :
                            'Not set'
                          }
                        </p>
                      </div>
                      {passwordInfo.isExpired && (
                        <div className="flex items-center gap-2 text-red-600">
                          <AlertCircle className="h-4 w-4" />
                          <span className="text-sm">This temporary password has expired</span>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-center py-4">
                      <Shield className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">
                        No temporary password information available.
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        The administrator has likely already set their own password.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {!passwordInfo.hasTemporaryPassword && (
                <div className="text-center">
                  <div className="flex gap-2 justify-center">
                    <Button
                      onClick={() => {
                        setViewPasswordAdmin(null)
                        if (viewPasswordAdmin) {
                          setResettingAdmin(viewPasswordAdmin)
                        }
                      }}
                      variant="outline"
                      size="sm"
                    >
                      <Mail className="h-4 w-4 mr-2" />
                      Quick Reset
                    </Button>
                    <Button
                      onClick={() => {
                        setViewPasswordAdmin(null)
                        if (viewPasswordAdmin) {
                          setEnhancedResetAdmin(viewPasswordAdmin)
                        }
                      }}
                      className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
                      size="sm"
                    >
                      <Shield className="h-4 w-4 mr-2" />
                      Advanced Reset
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : null}

          <AlertDialogFooter>
            <AlertDialogCancel>Close</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Enhanced Password Reset Dialog */}
      <TenantAdminPasswordResetDialog
        open={!!enhancedResetAdmin}
        onOpenChange={(open: boolean) => !open && setEnhancedResetAdmin(null)}
        admin={enhancedResetAdmin}
        tenantId={tenantId}
        tenantName={tenantName}
        onSuccess={() => {
          setEnhancedResetAdmin(null)
          fetchAdministrators()
        }}
      />
    </>
  )
}

