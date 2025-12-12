"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui"
import { Button } from "@/components/ui"
import { Input } from "@/components/ui"
import { Label } from "@/components/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui"
import { Switch } from "@/components/ui"
import { Badge } from "@/components/ui"
import { useToast } from "@/components/ui"
import {
  Loader2,
  Save,
  Database,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Activity,
  Clock,
  HardDrive,
  Zap,
  Users
} from "lucide-react"

interface SharedDatabaseInfo {
  status: 'healthy' | 'degraded' | 'unhealthy'
  connectionStatus: boolean
  databaseSizeMB: number
  activeConnections: number
  maxConnections: number
  avgQueryTimeMs: number
  slowQueries: number
  totalTenants: number
  lastBackup?: Date
  warnings: string[]
}

interface BackupSchedule {
  id?: string
  frequency: string
  time: string
  dayOfWeek?: number
  dayOfMonth?: number
  incrementalEnabled: boolean
  incrementalFrequency?: string
  location: string
  retentionDays: number
  isActive: boolean
  lastBackupAt?: string
  nextBackupAt?: string
}

export function SharedDatabaseTab() {
  const { toast } = useToast()
  const [databaseInfo, setDatabaseInfo] = useState<SharedDatabaseInfo | null>(null)
  const [schedule, setSchedule] = useState<BackupSchedule | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingInfo, setIsLoadingInfo] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isTriggeringBackup, setIsTriggeringBackup] = useState(false)

  useEffect(() => {
    fetchSharedDatabaseInfo()
    fetchBackupSchedule()
  }, [])

  const fetchSharedDatabaseInfo = async () => {
    try {
      setIsLoadingInfo(true)
      const response = await fetch('/api/database/shared/health')
      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          setDatabaseInfo(data.info)
        } else {
          throw new Error(data.error || 'Failed to fetch database health')
        }
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }
    } catch (error) {
      console.error("Failed to fetch shared database info:", error)

      // Show fallback data so the UI still works
      setDatabaseInfo({
        status: 'degraded',
        connectionStatus: false,
        databaseSizeMB: 0,
        activeConnections: 0,
        maxConnections: 100,
        avgQueryTimeMs: 0,
        slowQueries: 0,
        totalTenants: 0,
        lastBackup: undefined,
        warnings: ['Unable to connect to database health API']
      })

      toast({
        title: "Warning",
        description: "Using fallback data - API connection failed",
        variant: "destructive",
      })
    } finally {
      setIsLoadingInfo(false)
    }
  }

  const fetchBackupSchedule = async () => {
    try {
      const response = await fetch('/api/database/shared/backup-schedule')
      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          setSchedule(data.schedule || getDefaultSchedule())
        } else {
          throw new Error(data.error || 'Failed to fetch backup schedule')
        }
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }
    } catch (error) {
      console.error("Failed to fetch backup schedule:", error)
      toast({
        title: "Warning",
        description: "Failed to fetch backup schedule, using defaults",
        variant: "destructive",
      })
      setSchedule(getDefaultSchedule())
    } finally {
      setIsLoading(false)
    }
  }

  const getDefaultSchedule = (): BackupSchedule => ({
    frequency: "daily",
    time: "02:00",
    incrementalEnabled: true,
    incrementalFrequency: "every_6_hours",
    location: "s3://healthai-backups/shared-database",
    retentionDays: 30,
    isActive: true,
  })

  const handleSaveSchedule = async () => {
    if (!schedule) return

    // Validate location
    if (!schedule.location || schedule.location.trim() === "") {
      toast({
        title: "Validation Error",
        description: "Backup location is required",
        variant: "destructive",
      })
      return
    }

    try {
      setIsSaving(true)
      const response = await fetch('/api/database/shared/backup-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(schedule),
      })

      if (response.ok) {
        const data = await response.json()
        setSchedule(data.schedule)
        toast({
          title: "Success",
          description: "Shared database backup schedule saved successfully",
        })
      } else {
        const error = await response.json()
        toast({
          title: "Error",
          description: error.error || "Failed to save backup schedule",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Failed to save backup schedule:", error)
      toast({
        title: "Error",
        description: "Failed to save backup schedule",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleTriggerBackup = async () => {
    try {
      setIsTriggeringBackup(true)
      const response = await fetch('/api/database/shared/backup/trigger', {
        method: 'POST',
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Shared database backup triggered successfully",
        })
        fetchBackupSchedule() // Refresh to get updated lastBackupAt
        fetchSharedDatabaseInfo() // Refresh database info
      } else {
        const error = await response.json()
        toast({
          title: "Error",
          description: error.error || "Failed to trigger backup",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Failed to trigger backup:", error)
      toast({
        title: "Error",
        description: "Failed to trigger backup",
        variant: "destructive",
      })
    } finally {
      setIsTriggeringBackup(false)
    }
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Shared Database Health Status */}
      <Card>
        <CardHeader>
          <CardTitle className="text-[#1E3A5F] flex items-center gap-2">
            <Database className="h-5 w-5" />
            Shared Database Health
          </CardTitle>
          <CardDescription>
            Real-time health metrics and status for the shared database serving all tenants
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex justify-between items-center">
            <h4 className="font-semibold text-gray-900 text-lg">Health Status</h4>
            <Button
              onClick={fetchSharedDatabaseInfo}
              disabled={isLoadingInfo}
              size="sm"
              className="!bg-[#FF6B35] hover:!bg-[#FF6B35]/90 !text-white !border-0"
            >
              {isLoadingInfo ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
            </Button>
          </div>

          {databaseInfo ? (
            <div className="space-y-6">
              {/* Overall Status */}
              <div className="flex items-center gap-3">
                {databaseInfo.status === 'healthy' && (
                  <CheckCircle className="h-6 w-6 text-green-500" />
                )}
                {databaseInfo.status === 'degraded' && (
                  <AlertTriangle className="h-6 w-6 text-yellow-500" />
                )}
                {databaseInfo.status === 'unhealthy' && (
                  <XCircle className="h-6 w-6 text-red-500" />
                )}
                <div>
                  <Badge
                    variant={
                      databaseInfo.status === 'healthy' ? 'default' :
                        databaseInfo.status === 'degraded' ? 'secondary' : 'destructive'
                    }
                    className="text-sm"
                  >
                    {databaseInfo.status.toUpperCase()}
                  </Badge>
                  <p className="text-sm text-muted-foreground mt-1">
                    Connection: {databaseInfo.connectionStatus ? 'Active' : 'Failed'}
                  </p>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <HardDrive className="h-4 w-4 text-blue-500" />
                    <span className="text-sm font-medium">Database Size</span>
                  </div>
                  <p className="text-2xl font-bold">{databaseInfo.databaseSizeMB} MB</p>
                </div>

                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Activity className="h-4 w-4 text-green-500" />
                    <span className="text-sm font-medium">Connections</span>
                  </div>
                  <p className="text-2xl font-bold">
                    {databaseInfo.activeConnections}/{databaseInfo.maxConnections}
                  </p>
                </div>

                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Zap className="h-4 w-4 text-yellow-500" />
                    <span className="text-sm font-medium">Avg Query Time</span>
                  </div>
                  <p className="text-2xl font-bold">{databaseInfo.avgQueryTimeMs} ms</p>
                </div>

                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Users className="h-4 w-4 text-purple-500" />
                    <span className="text-sm font-medium">Total Tenants</span>
                  </div>
                  <p className="text-2xl font-bold">{databaseInfo.totalTenants}</p>
                </div>
              </div>

              {/* Performance Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="h-4 w-4 text-orange-500" />
                    <span className="text-sm font-medium">Slow Queries</span>
                  </div>
                  <p className="text-lg font-semibold">{databaseInfo.slowQueries}</p>
                  <p className="text-xs text-muted-foreground">Queries taking &gt;1000ms</p>
                </div>

                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Database className="h-4 w-4 text-blue-500" />
                    <span className="text-sm font-medium">Last Backup</span>
                  </div>
                  <p className="text-lg font-semibold">
                    {databaseInfo.lastBackup
                      ? new Date(databaseInfo.lastBackup).toLocaleDateString()
                      : 'Never'
                    }
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {databaseInfo.lastBackup
                      ? new Date(databaseInfo.lastBackup).toLocaleTimeString()
                      : 'No backup found'
                    }
                  </p>
                </div>
              </div>

              {/* Warnings */}
              {databaseInfo.warnings.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">Warnings</Label>
                  {databaseInfo.warnings.map((warning, index) => (
                    <div key={index} className="flex items-center gap-2 p-3 bg-yellow-50 rounded-md border border-yellow-200">
                      <AlertTriangle className="h-4 w-4 text-yellow-500" />
                      <span className="text-sm">{warning}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Click refresh to load database health metrics</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Backup Management */}
      <Card>
        <CardHeader>
          <CardTitle className="text-[#1E3A5F]">Shared Database Backup Management</CardTitle>
          <CardDescription>
            Configure automated backup schedules for the shared database serving all tenants
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Backup Frequency */}
          <div className="space-y-2">
            <Label htmlFor="frequency">Backup Frequency</Label>
            <Select
              value={schedule?.frequency || "daily"}
              onValueChange={(value: string) => setSchedule({ ...schedule!, frequency: value })}
            >
              <SelectTrigger id="frequency">
                <SelectValue placeholder="Select frequency" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="daily">Daily</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Backup Time */}
          <div className="space-y-2">
            <Label htmlFor="time">Backup Time (HH:MM)</Label>
            <Input
              id="time"
              type="time"
              value={schedule?.time || "02:00"}
              onChange={(e) => setSchedule({ ...schedule!, time: e.target.value })}
            />
          </div>

          {/* Day of Week (for weekly) */}
          {schedule?.frequency === "weekly" && (
            <div className="space-y-2">
              <Label htmlFor="dayOfWeek">Day of Week</Label>
              <Select
                value={schedule?.dayOfWeek?.toString() || "0"}
                onValueChange={(value: string) => setSchedule({ ...schedule!, dayOfWeek: parseInt(value) })}
              >
                <SelectTrigger id="dayOfWeek">
                  <SelectValue placeholder="Select day" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">Sunday</SelectItem>
                  <SelectItem value="1">Monday</SelectItem>
                  <SelectItem value="2">Tuesday</SelectItem>
                  <SelectItem value="3">Wednesday</SelectItem>
                  <SelectItem value="4">Thursday</SelectItem>
                  <SelectItem value="5">Friday</SelectItem>
                  <SelectItem value="6">Saturday</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Day of Month (for monthly) */}
          {schedule?.frequency === "monthly" && (
            <div className="space-y-2">
              <Label htmlFor="dayOfMonth">Day of Month</Label>
              <Input
                id="dayOfMonth"
                type="number"
                min="1"
                max="31"
                value={schedule?.dayOfMonth || 1}
                onChange={(e) => setSchedule({ ...schedule!, dayOfMonth: parseInt(e.target.value) })}
              />
            </div>
          )}

          {/* Backup Location */}
          <div className="space-y-2">
            <Label htmlFor="location">Backup Location</Label>
            <Input
              id="location"
              placeholder="s3://bucket-name/path or /backup/path"
              value={schedule?.location || ""}
              onChange={(e) => setSchedule({ ...schedule!, location: e.target.value })}
            />
            <p className="text-xs text-muted-foreground">
              Specify S3 bucket path or local storage path for shared database backups
            </p>
          </div>

          {/* Retention Days */}
          <div className="space-y-2">
            <Label htmlFor="retentionDays">Retention Period (days)</Label>
            <Input
              id="retentionDays"
              type="number"
              min="1"
              max="365"
              value={schedule?.retentionDays || 30}
              onChange={(e) => setSchedule({ ...schedule!, retentionDays: parseInt(e.target.value) })}
            />
          </div>

          {/* Incremental Backups */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="incrementalEnabled">Incremental Backups</Label>
                <p className="text-xs text-muted-foreground">
                  Enable incremental backups between full backups for better performance
                </p>
              </div>
              <Switch
                id="incrementalEnabled"
                checked={schedule?.incrementalEnabled || false}
                onCheckedChange={(checked) => setSchedule({ ...schedule!, incrementalEnabled: checked })}
              />
            </div>

            {schedule?.incrementalEnabled && (
              <div className="space-y-2 pl-4 border-l-2 border-blue-200">
                <Label htmlFor="incrementalFrequency">Incremental Frequency</Label>
                <Select
                  value={schedule?.incrementalFrequency || "every_6_hours"}
                  onValueChange={(value: string) => setSchedule({ ...schedule!, incrementalFrequency: value })}
                >
                  <SelectTrigger id="incrementalFrequency">
                    <SelectValue placeholder="Select frequency" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hourly">Hourly</SelectItem>
                    <SelectItem value="every_6_hours">Every 6 Hours</SelectItem>
                    <SelectItem value="every_12_hours">Every 12 Hours</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {/* Active Status */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="isActive">Schedule Active</Label>
              <p className="text-xs text-muted-foreground">
                Enable or disable the backup schedule
              </p>
            </div>
            <Switch
              id="isActive"
              checked={schedule?.isActive ?? true}
              onCheckedChange={(checked) => setSchedule({ ...schedule!, isActive: checked })}
            />
          </div>

          {/* Save Button */}
          <Button
            onClick={handleSaveSchedule}
            disabled={isSaving}
            className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Backup Schedule
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Immediate Backup */}
      <Card>
        <CardHeader>
          <CardTitle className="text-[#1E3A5F]">Manual Backup</CardTitle>
          <CardDescription>
            Trigger an immediate full backup of the shared database
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {schedule?.lastBackupAt && (
            <div>
              <p className="text-sm font-medium text-[#1E3A5F]">Last Backup</p>
              <p className="text-sm text-muted-foreground">
                {new Date(schedule.lastBackupAt).toLocaleString()}
              </p>
            </div>
          )}
          {schedule?.nextBackupAt && (
            <div>
              <p className="text-sm font-medium text-[#1E3A5F]">Next Scheduled Backup</p>
              <p className="text-sm text-muted-foreground">
                {new Date(schedule.nextBackupAt).toLocaleString()}
              </p>
            </div>
          )}
          <Button
            onClick={handleTriggerBackup}
            disabled={isTriggeringBackup}
            variant="outline"
            className="w-full"
          >
            {isTriggeringBackup ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Triggering Backup...
              </>
            ) : (
              <>
                <Database className="h-4 w-4 mr-2" />
                Trigger Immediate Backup
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}