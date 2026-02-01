/**
 * PrescriptionManager Component
 *
 * Refactored to follow component-template.tsx structure
 * Complies with tenant portal design system alignment requirements
 */

"use client"

import { useState } from "react"
// MANDATORY: Import UI components from shared package
import {
  Button,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Textarea,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@healthai/ui"
// MANDATORY: Import icons from lucide-react
import { Plus, Trash2, Pill, Loader2, CheckCircle, XCircle } from "lucide-react"
import { toast } from "sonner"

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Component props interface
 */
interface PrescriptionManagerProps {
  visitId: string
  patientId: string
  existingOrders: any[]
  onUpdate: () => void
}

/**
 * Medication data interface
 */
interface MedicationData {
  medicationId?: string
  medicationName: string
  dosage: string
  frequency: string
  duration: string
  quantity: string
  instructions: string
}

/**
 * Prescription order interface
 */
interface PrescriptionOrder {
  id: string
  prescriptionDate: string
  status: string
  medications: Array<{
    id: string
    medicationName: string
    dosage: string
    frequency: string
    duration: string
  }>
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION
// ============================================================================

/**
 * PrescriptionManager Component
 *
 * Purpose: Manage prescription orders during clinical consultations
 *
 * Features:
 * - Add multiple medications to prescription
 * - Specify dosage, frequency, duration, and instructions
 * - Create prescription orders
 * - View prescription history
 * - Remove medications before submission
 *
 * Usage:
 * ```tsx
 * <PrescriptionManager
 *   visitId="visit-123"
 *   patientId="patient-456"
 *   existingOrders={[]}
 *   onUpdate={() => refetchData()}
 * />
 * ```
 */
export function PrescriptionManager({ visitId, patientId, existingOrders, onUpdate }: PrescriptionManagerProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT
  // ==========================================================================

  // UI state
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Medications list state
  const [medications, setMedications] = useState<MedicationData[]>([])

  // Current medication form state
  const [currentMed, setCurrentMed] = useState<MedicationData>({
    medicationName: "",
    dosage: "",
    frequency: "",
    duration: "",
    quantity: "",
    instructions: "",
  })

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS
  // ==========================================================================

  // No side effects needed for this component

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS
  // ==========================================================================

  /**
   * Handle add medication to list
   */
  const addMedication = () => {
    // Validation
    if (!currentMed.medicationName || !currentMed.dosage) {
      toast.error("Please enter medication name and dosage")
      return
    }

    // Add medication with temporary ID
    setMedications([...medications, { ...currentMed, medicationId: "temp-" + Date.now() }])

    // Reset form
    setCurrentMed({
      medicationName: "",
      dosage: "",
      frequency: "",
      duration: "",
      quantity: "",
      instructions: "",
    })
  }

  /**
   * Handle remove medication from list
   *
   * @param index - Index of medication to remove
   */
  const removeMedication = (index: number) => {
    const newMeds = [...medications]
    newMeds.splice(index, 1)
    setMedications(newMeds)
  }

  /**
   * Handle save prescription order
   */
  const savePrescription = async () => {
    if (medications.length === 0) {
      toast.error("Please add at least one medication")
      return
    }

    try {
      setSaving(true)
      setError(null)

      const res = await fetch("/api/outpatient/prescriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitId,
          patientId,
          medications,
          notes: "Prescribed during consultation",
        }),
      })

      if (!res.ok) {
        throw new Error("Failed to create prescription")
      }

      toast.success("Prescription created successfully")
      setMedications([])
      onUpdate()
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to save prescription"
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setSaving(false)
    }
  }

  /**
   * Handle current medication field change
   */
  const handleFieldChange = (field: keyof MedicationData, value: string) => {
    setCurrentMed((prev) => ({ ...prev, [field]: value }))
  }

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS
  // ==========================================================================

  // No helper functions needed for this component

  // ==========================================================================
  // SECTION 7: RENDER LOGIC
  // ==========================================================================

  return (
    <div className="space-y-6">
      {/* Error Display */}
      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-md">
          <XCircle className="h-5 w-5 text-red-500" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>New Prescription</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="medicationName">Medication Name</Label>
              <Input
                id="medicationName"
                placeholder="e.g. Amoxicillin"
                value={currentMed.medicationName}
                onChange={(e) => handleFieldChange("medicationName", e.target.value)}
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dosage">Dosage</Label>
              <Input
                id="dosage"
                placeholder="e.g. 500mg"
                value={currentMed.dosage}
                onChange={(e) => handleFieldChange("dosage", e.target.value)}
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="frequency">Frequency</Label>
              <Input
                id="frequency"
                placeholder="e.g. TID (3 times a day)"
                value={currentMed.frequency}
                onChange={(e) => handleFieldChange("frequency", e.target.value)}
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="duration">Duration</Label>
              <Input
                id="duration"
                placeholder="e.g. 7 days"
                value={currentMed.duration}
                onChange={(e) => handleFieldChange("duration", e.target.value)}
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                placeholder="e.g. 21"
                value={currentMed.quantity}
                onChange={(e) => handleFieldChange("quantity", e.target.value)}
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="instructions">Instructions</Label>
              <Input
                id="instructions"
                placeholder="e.g. Take after food"
                value={currentMed.instructions}
                onChange={(e) => handleFieldChange("instructions", e.target.value)}
                disabled={saving}
              />
            </div>
          </div>
          <Button onClick={addMedication} className="w-full md:w-auto" disabled={saving}>
            <Plus className="mr-2 h-4 w-4" /> Add Medication
          </Button>

          {medications.length > 0 && (
            <div className="mt-4 border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Medication</TableHead>
                    <TableHead>Dosage</TableHead>
                    <TableHead>Freq</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {medications.map((med, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{med.medicationName}</TableCell>
                      <TableCell>{med.dosage}</TableCell>
                      <TableCell>{med.frequency}</TableCell>
                      <TableCell>{med.duration}</TableCell>
                      <TableCell>{med.quantity}</TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" onClick={() => removeMedication(i)} disabled={saving}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="p-4 flex justify-end bg-muted/20">
                <Button onClick={savePrescription} disabled={saving}>
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create Prescription Order
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {existingOrders && existingOrders.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Prescription History</h3>
          {existingOrders.map((order: PrescriptionOrder) => (
            <Card key={order.id}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-center">
                  <CardTitle className="text-base">
                    Ordered on {new Date(order.prescriptionDate).toLocaleDateString()}
                  </CardTitle>
                  <Badge variant={order.status === "pending" ? "outline" : "default"}>{order.status}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Medication</TableHead>
                      <TableHead>Dosage</TableHead>
                      <TableHead>Frequency</TableHead>
                      <TableHead>Duration</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {order.medications.map((med) => (
                      <TableRow key={med.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center">
                            <Pill className="mr-2 h-4 w-4 text-muted-foreground" />
                            {med.medicationName}
                          </div>
                        </TableCell>
                        <TableCell>{med.dosage}</TableCell>
                        <TableCell>{med.frequency}</TableCell>
                        <TableCell>{med.duration}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// SECTION 8: EXPORT
// ============================================================================

export default PrescriptionManager
