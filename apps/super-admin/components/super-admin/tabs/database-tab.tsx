"use client"

import { useState, useEffect } from "react"
import { DatabaseStatusCard } from "@/components/super-admin/database-status-card"
import { DatabaseProvisioningWizard } from "@/components/super-admin/database-provisioning-wizard"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Badge,
  Progress,
  Textarea,
  useToast,
} from "@healthai/ui"
import {
  Loader2,
  Save,
  Database,
  Globe,
  ExternalLink,
  Edit,
  TestTube,
  Download,
  Upload,
  RefreshCw,
  Clock,
  User,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Eye,
  EyeOff,
  Wrench,
  Activity,
  FileText,
  Play,
  Square,
  RotateCcw
} from "lucide-react"

interface DatabaseTabProps {
  tenantId: string
  tenantName: string
  deploymentModel: string
  tenant?: {
    subdomain?: string | null
    subdomainStatus?: string | null
  }
}

interface DatabaseConfig {
  host: string
  port: number
  database: string
  username: string
  password: string
  ssl?: boolean
}

interface DatabaseHealthMetrics {
  status: 'healthy' | 'degraded' | 'unhealthy'
  connectionStatus: boolean
  databaseSizeMB: number
  activeConnections: number
  maxConnections: number
  avgQueryTimeMs: number
  slowQueries: number
  lastBackup?: Date
  warnings: string[]
}

interface ConfigHistoryEntry {
  id: string
  action: string
  timestamp: string
  changedBy: {
    id: string
    name: string
    email: string
  }
  changes?: any
  metadata?: any
}

interface RecoveryState {
  isPartiallyProvisioned: boolean
  postgresqlResourcesExist: boolean
  configurationSaved: boolean
  tenantDatabaseName: string
  tenantUsername: string
  canRecover: boolean
  canCleanup: boolean
  recommendation: 'recover' | 'cleanup' | 'none'
}

interface RecoveryOperation {
  id: string
  type: 'diagnose' | 'recover' | 'cleanup'
  status: 'pending' | 'running' | 'completed' | 'failed'
  startedAt: Date
  completedAt?: Date
  progress: number
  logs: string[]
  result?: any
  error?: string
}

interface DiagnosticResult {
  success: boolean
  state?: RecoveryState
  error?: string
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

export function DatabaseTab({ tenantId, tenantName, deploymentModel, tenant }: DatabaseTabProps) {
  const { toast } = useToast()
  const [schedule, setSchedule] = useState<BackupSchedule | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isTriggeringBackup, setIsTriggeringBackup] = useState(false)

  // Database configuration state
  const [databaseConfig, setDatabaseConfig] = useState<DatabaseConfig | null>(null)
  const [isEditingConfig, setIsEditingConfig] = useState(false)
  const [editConfig, setEditConfig] = useState<DatabaseConfig>({
    host: '',
    port: 5432,
    database: '',
    username: '',
    password: '',
    ssl: true,
  })
  const [isTestingConnection, setIsTestingConnection] = useState(false)
  const [isSavingConfig, setIsSavingConfig] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  // Health metrics state
  const [healthMetrics, setHealthMetrics] = useState<DatabaseHealthMetrics | null>(null)
  const [isLoadingHealth, setIsLoadingHealth] = useState(false)

  // Configuration history state
  const [configHistory, setConfigHistory] = useState<ConfigHistoryEntry[]>([])
  const [isLoadingHistory, setIsLoadingHistory] = useState(false)

  // Import/Export state
  const [isExporting, setIsExporting] = useState(false)
  const [isImporting, setIsImporting] = useState(false)

  // Recovery operations state
  const [recoveryState, setRecoveryState] = useState<RecoveryState | null>(null)
  const [currentOperation, setCurrentOperation] = useState<RecoveryOperation | null>(null)
  const [operationLogs, setOperationLogs] = useState<string[]>([])
  const [isDiagnosing, setIsDiagnosing] = useState(false)
  const [isRecovering, setIsRecovering] = useState(false)
  const [isCleaning, setIsCleaning] = useState(false)
  const [showRecoverySection, setShowRecoverySection] = useState(false)

  useEffect(() => {
    if (deploymentModel === "isolated") {
      fetchBackupSchedule()
      fetchDatabaseConfig()
      fetchConfigHistory()
      checkRecoveryState()
    } else {
      setIsLoading(false)
    }
  }, [tenantId, deploymentModel])

  const fetchBackupSchedule = async () => {
    try {
      const response = await fetch(`/api/tenants/${tenantId}/backup-schedule`)
      if (response.ok) {
        const data = await response.json()
        setSchedule(data.schedule || getDefaultSchedule())
      } else {
        setSchedule(getDefaultSchedule())
      }
    } catch (error) {
      console.error("Failed to fetch backup schedule:", error)
      setSchedule(getDefaultSchedule())
    } finally {
      setIsLoading(false)
    }
  }

