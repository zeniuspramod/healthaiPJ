/**
 * Dispense Dialog Component
 *
 * Dialog for reviewing and dispensing prescriptions
 * Follows the 8-section component template structure
 */

"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Button,
  Badge,
  ScrollArea,
  Separator,
} from "@healthai/ui"
import { AlertTriangle, CheckCircle, Pill, User, FileText, AlertCircle, Loader2 } from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"
import { toast } from "sonner"
import { mutate } from "swr"

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Medication details in prescription
 */
interface PrescriptionMedication {
  medicationName: string
  quantity: number
  dosage: string
  frequency: string
  duration: string
  instructions: string
}

/**
 * Patient information
 */
interface PatientInfo {
  firstName: string
  lastName: string
  mrn: string
}

/**
 * Doctor information
 */
interface DoctorInfo {
  firstName: string
  lastName: string
}

/**
 * Prescription data
 */
interface Prescription {
  id: string
  patient?: PatientInfo
  doctor?: DoctorInfo
  prescriptionDate: string
  medications: PrescriptionMedication[]
  notes?: string
}

/**
 * Component props interface
 */
interface DispenseDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  prescription: Prescription | null
  onDispenseComplete: () => void
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION
// ============================================================================

/**
 * DispenseDialog Component
 *
 * Purpose: Review prescription details and confirm dispensing
 *
 * Features:
 * - Display patient and doctor information
 * - Show medication details with dosage and instructions
 * - Validate stock availability
 * - Process dispensing transaction
 * - Update inventory and prescription status
 *
 * Usage:
 * ```tsx
 * <DispenseDialog
 *   open={isOpen}
 *   onOpenChange={setIsOpen}
 *   prescription={prescriptionData}
 *   onDispenseComplete={handleComplete}
 * />
 * ```
 */
export function DispenseDialog({ open, onOpenChange, prescription, onDispenseComplete }: DispenseDialogProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT
  // ==========================================================================

  const [isDispensing, setIsDispensing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS
  // ==========================================================================

  // No side effects needed for this component

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS
  // ==========================================================================

  /**
   * Handle dispensing prescription
   */
  const handleDispense = async () => {
    if (!prescription) return

    setIsDispensing(true)
    setError(null)

    try {
      const res = await fetch("/api/pharmacy/dispense", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: prescription.id }),
      })

      if (!res.ok) {
        const errorData = await res.text()
        throw new Error(errorData || "Failed to dispense")
      }

      toast.success("Prescription dispensed successfully")

      // Refresh data
      mutate("/api/pharmacy/dispense")
      mutate((key: string) => key.startsWith("/api/pharmacy/medications"))
      mutate("/api/pharmacy/transactions")

      // Notify parent and close dialog
      onDispenseComplete()
      onOpenChange(false)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to dispense prescription"
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setIsDispensing(false)
    }
  }

  /**
   * Handle dialog close
   */
  const handleClose = () => {
    if (!isDispensing) {
      setError(null)
      onOpenChange(false)
    }
  }

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS
  // ==========================================================================

  /**
   * Check if all medications are in stock
   * Note: In production, this should check against actual inventory
   */
  const checkStockAvailability = (): boolean => {
    // Backend validation will handle actual stock checks
    return true
  }

  // ==========================================================================
  // SECTION 7: RENDER LOGIC
  // ==========================================================================

  // Early return if no prescription
  if (!prescription) return null

  const allInStock = checkStockAvailability()

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Dispense Prescription
          </DialogTitle>
          <DialogDescription>Review prescription details and confirm dispensing.</DialogDescription>
        </DialogHeader>

        {/* Error Display */}
        {error && (
          <div className="flex items-center gap-2 p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-md">
            <AlertCircle className="h-5 w-5 text-red-500" />
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-6 py-4">
          {/* Patient & Doctor Info */}
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
              <User className="h-5 w-5 mt-0.5 text-muted-foreground" />
              <div>
                <div className="font-semibold">Patient Details</div>
                <div className="text-sm">
                  {prescription.patient?.firstName} {prescription.patient?.lastName}
                </div>
                <div className="text-xs text-muted-foreground">MRN: {prescription.patient?.mrn}</div>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
              <User className="h-5 w-5 mt-0.5 text-muted-foreground" />
              <div>
                <div className="font-semibold">Prescribing Doctor</div>
                <div className="text-sm">
                  Dr. {prescription.doctor?.firstName} {prescription.doctor?.lastName}
                </div>
                <div className="text-xs text-muted-foreground">Date: {formatDate(prescription.prescriptionDate)}</div>
              </div>
            </div>
          </div>

          {/* Prescription Details */}
          <div className="space-y-4">
            <div className="font-semibold flex items-center gap-2">
              <Pill className="h-4 w-4" />
              Medications
            </div>
            <ScrollArea className="h-[200px] pr-4">
              <div className="space-y-3">
                {prescription.medications.map((med, idx) => (
                  <div key={idx} className="border rounded p-3 text-sm space-y-1">
                    <div className="font-medium flex justify-between">
                      <span>{med.medicationName}</span>
                      <Badge variant="outline">x{med.quantity}</Badge>
                    </div>
                    <div className="text-muted-foreground">
                      {med.dosage} • {med.frequency} • {med.duration}
                    </div>
                    <div className="text-xs italic bg-yellow-50 dark:bg-yellow-950/30 p-1 rounded text-yellow-800 dark:text-yellow-200">
                      <span className="font-semibold">Sig:</span> {med.instructions}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        </div>

        {/* Notes Section */}
        {prescription.notes && (
          <div className="bg-blue-50 dark:bg-blue-950/30 p-3 rounded-lg flex gap-2 text-sm text-blue-800 dark:text-blue-200">
            <AlertCircle className="h-4 w-4 mt-0.5" />
            <div>
              <span className="font-semibold">Notes:</span> {prescription.notes}
            </div>
          </div>
        )}

        <Separator />

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={handleClose} disabled={isDispensing}>
            Cancel
          </Button>
          <Button onClick={handleDispense} disabled={isDispensing}>
            {isDispensing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isDispensing ? "Dispensing..." : "Confirm & Dispense"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ============================================================================
// SECTION 8: EXPORT
// ============================================================================

export default DispenseDialog
