/**
 * AssessmentForm Component
 *
 * Refactored to follow component-template.tsx structure
 * Complies with tenant portal design system alignment requirements
 */

"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { triageAssessmentSchema, TriageAssessmentFormValues } from "@/lib/validations/triage"
// MANDATORY: Import UI components from shared package
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  Textarea,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  useToast,
} from "@healthai/ui"
// MANDATORY: Import icons from lucide-react
import { Loader2, CheckCircle, XCircle } from "lucide-react"

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Component props interface
 */
interface AssessmentFormProps {
  patientId?: string
  onSuccess?: () => void
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION
// ============================================================================

/**
 * AssessmentForm Component
 *
 * Purpose: Collect triage assessment data for emergency department patients
 *
 * Features:
 * - Capture chief complaint and triage level
 * - Record vital signs (temperature, BP, heart rate, etc.)
 * - Add clinical notes
 * - Submit assessment to triage queue
 *
 * Usage:
 * ```tsx
 * <AssessmentForm
 *   patientId="patient-123"
 *   onSuccess={() => console.log('Assessment submitted')}
 * />
 * ```
 */
export function AssessmentForm({ patientId, onSuccess }: AssessmentFormProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT
  // ==========================================================================

  const { toast } = useToast()

  // UI state
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // Form state
  const form = useForm<TriageAssessmentFormValues>({
    // @ts-ignore - Zod version compatibility issue between zod v3 and @hookform/resolvers
    resolver: zodResolver(triageAssessmentSchema),
    defaultValues: {
      patientId: patientId || "",
      chiefComplaint: "",
      triageLevel: "",
      temperature: "",
      bloodPressure: "",
      heartRate: "",
      respiratoryRate: "",
      oxygenSaturation: "",
      notes: "",
    },
  })

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS
  // ==========================================================================

  // No side effects needed for this component

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS
  // ==========================================================================

  /**
   * Handle form submission
   *
   * @param data - Validated form data
   */
  async function onSubmit(data: TriageAssessmentFormValues) {
    try {
      setLoading(true)
      setError(null)
      setSuccess(false)

      const response = await fetch("/api/triage", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        throw new Error("Failed to create assessment")
      }

      setSuccess(true)

      toast({
        title: "Assessment created",
        description: "Patient has been added to the triage queue.",
      })

      form.reset()

      if (onSuccess) {
        onSuccess()
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Something went wrong. Please try again."
      setError(errorMessage)

      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  /**
   * Handle form reset
   */
  const handleReset = () => {
    form.reset()
    setError(null)
    setSuccess(false)
  }

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS
  // ==========================================================================

  // No helper functions needed for this component

  // ==========================================================================
  // SECTION 7: RENDER LOGIC
  // ==========================================================================

  return (
    <div className="space-y-4">
      {/* Success Display */}
      {success && (
        <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-md">
          <CheckCircle className="h-5 w-5 text-green-500" />
          <p className="text-sm text-green-700">Assessment submitted successfully</p>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-md">
          <XCircle className="h-5 w-5 text-red-500" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {!patientId && (
            <FormField
              control={form.control}
              name="patientId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Patient ID</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter Patient ID" {...field} disabled={loading} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <FormField
            control={form.control}
            name="chiefComplaint"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Chief Complaint</FormLabel>
                <FormControl>
                  <Textarea placeholder="Describe the patient's main complaint" {...field} disabled={loading} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="triageLevel"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Triage Level</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value} disabled={loading}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select priority level" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="1">Level 1 - Resuscitation (Immediate)</SelectItem>
                    <SelectItem value="2">Level 2 - Emergent (Very Urgent)</SelectItem>
                    <SelectItem value="3">Level 3 - Urgent</SelectItem>
                    <SelectItem value="4">Level 4 - Less Urgent</SelectItem>
                    <SelectItem value="5">Level 5 - Non-Urgent</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="temperature"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Temperature (°C)</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.1" {...field} disabled={loading} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="bloodPressure"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Blood Pressure</FormLabel>
                  <FormControl>
                    <Input placeholder="120/80" {...field} disabled={loading} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="heartRate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Heart Rate (bpm)</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} disabled={loading} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="oxygenSaturation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>O2 Saturation (%)</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} disabled={loading} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Notes</FormLabel>
                <FormControl>
                  <Textarea placeholder="Additional observations" {...field} disabled={loading} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={handleReset} disabled={loading}>
              Reset
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit Assessment
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}

// ============================================================================
// SECTION 8: EXPORT
// ============================================================================

export default AssessmentForm
