"use client"

import { useState } from "react"
import { Button } from "@/components/ui"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui"
import { Alert, AlertDescription } from "@/components/ui"
import { Progress } from "@/components/ui"
import {
  Database,
  ArrowRight,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  HardDrive,
} from "lucide-react"
import { useToast } from "@/components/ui"

interface DatabaseMigrationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tenantId: string
  tenantName: string
  currentStrategy: string
  onSuccess: () => void
}

type MigrationStep = "confirm" | "migrating" | "success" | "error"

export function DatabaseMigrationDialog({
  open,
  onOpenChange,
  tenantId,
  tenantName,
  currentStrategy,
  onSuccess,
}: DatabaseMigrationDialogProps) {
  const { toast } = useToast()
  const [step, setStep] = useState<MigrationStep>("confirm")
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string>("")
  const [migrationResult, setMigrationResult] = useState<{
    recordsCopied: number
    duration: number
  } | null>(null)

  const handleClose = () => {
    if (step !== "migrating") {
      onOpenChange(false)
      // Reset state after dialog closes
      setTimeout(() => {
        setStep("confirm")
        setProgress(0)
        setError("")
        setMigrationResult(null)
      }, 300)
    }
  }

  const startMigration = async () => {
    setStep("migrating")
    setProgress(10)
    setError("")

    try {
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 1000)

      const response = await fetch(`/api/tenants/${tenantId}/migrate-database`, {
        method: "POST",
      })

      clearInterval(progressInterval)

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error?.message || "Migration failed")
      }

      const data = await response.json()
      setProgress(100)
      setMigrationResult({
        recordsCopied: data.recordsCopied,
        duration: data.duration,
      })
      setStep("success")

      toast({
        title: "Migration Successful",
        description: `Successfully migrated ${data.recordsCopied} records to dedicated database`,
      })

      // Call onSuccess after a short delay
      setTimeout(() => {
        onSuccess()
      }, 1500)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Migration failed"
      setError(errorMessage)
      setStep("error")
      setProgress(0)

      toast({
        title: "Migration Failed",
        description: errorMessage,
        variant: "destructive",
      })
    }
  }

  const getEstimatedTime = () => {
    // This is a simplified estimation
    // In a real system, you might query the database for record counts
    return "5-15 minutes"
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#1E3A5F]">
            <Database className="h-5 w-5" />
            Migrate to Dedicated Database
          </DialogTitle>
          <DialogDescription>
            Migrate {tenantName} from shared to dedicated database
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Confirmation Step */}
          {step === "confirm" && (
            <>
              {/* Current Strategy */}
              <Alert>
                <HardDrive className="h-4 w-4" />
                <AlertDescription>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Current Strategy</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {currentStrategy === "shared"
                          ? "Shared database with tenant ID filtering"
                          : "Dedicated database instance"}
                      </p>
                    </div>
                    <ArrowRight className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">New Strategy</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Dedicated database instance
                      </p>
                    </div>
                  </div>
                </AlertDescription>
              </Alert>

              {/* Migration Process Explanation */}
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-[#1E3A5F]">Migration Process</h4>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <div className="flex items-start gap-2">
                    <div className="h-6 w-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-medium flex-shrink-0">
                      1
                    </div>
                    <p>
                      <span className="font-medium text-[#1E3A5F]">Provision Database:</span> A new
                      dedicated database instance will be created for this tenant
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="h-6 w-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-medium flex-shrink-0">
                      2
                    </div>
                    <p>
                      <span className="font-medium text-[#1E3A5F]">Copy Data:</span> All tenant data
                      will be copied from the shared database to the new dedicated database
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="h-6 w-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-medium flex-shrink-0">
                      3
                    </div>
                    <p>
                      <span className="font-medium text-[#1E3A5F]">Verify & Switch:</span> Data
                      integrity will be verified, then the tenant will be switched to the new database
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="h-6 w-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-medium flex-shrink-0">
                      4
                    </div>
                    <p>
                      <span className="font-medium text-[#1E3A5F]">Rollback on Failure:</span> If any
                      step fails, the tenant will remain on the shared database
                    </p>
                  </div>
                </div>
              </div>

              {/* Estimated Time */}
              <Alert>
                <Clock className="h-4 w-4" />
                <AlertDescription>
                  <p className="font-medium">Estimated Time</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    This migration typically takes {getEstimatedTime()} depending on the amount of data
                  </p>
                </AlertDescription>
              </Alert>

              {/* Warning */}
              <Alert variant="destructive" className="bg-yellow-50 border-yellow-200">
                <AlertTriangle className="h-4 w-4 text-yellow-600" />
                <AlertDescription className="text-yellow-800">
                  <p className="font-medium">Important Notes</p>
                  <ul className="text-sm mt-2 space-y-1 list-disc list-inside">
                    <li>This operation cannot be easily reversed</li>
                    <li>The tenant will experience brief downtime during the switch</li>
                    <li>Dedicated databases incur additional infrastructure costs</li>
                    <li>Ensure you have adequate database capacity before proceeding</li>
                  </ul>
                </AlertDescription>
              </Alert>
            </>
          )}

          {/* Migrating Step */}
          {step === "migrating" && (
            <div className="space-y-4">
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-12 w-12 animate-spin text-secondary" />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Migration Progress</span>
                  <span className="font-medium text-[#1E3A5F]">{progress}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>
              <Alert>
                <AlertDescription className="text-center">
                  <p className="font-medium text-[#1E3A5F]">Migration in Progress</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Please do not close this dialog. The migration will complete automatically.
                  </p>
                </AlertDescription>
              </Alert>
            </div>
          )}

          {/* Success Step */}
          {step === "success" && migrationResult && (
            <div className="space-y-4">
              <div className="flex items-center justify-center py-4">
                <div className="h-16 w-16 rounded-full bg-green-100 flex items-center justify-center">
                  <CheckCircle2 className="h-10 w-10 text-green-600" />
                </div>
              </div>
              <Alert className="bg-green-50 border-green-200">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">
                  <p className="font-medium">Migration Completed Successfully</p>
                  <div className="text-sm mt-2 space-y-1">
                    <p>Records copied: {migrationResult.recordsCopied.toLocaleString()}</p>
                    <p>Duration: {(migrationResult.duration / 1000).toFixed(2)} seconds</p>
                  </div>
                </AlertDescription>
              </Alert>
              <p className="text-sm text-center text-muted-foreground">
                The tenant is now using a dedicated database instance
              </p>
            </div>
          )}

          {/* Error Step */}
          {step === "error" && (
            <div className="space-y-4">
              <div className="flex items-center justify-center py-4">
                <div className="h-16 w-16 rounded-full bg-red-100 flex items-center justify-center">
                  <XCircle className="h-10 w-10 text-red-600" />
                </div>
              </div>
              <Alert variant="destructive">
                <XCircle className="h-4 w-4" />
                <AlertDescription>
                  <p className="font-medium">Migration Failed</p>
                  <p className="text-sm mt-2">{error}</p>
                </AlertDescription>
              </Alert>
              <Alert>
                <AlertDescription>
                  <p className="font-medium text-[#1E3A5F]">Rollback Successful</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    The tenant remains on the shared database. No data was lost.
                  </p>
                </AlertDescription>
              </Alert>
            </div>
          )}
        </div>

        <DialogFooter>
          {step === "confirm" && (
            <>
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                onClick={startMigration}
                className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
              >
                Start Migration
              </Button>
            </>
          )}
          {step === "migrating" && (
            <Button disabled className="bg-secondary hover:bg-secondary/90">
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Migrating...
            </Button>
          )}
          {(step === "success" || step === "error") && (
            <Button onClick={handleClose} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
              Close
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