  const getDefaultSchedule = (): BackupSchedule => ({
    frequency: "daily",
    time: "02:00",
    incrementalEnabled: false,
    location: "",
    retentionDays: 30,
    isActive: true,
  })

  const fetchDatabaseConfig = async () => {
    try {
      const response = await fetch(`/api/tenants/${tenantId}/database`)
      if (response.ok) {
        const data = await response.json()
        setDatabaseConfig(data.configuration)
        if (data.configuration) {
          setEditConfig({
            ...data.configuration,
            password: '', // Don't populate password field for security
          })
          // Check recovery state when config is available
          setTimeout(() => checkRecoveryState(), 100)
        }
      }
    } catch (error) {
      console.error("Failed to fetch database configuration:", error)
    }
  }

  const fetchHealthMetrics = async () => {
    if (deploymentModel !== "isolated" || !databaseConfig) return

    try {
      setIsLoadingHealth(true)
      const response = await fetch(`/api/tenants/${tenantId}/database/health`)
      if (response.ok) {
        const data = await response.json()
        setHealthMetrics(data.healthMetrics)
      }
    } catch (error) {
      console.error("Failed to fetch health metrics:", error)
    } finally {
      setIsLoadingHealth(false)
    }
  }

  const fetchConfigHistory = async () => {
    try {
      setIsLoadingHistory(true)
      const response = await fetch(`/api/tenants/${tenantId}/database/history?pageSize=5`)
      if (response.ok) {
        const data = await response.json()
        setConfigHistory(data.history || [])
      }
    } catch (error) {
      console.error("Failed to fetch configuration history:", error)
    } finally {
      setIsLoadingHistory(false)
    }
  }

