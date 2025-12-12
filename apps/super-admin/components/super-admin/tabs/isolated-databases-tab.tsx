"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui"
import { Button } from "@/components/ui"
import { Input } from "@/components/ui"
import { Badge } from "@/components/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui"
import { useToast } from "@/components/ui"
import { 
  Loader2, 
  Database, 
  Search,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Server,
  Settings
} from "lucide-react"
import { DatabaseTab } from "../tabs/database-tab"

interface IsolatedTenant {
  id: string
  name: string
  subdomain: string
  status: string
  deploymentModel: string
  databaseStatus: 'connected' | 'disconnected' | 'error' | 'unknown'
  lastHealthCheck?: Date
  databaseSize?: number
  createdAt: Date
}

export function IsolatedDatabasesTab() {
  const { toast } = useToast()
  const [tenants, setTenants] = useState<IsolatedTenant[]>([])
  const [filteredTenants, setFilteredTenants] = useState<IsolatedTenant[]>([])
  const [selectedTenant, setSelectedTenant] = useState<IsolatedTenant | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [refreshingTenantId, setRefreshingTenantId] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>("all")

  useEffect(() => {
    fetchIsolatedTenants()
  }, [])

  useEffect(() => {
    // Filter tenants based on search query and status filter
    let filtered = tenants

    // Apply search filter
    if (searchQuery.trim() !== "") {
      filtered = filtered.filter(tenant =>
        tenant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tenant.subdomain.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tenant.status.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tenant.databaseStatus.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter(tenant => tenant.databaseStatus === statusFilter)
    }

    // Sort by database status (connected first, then by name)
    filtered.sort((a, b) => {
      if (a.databaseStatus === 'connected' && b.databaseStatus !== 'connected') return -1
      if (a.databaseStatus !== 'connected' && b.databaseStatus === 'connected') return 1
      return a.name.localeCompare(b.name)
    })

    setFilteredTenants(filtered)
  }, [tenants, searchQuery, statusFilter])

  const fetchIsolatedTenants = async () => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/tenants?deploymentModel=isolated&pageSize=100')
      if (response.ok) {
        const data = await response.json()
        const tenantsWithStatus = await Promise.all(
          (data.tenants || []).map(async (tenant: any) => {
            // Fetch database health status for each tenant
            let databaseStatus: 'connected' | 'disconnected' | 'error' | 'unknown' = 'unknown'
            let lastHealthCheck: Date | undefined
            let databaseSize: number | undefined

            try {
              const healthResponse = await fetch(`/api/tenants/${tenant.id}/database/health`)
              console.log(`Health check for ${tenant.name}: ${healthResponse.status}`)
              
              if (healthResponse.ok) {
                const healthData = await healthResponse.json()
                console.log(`Health data for ${tenant.name}:`, healthData)
                
                if (healthData.healthMetrics) {
                  databaseStatus = healthData.healthMetrics.connectionStatus ? 'connected' : 'disconnected'
                  lastHealthCheck = new Date() // Current time as last check time
                  databaseSize = healthData.healthMetrics.databaseSizeMB
                } else {
                  // No health metrics available, but API responded - assume disconnected
                  databaseStatus = 'disconnected'
                }
              } else if (healthResponse.status === 404) {
                // Health endpoint not available for this tenant
                databaseStatus = 'unknown'
              } else {
                const errorText = await healthResponse.text()
                console.log(`Health check error for ${tenant.name}:`, errorText)
                databaseStatus = 'error'
              }
            } catch (error) {
              console.warn(`Failed to fetch health for tenant ${tenant.id}:`, error)
              databaseStatus = 'error'
            }

            return {
              id: tenant.id,
              name: tenant.name,
              subdomain: tenant.subdomain || `tenant-${tenant.id}`,
              status: tenant.status || 'active',
              deploymentModel: tenant.deploymentModel,
              databaseStatus,
              lastHealthCheck,
              databaseSize,
              createdAt: new Date(tenant.createdAt)
            }
          })
        )
        setTenants(tenantsWithStatus)
      } else {
        throw new Error(`Failed to fetch tenants: ${response.status}`)
      }
    } catch (error) {
      console.error("Failed to fetch isolated tenants:", error)
      toast({
        title: "Error",
        description: "Failed to load isolated database tenants",
        variant: "destructive",
      })
      // Set empty array on error
      setTenants([])
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'disconnected':
        return <XCircle className="h-4 w-4 text-red-500" />
      case 'error':
        return <AlertTriangle className="h-4 w-4 text-red-500" />
      default:
        return <XCircle className="h-4 w-4 text-gray-400" />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'connected':
        return <Badge variant="default" className="bg-green-100 text-green-800">Connected</Badge>
      case 'disconnected':
        return <Badge variant="secondary">Disconnected</Badge>
      case 'error':
        return <Badge variant="destructive">Error</Badge>
      default:
        return <Badge variant="outline">Unknown</Badge>
    }
  }

  const formatFileSize = (sizeInMB: number) => {
    if (sizeInMB >= 1024) {
      return `${(sizeInMB / 1024).toFixed(1)} GB`
    }
    return `${sizeInMB} MB`
  }

  const formatTimeAgo = (date: Date) => {
    const now = new Date()
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))
    
    if (diffInMinutes < 60) {
      return `${diffInMinutes} minutes ago`
    } else if (diffInMinutes < 1440) {
      return `${Math.floor(diffInMinutes / 60)} hours ago`
    } else {
      return `${Math.floor(diffInMinutes / 1440)} days ago`
    }
  }

  const refreshTenantHealth = async (tenantId: string) => {
    try {
      setRefreshingTenantId(tenantId)
      
      const healthResponse = await fetch(`/api/tenants/${tenantId}/database/health`)
      let databaseStatus: 'connected' | 'disconnected' | 'error' | 'unknown' = 'unknown'
      let lastHealthCheck: Date | undefined
      let databaseSize: number | undefined

      if (healthResponse.ok) {
        const healthData = await healthResponse.json()
        if (healthData.healthMetrics) {
          databaseStatus = healthData.healthMetrics.connectionStatus ? 'connected' : 'disconnected'
          lastHealthCheck = new Date()
          databaseSize = healthData.healthMetrics.databaseSizeMB
        } else {
          databaseStatus = 'disconnected'
        }
      } else {
        databaseStatus = 'error'
      }

      // Update the tenant in the list
      setTenants(prevTenants => 
        prevTenants.map(tenant => 
          tenant.id === tenantId 
            ? { ...tenant, databaseStatus, lastHealthCheck, databaseSize }
            : tenant
        )
      )

      toast({
        title: "Health Status Updated",
        description: `Database status refreshed for tenant`,
      })
    } catch (error) {
      console.error(`Failed to refresh health for tenant ${tenantId}:`, error)
      toast({
        title: "Refresh Failed",
        description: "Failed to refresh database health status",
        variant: "destructive",
      })
    } finally {
      setRefreshingTenantId(null)
    }
  }

  if (selectedTenant) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-[#1E3A5F]">
              Database Management - {selectedTenant.name}
            </h2>
            <p className="text-muted-foreground">
              Isolated database operations for {selectedTenant.subdomain}.healthai.com
            </p>
          </div>
          <Button
            onClick={() => setSelectedTenant(null)}
            variant="outline"
          >
            ← Back to Tenant List
          </Button>
        </div>

        <DatabaseTab
          tenantId={selectedTenant.id}
          tenantName={selectedTenant.name}
          deploymentModel={selectedTenant.deploymentModel}
          tenant={{
            subdomain: selectedTenant.subdomain,
            subdomainStatus: selectedTenant.status
          }}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header and Search */}
      <Card>
        <CardHeader>
          <CardTitle className="text-[#1E3A5F] flex items-center gap-2">
            <Server className="h-5 w-5" />
            Isolated Database Tenants
          </CardTitle>
          <CardDescription>
            Select a tenant to manage their isolated database configuration and operations
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search tenants by name, subdomain, or status..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="connected">Connected</SelectItem>
                <SelectItem value="disconnected">Disconnected</SelectItem>
                <SelectItem value="error">Error</SelectItem>
                <SelectItem value="unknown">Unknown</SelectItem>
              </SelectContent>
            </Select>
            <Button
              onClick={fetchIsolatedTenants}
              disabled={isLoading}
              variant="outline"
              size="sm"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
            </Button>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-3 border rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <Database className="h-4 w-4 text-blue-500" />
                <span className="text-sm font-medium">Total Tenants</span>
              </div>
              <p className="text-xl font-bold">{filteredTenants.length}</p>
            </div>
            
            <div className="p-3 border rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <span className="text-sm font-medium">Connected</span>
              </div>
              <p className="text-xl font-bold">
                {filteredTenants.filter(t => t.databaseStatus === 'connected').length}
              </p>
            </div>
            
            <div className="p-3 border rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <AlertTriangle className="h-4 w-4 text-red-500" />
                <span className="text-sm font-medium">Issues</span>
              </div>
              <p className="text-xl font-bold">
                {filteredTenants.filter(t => t.databaseStatus === 'error' || t.databaseStatus === 'disconnected').length}
              </p>
            </div>
            
            <div className="p-3 border rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <Server className="h-4 w-4 text-purple-500" />
                <span className="text-sm font-medium">Total Size</span>
              </div>
              <p className="text-xl font-bold">
                {formatFileSize(filteredTenants.reduce((sum, t) => sum + (t.databaseSize || 0), 0))}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tenant List */}
      <Card>
        <CardHeader>
          <CardTitle className="text-[#1E3A5F]">Tenant Database List</CardTitle>
          <CardDescription>
            Click on a tenant to access their database management interface
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : filteredTenants.length > 0 ? (
            <div className="space-y-3">
              {filteredTenants.map((tenant) => (
                <div
                  key={tenant.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                  onClick={() => setSelectedTenant(tenant)}
                >
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(tenant.databaseStatus)}
                      <Database className="h-5 w-5 text-muted-foreground" />
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="font-semibold text-[#1E3A5F]">{tenant.name}</h3>
                        {getStatusBadge(tenant.databaseStatus)}
                        <Badge variant="outline" className="text-xs">
                          {tenant.deploymentModel}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>{tenant.subdomain}.healthai.com</span>
                        <span>•</span>
                        <span>Created {formatTimeAgo(tenant.createdAt)}</span>
                        {tenant.databaseSize && (
                          <>
                            <span>•</span>
                            <span>{formatFileSize(tenant.databaseSize)}</span>
                          </>
                        )}
                        {tenant.lastHealthCheck && (
                          <>
                            <span>•</span>
                            <span>Last check: {formatTimeAgo(tenant.lastHealthCheck)}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {tenant.lastHealthCheck && (
                      <div className="text-right text-xs text-muted-foreground">
                        <p>Last check:</p>
                        <p>{formatTimeAgo(tenant.lastHealthCheck)}</p>
                      </div>
                    )}
                    
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={refreshingTenantId === tenant.id}
                        onClick={(e) => {
                          e.stopPropagation()
                          refreshTenantHealth(tenant.id)
                        }}
                      >
                        {refreshingTenantId === tenant.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <RefreshCw className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        size="sm"
                        className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedTenant(tenant)
                        }}
                      >
                        <Settings className="h-4 w-4 mr-1" />
                        Manage
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Database className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold text-muted-foreground mb-2">
                {searchQuery ? 'No matching tenants found' : 'No isolated database tenants found'}
              </h3>
              <p className="text-muted-foreground">
                {searchQuery 
                  ? 'Try adjusting your search criteria'
                  : 'Tenants with isolated databases will appear here'
                }
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}