  const handleTestConnection = async () => {
    if (!editConfig.host || !editConfig.port || !editConfig.database || !editConfig.username || !editConfig.password) {
      toast({
        title: "Validation Error",
        description: "All database fields are required for connection testing",
        variant: "destructive",
      })
      return
    }

    try {
      setIsTestingConnection(true)
      const response = await fetch('/api/database/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editConfig),
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Connection Successful",
          description: `Connected to ${result.databaseVersion || 'database'} (${result.latency}ms)`,
        })
      } else {
        toast({
          title: "Connection Failed",
          description: result.error || result.message,
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Connection test failed:", error)
      toast({
        title: "Connection Test Error",
        description: "Failed to test database connection",
        variant: "destructive",
      })
    } finally {
      setIsTestingConnection(false)
    }
  }

  const handleSaveConfig = async () => {
    if (!editConfig.host || !editConfig.port || !editConfig.database || !editConfig.username || !editConfig.password) {
      toast({
        title: "Validation Error",
        description: "All database fields are required",
        variant: "destructive",
      })
      return
    }

    try {
      setIsSavingConfig(true)
      const response = await fetch(`/api/tenants/${tenantId}/database`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editConfig),
      })

      if (response.ok) {
        await response.json() // Parse response but don't store if not used
        toast({
          title: "Success",
          description: "Database configuration saved successfully",
        })
        setIsEditingConfig(false)
        await fetchDatabaseConfig()
        await fetchConfigHistory()
        await fetchHealthMetrics()
        await checkRecoveryState()
      } else {
        const error = await response.json()
        toast({
          title: "Error",
          description: error.error?.message || "Failed to save database configuration",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Failed to save database configuration:", error)
      toast({
        title: "Error",
        description: "Failed to save database configuration",
        variant: "destructive",
      })
    } finally {
      setIsSavingConfig(false)
    }
  }

  const handleExportConfig = async () => {
    try {
      setIsExporting(true)
      const response = await fetch(`/api/tenants/${tenantId}/database/export`, {
        method: 'POST',
      })

      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `database-config-${tenantName}-${new Date().toISOString().split('T')[0]}.json`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)

        toast({
          title: "Success",
          description: "Database configuration exported successfully",
        })
      } else {
        const error = await response.json()
        toast({
          title: "Export Failed",
          description: error.error?.message || "Failed to export configuration",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Failed to export configuration:", error)
      toast({
        title: "Export Error",
        description: "Failed to export database configuration",
        variant: "destructive",
      })
    } finally {
      setIsExporting(false)
    }
  }

  const handleImportConfig = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      setIsImporting(true)
      const fileContent = await file.text()
      const importData = JSON.parse(fileContent)

      const response = await fetch(`/api/tenants/${tenantId}/database/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(importData),
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Database configuration imported successfully",
        })
        await fetchDatabaseConfig()
        await fetchConfigHistory()
        await fetchHealthMetrics()
      } else {
        const error = await response.json()
        toast({
          title: "Import Failed",
          description: error.error?.message || "Failed to import configuration",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Failed to import configuration:", error)
      toast({
        title: "Import Error",
        description: "Failed to import database configuration. Please check the file format.",
        variant: "destructive",
      })
    } finally {
      setIsImporting(false)
      // Reset file input
      event.target.value = ''
    }
  }

  const startEditingConfig = () => {
    if (databaseConfig) {
      setEditConfig({
        ...databaseConfig,
        password: '', // Don't populate password for security
      })
    }
    setIsEditingConfig(true)
  }

  const cancelEditingConfig = () => {
    setIsEditingConfig(false)
    setShowPassword(false)
    if (databaseConfig) {
      setEditConfig({
        ...databaseConfig,
        password: '',
      })
    }
  }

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
      const response = await fetch(`/api/tenants/${tenantId}/backup-schedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(schedule),
      })

      if (response.ok) {
        const data = await response.json()
        setSchedule(data.schedule)
        toast({
          title: "Success",
          description: "Backup schedule saved successfully",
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
      const response = await fetch(`/api/tenants/${tenantId}/backup/trigger`, {
        method: "POST",
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Backup triggered successfully",
        })
        fetchBackupSchedule() // Refresh to get updated lastBackupAt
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

  // Recovery operations functions
  const checkRecoveryState = async () => {
    if (!databaseConfig) return

    try {
      const response = await fetch(`/api/tenants/${tenantId}/database/recover`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'diagnose',
          connectionConfig: {
            host: databaseConfig.host,
            port: databaseConfig.port,
            username: databaseConfig.username,
            password: databaseConfig.password,
            ssl: databaseConfig.ssl
          }
        })
      })

      if (response.ok) {
        const result: DiagnosticResult = await response.json()
        if (result.success && result.state) {
          setRecoveryState(result.state)
          setShowRecoverySection(result.state.isPartiallyProvisioned || result.state.recommendation !== 'none')
        }
      }
    } catch (error) {
      console.error('Failed to check recovery state:', error)
    }
  }

  const runDiagnostic = async () => {
    if (!databaseConfig) {
      toast({
        title: "Configuration Required",
        description: "Database configuration is required to run diagnostics",
        variant: "destructive",
      })
      return
    }

    try {
      setIsDiagnosing(true)
      addOperationLog("🔍 Starting diagnostic analysis...")

      const operation: RecoveryOperation = {
        id: Date.now().toString(),
        type: 'diagnose',
        status: 'running',
        startedAt: new Date(),
        progress: 0,
        logs: []
      }
      setCurrentOperation(operation)

      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setCurrentOperation(prev => prev ? { ...prev, progress: Math.min(prev.progress + 10, 90) } : null)
      }, 200)

      const response = await fetch(`/api/tenants/${tenantId}/database/recover`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'diagnose',
          connectionConfig: {
            host: databaseConfig.host,
            port: databaseConfig.port,
            username: databaseConfig.username,
            password: databaseConfig.password,
            ssl: databaseConfig.ssl
          }
        })
      })

      clearInterval(progressInterval)

      if (response.ok) {
        const result: DiagnosticResult = await response.json()

        if (result.success && result.state) {
          setRecoveryState(result.state)
          addOperationLog("✅ Diagnostic completed successfully")
          addOperationLog(`📊 State: ${result.state.isPartiallyProvisioned ? 'Partially Provisioned' : 'Clean'}`)
          addOperationLog(`🗄️ PostgreSQL Resources: ${result.state.postgresqlResourcesExist ? 'Exist' : 'Not Found'}`)
          addOperationLog(`⚙️ Configuration: ${result.state.configurationSaved ? 'Saved' : 'Missing'}`)
          addOperationLog(`💡 Recommendation: ${result.state.recommendation}`)

          setCurrentOperation(prev => prev ? {
            ...prev,
            status: 'completed',
            progress: 100,
            completedAt: new Date(),
            result: result.state
          } : null)

          toast({
            title: "Diagnostic Complete",
            description: `State: ${result.state.isPartiallyProvisioned ? 'Partially Provisioned' : 'Clean'}`,
          })
        } else {
          throw new Error(result.error || 'Diagnostic failed')
        }
      } else {
        const error = await response.json()
        throw new Error(error.error?.message || 'Diagnostic request failed')
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error'
      addOperationLog(`❌ Diagnostic failed: ${errorMsg}`)

      setCurrentOperation(prev => prev ? {
        ...prev,
        status: 'failed',
        completedAt: new Date(),
        error: errorMsg
      } : null)

      toast({
        title: "Diagnostic Failed",
        description: errorMsg,
        variant: "destructive",
      })
    } finally {
      setIsDiagnosing(false)
    }
  }

  const runRecovery = async () => {
    if (!databaseConfig || !recoveryState?.canRecover) {
      toast({
        title: "Recovery Not Available",
        description: "Recovery is not possible in the current state",
        variant: "destructive",
      })
      return
    }

    try {
      setIsRecovering(true)
      addOperationLog("🔄 Starting recovery operation...")

      const operation: RecoveryOperation = {
        id: Date.now().toString(),
        type: 'recover',
        status: 'running',
        startedAt: new Date(),
        progress: 0,
        logs: []
      }
      setCurrentOperation(operation)

      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setCurrentOperation(prev => prev ? { ...prev, progress: Math.min(prev.progress + 5, 90) } : null)
      }, 500)

      const response = await fetch(`/api/tenants/${tenantId}/database/recover`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'recover',
          connectionConfig: {
            host: databaseConfig.host,
            port: databaseConfig.port,
            username: databaseConfig.username,
            password: databaseConfig.password,
            ssl: databaseConfig.ssl
          }
        })
      })

      clearInterval(progressInterval)

      if (response.ok) {
        const result = await response.json()

        if (result.success) {
          addOperationLog("✅ Recovery completed successfully")
          addOperationLog("🔄 Refreshing configuration...")

          setCurrentOperation(prev => prev ? {
            ...prev,
            status: 'completed',
            progress: 100,
            completedAt: new Date(),
            result: result
          } : null)

          // Refresh all data
          await fetchDatabaseConfig()
          await fetchConfigHistory()
          await checkRecoveryState()

          toast({
            title: "Recovery Successful",
            description: "Database configuration has been recovered",
          })
        } else {
          throw new Error(result.message || 'Recovery failed')
        }
      } else {
        const error = await response.json()
        throw new Error(error.error?.message || 'Recovery request failed')
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error'
      addOperationLog(`❌ Recovery failed: ${errorMsg}`)

      setCurrentOperation(prev => prev ? {
        ...prev,
        status: 'failed',
        completedAt: new Date(),
        error: errorMsg
      } : null)

      toast({
        title: "Recovery Failed",
        description: errorMsg,
        variant: "destructive",
      })
    } finally {
      setIsRecovering(false)
    }
  }

  const runCleanup = async () => {
    if (!databaseConfig || !recoveryState?.canCleanup) {
      toast({
        title: "Cleanup Not Available",
        description: "Cleanup is not possible in the current state",
        variant: "destructive",
      })
      return
    }

    try {
      setIsCleaning(true)
      addOperationLog("🧹 Starting cleanup operation...")

      const operation: RecoveryOperation = {
        id: Date.now().toString(),
        type: 'cleanup',
        status: 'running',
        startedAt: new Date(),
        progress: 0,
        logs: []
      }
      setCurrentOperation(operation)

      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setCurrentOperation(prev => prev ? { ...prev, progress: Math.min(prev.progress + 8, 90) } : null)
      }, 400)

      const response = await fetch(`/api/tenants/${tenantId}/database/recover`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'cleanup',
          connectionConfig: {
            host: databaseConfig.host,
            port: databaseConfig.port,
            username: databaseConfig.username,
            password: databaseConfig.password,
            ssl: databaseConfig.ssl
          }
        })
      })

      clearInterval(progressInterval)

      if (response.ok) {
        const result = await response.json()

        if (result.success) {
          addOperationLog("✅ Cleanup completed successfully")
          addOperationLog("🔄 Refreshing state...")

          setCurrentOperation(prev => prev ? {
            ...prev,
            status: 'completed',
            progress: 100,
            completedAt: new Date(),
            result: result
          } : null)

          // Refresh all data
          await checkRecoveryState()

          toast({
            title: "Cleanup Successful",
            description: "PostgreSQL resources have been cleaned up",
          })
        } else {
          throw new Error(result.message || 'Cleanup failed')
        }
      } else {
        const error = await response.json()
        throw new Error(error.error?.message || 'Cleanup request failed')
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error'
      addOperationLog(`❌ Cleanup failed: ${errorMsg}`)

      setCurrentOperation(prev => prev ? {
        ...prev,
        status: 'failed',
        completedAt: new Date(),
        error: errorMsg
      } : null)

      toast({
        title: "Cleanup Failed",
        description: errorMsg,
        variant: "destructive",
      })
    } finally {
      setIsCleaning(false)
    }
  }

  const runForceRepair = async () => {
    try {
      setIsRecovering(true)
      addOperationLog("🛠️ Starting FORCE REPAIR operation...")

      const operation: RecoveryOperation = {
        id: Date.now().toString(),
        type: 'recover',
        status: 'running',
        startedAt: new Date(),
        progress: 0,
        logs: []
      }
      setCurrentOperation(operation)

      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setCurrentOperation(prev => prev ? { ...prev, progress: Math.min(prev.progress + 5, 90) } : null)
      }, 500)

      // Call the Cleanup API with 'recover' type - this triggers the full DatabaseIsolationService repair
      const response = await fetch(`/api/tenants/${tenantId}/cleanup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'recover',
          requiresConfirmation: false
        })
      })

      clearInterval(progressInterval)

      if (response.ok) {
        const result = await response.json()

        if (result.success) {
          addOperationLog("✅ Force Repair completed successfully")
          addOperationLog("🔄 Refreshing configuration...")

          setCurrentOperation(prev => prev ? {
            ...prev,
            status: 'completed',
            progress: 100,
            completedAt: new Date(),
            result: result
          } : null)

          // Refresh all data
          await fetchDatabaseConfig()
          await fetchConfigHistory()
          await checkRecoveryState()

          toast({
            title: "Repair Successful",
            description: "Database provisioning has been force-repaired.",
          })
        } else {
          throw new Error(result.message || 'Repair failed')
        }
      } else {
        const error = await response.json()
        throw new Error(error.error?.message || 'Repair request failed')
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error'
      addOperationLog(`❌ Repair failed: ${errorMsg}`)

      setCurrentOperation(prev => prev ? {
        ...prev,
        status: 'failed',
        completedAt: new Date(),
        error: errorMsg
      } : null)

      toast({
        title: "Repair Failed",
        description: errorMsg,
        variant: "destructive",
      })
    } finally {
      setIsRecovering(false)
    }
  }

  const addOperationLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString()
    const logEntry = `[${timestamp}] ${message}`
    setOperationLogs(prev => [...prev, logEntry])
  }

  const clearOperationLogs = () => {
    setOperationLogs([])
    setCurrentOperation(null)
  }

  if (deploymentModel === "shared") {
    return (
      <div className="space-y-4">
        <DatabaseStatusCard
          tenantId={tenantId}
          tenantName={tenantName}
          deploymentModel={deploymentModel}
        />
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F]">Shared Database</CardTitle>
            <CardDescription>
              This tenant uses a shared database with tenant ID-based isolation.
              Backups are managed at the system level.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Database backups are automatically managed for all tenants in the shared database.
              Individual tenant backup configuration is not available for shared databases.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <DatabaseStatusCard
        tenantId={tenantId}
        tenantName={tenantName}
        deploymentModel={deploymentModel}
      />

      {/* Subdomain Information */}
      {tenant?.subdomain && (
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F] flex items-center gap-2">
              <Globe className="h-5 w-5" />
              Portal URL
            </CardTitle>
            <CardDescription>
              Tenant portal access information and subdomain configuration
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Subdomain</Label>
                <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-md">
                  <span className="font-mono text-sm">{tenant.subdomain}</span>
                  <span className="text-sm text-gray-500">.healthai.com</span>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${tenant.subdomainStatus === 'active' ? 'bg-green-500' :
                    tenant.subdomainStatus === 'reserved' ? 'bg-yellow-500' :
                      'bg-red-500'
                    }`} />
                  <span className="text-sm capitalize">{tenant.subdomainStatus || 'inactive'}</span>
                </div>
              </div>
            </div>

            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-800">
                    Portal URL: https://{tenant.subdomain}.healthai.com
                  </p>
                  <p className="text-xs text-blue-600 mt-1">
                    This URL will be used for tenant portal access when subdomain routing is implemented.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-blue-700 border-blue-300 hover:bg-blue-100"
                  onClick={() => window.open(`https://${tenant.subdomain}.healthai.com`, '_blank')}
                >
                  <ExternalLink className="h-4 w-4 mr-1" />
                  Preview
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <Card>
          <CardContent className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      ) : (
        <>

          {/* Manual Advanced Actions (Force Repair) */}
          {!showRecoverySection && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-[#1E3A5F]">
                  <Wrench className="h-5 w-5" />
                  Advanced Actions
                </CardTitle>
                <CardDescription>
                  Manual administration tasks for troubleshooting
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between p-4 border rounded-lg bg-gray-50">
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-1">Force Repair Provisioning</h4>
                    <p className="text-sm text-gray-500">
                      Re-runs the database provisioning logic (migrations, users, connection checks). Use this if the database tables are missing or connection string is invalid.
                    </p>
                  </div>
                  <Button
                    onClick={runForceRepair}
                    disabled={isRecovering}
                    variant="outline"
                    className="ml-4 border-orange-200 hover:bg-orange-50 text-orange-700"
                  >
                    {isRecovering ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Wrench className="h-4 w-4 mr-2" />
                    )}
                    Force Repair
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Database Configuration Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-[#1E3A5F] flex items-center gap-2">
                <Database className="h-5 w-5" />
                Database Configuration
              </CardTitle>
              <CardDescription>
                Manage database connection details for this isolated deployment
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {!databaseConfig && !isEditingConfig ? (
                <DatabaseProvisioningWizard
                  tenantId={tenantId}
                  tenantName={tenantName}
                  onSuccess={() => {
                    fetchDatabaseConfig()
                    fetchConfigHistory()
                    fetchHealthMetrics()
                  }}
                />
              ) : isEditingConfig ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="host">Host</Label>
                      <Input
                        id="host"
                        placeholder="localhost or IP address"
                        value={editConfig.host}
                        onChange={(e) => setEditConfig({ ...editConfig, host: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="port">Port</Label>
                      <Input
                        id="port"
                        type="number"
                        placeholder="5432"
                        value={editConfig.port}
                        onChange={(e) => setEditConfig({ ...editConfig, port: parseInt(e.target.value) || 5432 })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="database">Database Name</Label>
                      <Input
                        id="database"
                        placeholder="database_name"
                        value={editConfig.database}
                        onChange={(e) => setEditConfig({ ...editConfig, database: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="username">Username</Label>
                      <Input
                        id="username"
                        placeholder="username"
                        value={editConfig.username}
                        onChange={(e) => setEditConfig({ ...editConfig, username: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="password">Password</Label>
                      <div className="relative">
                        <Input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter password"
                          value={editConfig.password}
                          onChange={(e) => setEditConfig({ ...editConfig, password: e.target.value })}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 md:col-span-2">
                      <Switch
                        id="ssl"
                        checked={editConfig.ssl}
                        onCheckedChange={(checked) => setEditConfig({ ...editConfig, ssl: checked })}
                      />
                      <Label htmlFor="ssl">Enable SSL</Label>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-4">
                    <Button
                      onClick={handleTestConnection}
                      disabled={isTestingConnection}
                      variant="outline"
                      className="flex-1"
                    >
                      {isTestingConnection ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Testing...
                        </>
                      ) : (
                        <>
                          <TestTube className="h-4 w-4 mr-2" />
                          Test Connection
                        </>
                      )}
                    </Button>
                    <Button
                      onClick={handleSaveConfig}
                      disabled={isSavingConfig}
                      className="flex-1 bg-[#FF6B35] hover:bg-[#FF6B35]/90"
                    >
                      {isSavingConfig ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
                          Save Configuration
                        </>
                      )}
                    </Button>
                    <Button
                      onClick={cancelEditingConfig}
                      variant="outline"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Host</Label>
                      <p className="font-mono text-sm">{databaseConfig?.host}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Port</Label>
                      <p className="font-mono text-sm">{databaseConfig?.port}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Database</Label>
                      <p className="font-mono text-sm">{databaseConfig?.database}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Username</Label>
                      <p className="font-mono text-sm">{databaseConfig?.username}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">SSL</Label>
                      <p className="text-sm">{databaseConfig?.ssl ? 'Enabled' : 'Disabled'}</p>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-4">
                    <Button
                      onClick={startEditingConfig}
                      variant="outline"
                      className="flex-1"
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Configuration
                    </Button>
                    <Button
                      onClick={handleExportConfig}
                      disabled={isExporting}
                      variant="outline"
                      className="flex-1"
                    >
                      {isExporting ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Exporting...
                        </>
                      ) : (
                        <>
                          <Download className="h-4 w-4 mr-2" />
                          Export Configuration
                        </>
                      )}
                    </Button>
                    <div className="flex-1">
                      <input
                        type="file"
                        accept=".json"
                        onChange={handleImportConfig}
                        className="hidden"
                        id="import-config"
                        disabled={isImporting}
                      />
                      <Button
                        onClick={() => document.getElementById('import-config')?.click()}
                        disabled={isImporting}
                        variant="outline"
                        className="w-full"
                      >
                        {isImporting ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Importing...
                          </>
                        ) : (
                          <>
                            <Upload className="h-4 w-4 mr-2" />
                            Import Configuration
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recovery Operations Section */}
          {showRecoverySection && (
            <Card>
              <CardHeader>
                <CardTitle className="text-[#1E3A5F] flex items-center gap-2">
                  <Wrench className="h-5 w-5" />
                  Database Recovery Operations
                </CardTitle>
                <CardDescription>
                  Diagnose and recover from partial provisioning states or cleanup orphaned resources
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Recovery State Display */}
                {recoveryState && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="p-3 border rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <Database className="h-4 w-4" />
                          <span className="font-medium">PostgreSQL Resources</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {recoveryState.postgresqlResourcesExist ? (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500" />
                          )}
                          <span className="text-sm">
                            {recoveryState.postgresqlResourcesExist ? 'Resources Exist' : 'No Resources Found'}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 border rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <FileText className="h-4 w-4" />
                          <span className="font-medium">Configuration</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {recoveryState.configurationSaved ? (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500" />
                          )}
                          <span className="text-sm">
                            {recoveryState.configurationSaved ? 'Configuration Saved' : 'Configuration Missing'}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 border rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <Activity className="h-4 w-4" />
                          <span className="font-medium">State</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {recoveryState.isPartiallyProvisioned ? (
                            <AlertTriangle className="h-4 w-4 text-yellow-500" />
                          ) : (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          )}
                          <span className="text-sm">
                            {recoveryState.isPartiallyProvisioned ? 'Partially Provisioned' : 'Clean State'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Recommendation */}
                    {recoveryState.recommendation !== 'none' && (
                      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <AlertTriangle className="h-4 w-4 text-blue-600" />
                          <span className="font-medium text-blue-800">Recommended Action</span>
                        </div>
                        <p className="text-sm text-blue-700 mb-3">
                          {recoveryState.recommendation === 'recover' &&
                            'Recovery is recommended to restore the database configuration from existing PostgreSQL resources.'}
                          {recoveryState.recommendation === 'cleanup' &&
                            'Cleanup is recommended to remove orphaned PostgreSQL resources and start fresh.'}
                        </p>
                        <div className="flex gap-2">
                          {recoveryState.canRecover && (
                            <Button
                              onClick={runRecovery}
                              disabled={isRecovering || isDiagnosing || isCleaning}
                              size="sm"
                              className="bg-green-600 hover:bg-green-700"
                            >
                              {isRecovering ? (
                                <>
                                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                  Recovering...
                                </>
                              ) : (
                                <>
                                  <RotateCcw className="h-4 w-4 mr-2" />
                                  Recover Configuration
                                </>
                              )}
                            </Button>
                          )}
                          {recoveryState.canCleanup && (
                            <Button
                              onClick={runCleanup}
                              disabled={isRecovering || isDiagnosing || isCleaning}
                              size="sm"
                              variant="outline"
                              className="border-red-300 text-red-700 hover:bg-red-50"
                            >
                              {isCleaning ? (
                                <>
                                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                  Cleaning...
                                </>
                              ) : (
                                <>
                                  <XCircle className="h-4 w-4 mr-2" />
                                  Cleanup Resources
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Operation Controls */}
                <div className="flex gap-2">
                  <Button
                    onClick={runDiagnostic}
                    disabled={isDiagnosing || isRecovering || isCleaning}
                    variant="outline"
                  >
                    {isDiagnosing ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Diagnosing...
                      </>
                    ) : (
                      <>
                        <TestTube className="h-4 w-4 mr-2" />
                        Run Diagnostic
                      </>
                    )}
                  </Button>

                  <Button
                    onClick={clearOperationLogs}
                    disabled={isDiagnosing || isRecovering || isCleaning}
                    variant="outline"
                    size="sm"
                  >
                    <Square className="h-4 w-4 mr-2" />
                    Clear Logs
                  </Button>
                </div>

                {/* Real-time Progress Tracking */}
                {currentOperation && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">
                        {currentOperation.type === 'diagnose' && 'Running Diagnostic'}
                        {currentOperation.type === 'recover' && 'Recovering Configuration'}
                        {currentOperation.type === 'cleanup' && 'Cleaning Up Resources'}
                      </span>
                      <Badge
                        variant={
                          currentOperation.status === 'completed' ? 'default' :
                            currentOperation.status === 'failed' ? 'destructive' : 'secondary'
                        }
                      >
                        {currentOperation.status.toUpperCase()}
                      </Badge>
                    </div>

                    {currentOperation.status === 'running' && (
                      <div className="space-y-2">
                        <Progress value={currentOperation.progress} className="w-full" />
                        <p className="text-sm text-muted-foreground">
                          {currentOperation.progress}% complete
                        </p>
                      </div>
                    )}

                    {currentOperation.completedAt && (
                      <p className="text-sm text-muted-foreground">
                        Completed at {currentOperation.completedAt.toLocaleTimeString()}
                        {currentOperation.error && (
                          <span className="text-red-600 ml-2">- {currentOperation.error}</span>
                        )}
                      </p>
                    )}
                  </div>
                )}

                {/* Operation Logs Display */}
                {operationLogs.length > 0 && (
                  <div className="space-y-2">
                    <Label className="font-medium">Operation Logs</Label>
                    <div className="bg-gray-50 border rounded-lg p-3 max-h-48 overflow-y-auto">
                      <Textarea
                        value={operationLogs.join('\n')}
                        readOnly
                        className="min-h-[120px] font-mono text-xs bg-transparent border-none resize-none"
                        placeholder="Operation logs will appear here..."
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Database Health Metrics */}
          {databaseConfig && (
            <Card>
              <CardHeader>
                <CardTitle className="text-[#1E3A5F] flex items-center gap-2">
                  <RefreshCw className="h-5 w-5" />
                  Database Health
                </CardTitle>
                <CardDescription>
                  Real-time health metrics and performance indicators
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="font-medium">Health Status</h4>
                  <Button
                    onClick={fetchHealthMetrics}
                    disabled={isLoadingHealth}
                    variant="outline"
                    size="sm"
                  >
                    {isLoadingHealth ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4" />
                    )}
                  </Button>
                </div>

                {healthMetrics ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      {healthMetrics.status === 'healthy' && (
                        <CheckCircle className="h-5 w-5 text-green-500" />
                      )}
                      {healthMetrics.status === 'degraded' && (
                        <AlertTriangle className="h-5 w-5 text-yellow-500" />
                      )}
                      {healthMetrics.status === 'unhealthy' && (
                        <XCircle className="h-5 w-5 text-red-500" />
                      )}
                      <Badge
                        variant={
                          healthMetrics.status === 'healthy' ? 'default' :
                            healthMetrics.status === 'degraded' ? 'secondary' : 'destructive'
                        }
                      >
                        {healthMetrics.status.toUpperCase()}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Database Size</Label>
                        <p className="text-lg font-semibold">{healthMetrics.databaseSizeMB} MB</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Active Connections</Label>
                        <p className="text-lg font-semibold">
                          {healthMetrics.activeConnections}/{healthMetrics.maxConnections}
                        </p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Avg Query Time</Label>
                        <p className="text-lg font-semibold">{healthMetrics.avgQueryTimeMs} ms</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Slow Queries</Label>
                        <p className="text-lg font-semibold">{healthMetrics.slowQueries}</p>
                      </div>
                    </div>

                    {healthMetrics.warnings.length > 0 && (
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-muted-foreground">Warnings</Label>
                        {healthMetrics.warnings.map((warning, index) => (
                          <div key={index} className="flex items-center gap-2 p-2 bg-yellow-50 rounded-md">
                            <AlertTriangle className="h-4 w-4 text-yellow-500" />
                            <span className="text-sm">{warning}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-muted-foreground">Click refresh to load health metrics</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Configuration History */}
          <Card>
            <CardHeader>
              <CardTitle className="text-[#1E3A5F] flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Configuration History
              </CardTitle>
              <CardDescription>
                Recent changes to database configuration
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingHistory ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : configHistory.length > 0 ? (
                <div className="space-y-4">
                  {configHistory.map((entry) => (
                    <div key={entry.id} className="flex items-start gap-3 p-3 border rounded-lg">
                      <div className="flex-shrink-0 mt-1">
                        {entry.action === 'updated' && <Edit className="h-4 w-4 text-blue-500" />}
                        {entry.action === 'exported' && <Download className="h-4 w-4 text-green-500" />}
                        {entry.action === 'imported' && <Upload className="h-4 w-4 text-purple-500" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium capitalize">{entry.action}</span>
                          <Badge variant="outline" className="text-xs">
                            {new Date(entry.timestamp).toLocaleDateString()}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <User className="h-3 w-3" />
                          <span>{entry.changedBy.name}</span>
                          <span>•</span>
                          <span>{new Date(entry.timestamp).toLocaleTimeString()}</span>
                        </div>
                        {entry.changes && Object.keys(entry.changes).length > 0 && (
                          <div className="mt-2 text-xs text-muted-foreground">
                            Changed: {Object.keys(entry.changes).join(', ')}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4">
                  <Clock className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                  <p className="text-muted-foreground">No configuration history available</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-[#1E3A5F]">Backup Management</CardTitle>
              <CardDescription>
                Configure automated backup schedules for this dedicated database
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
                  Specify S3 bucket path or local storage path for backups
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
                      Enable incremental backups between full backups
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
                      value={schedule?.incrementalFrequency || "hourly"}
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
                Trigger an immediate full database backup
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
        </>
      )}
    </div>
  )
}
