/**
 * Staff Form Component
 *
 * Purpose: Form for creating and editing staff members with multi-tab interface
 *
 * Features:
 * - Multi-tab form (Personal, Professional, Employment, Emergency)
 * - Form validation with Zod schema
 * - Department selection with dynamic loading
 * - Email invitation for new staff
 * - Tab-by-tab validation
 *
 * Usage:
 * ```tsx
 * <StaffForm
 *   open={isOpen}
 *   onOpenChange={setIsOpen}
 *   staffToEdit={selectedStaff}
 *   onSuccess={handleSuccess}
 * />
 * ```
 */

"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { createStaffSchema, type CreateStaffInput } from "@/lib/validations/staff"
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@healthai/ui"
import { Loader2, User, Briefcase, Phone, FileText, Mail } from "lucide-react"
import { toast } from "sonner"
import { createStaff, updateStaff, type StaffWithUser } from "@/lib/hooks/use-staff"
import { useDepartments } from "@/lib/hooks/use-departments"

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Staff Form component props
 */
interface StaffFormProps {
  /** Whether the dialog is open */
  open: boolean
  /** Callback when dialog open state changes */
  onOpenChange: (open: boolean) => void
  /** Staff member to edit (null for create mode) */
  staffToEdit?: StaffWithUser | null
  /** Callback when form submission succeeds */
  onSuccess: () => void
}

/**
 * Tab names for the multi-tab form
 */
type TabName = "personal" | "professional" | "employment" | "emergency"

// ============================================================================
// SECTION 2: COMPONENT DEFINITION
// ============================================================================

/**
 * StaffForm Component
 *
 * Multi-tab form for creating and editing staff members.
 * Includes validation, department selection, and email invitation.
 */
export function StaffForm({ open, onOpenChange, staffToEdit, onSuccess }: StaffFormProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT
  // ==========================================================================

  // UI state
  const [isLoading, setIsLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<TabName>("personal")

  // Fetch departments
  const { departments, isLoading: departmentsLoading } = useDepartments()

  // Form state
  const form = useForm<CreateStaffInput>({
    // @ts-ignore - Zod version compatibility issue between zod v3 and @hookform/resolvers
    resolver: zodResolver(createStaffSchema),
    defaultValues: {
      email: "",
      firstName: "",
      lastName: "",
      role: "doctor",
      phone: "",
      department: "",
      position: "",
      specialization: "",
      licenseNumber: "",
      licenseExpiry: "",
      experience: 0,
      joinDate: new Date().toISOString().split("T")[0],
      employmentType: "full-time",
      salary: undefined,
      emergencyContactName: "",
      emergencyContactRelationship: "",
      emergencyContactPhone: "",
      address: "",
      dateOfBirth: "",
      bloodType: "",
      qualifications: [],
      skills: [],
      languages: ["English"],
    },
  })

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS
  // ==========================================================================

  /**
   * Effect: Reset form when dialog opens/closes or edit mode changes
   * Runs: When open state or staffToEdit changes
   */
  useEffect(() => {
    if (open) {
      setActiveTab("personal")
      if (staffToEdit && staffToEdit.user) {
        // Populate form with existing data
        form.reset({
          email: staffToEdit.user.email,
          firstName: staffToEdit.user.firstName,
          lastName: staffToEdit.user.lastName,
          role: staffToEdit.user.role as any,
          phone: staffToEdit.user.phone || "",
          department: staffToEdit.departmentId,
          position: staffToEdit.position || "",
          specialization: staffToEdit.specialization || "",
          licenseNumber: staffToEdit.licenseNumber || "",
          licenseExpiry: staffToEdit.licenseExpiry
            ? new Date(staffToEdit.licenseExpiry).toISOString().split("T")[0]
            : "",
          experience:
            typeof staffToEdit.experience === "number"
              ? staffToEdit.experience
              : staffToEdit.experience
                ? parseInt(staffToEdit.experience)
                : 0,
          joinDate: new Date(staffToEdit.joinDate).toISOString().split("T")[0],
          employmentType: staffToEdit.employmentType as any,
          salary: staffToEdit.salary || undefined,
          emergencyContactName: staffToEdit.emergencyContactName || "",
          emergencyContactRelationship: staffToEdit.emergencyContactRelationship || "",
          emergencyContactPhone: staffToEdit.emergencyContactPhone || "",
          address: staffToEdit.address || "",
          dateOfBirth: staffToEdit.dateOfBirth ? new Date(staffToEdit.dateOfBirth).toISOString().split("T")[0] : "",
          bloodType: staffToEdit.bloodType || "",
          qualifications: Array.isArray(staffToEdit.qualifications) ? staffToEdit.qualifications : [],
          skills: Array.isArray(staffToEdit.skills) ? staffToEdit.skills : [],
          languages: Array.isArray(staffToEdit.languages) ? staffToEdit.languages : ["English"],
        })
      } else {
        // Reset to default values for create mode
        form.reset({
          email: "",
          firstName: "",
          lastName: "",
          role: "doctor",
          phone: "",
          department: "",
          position: "",
          specialization: "",
          licenseNumber: "",
          licenseExpiry: "",
          experience: 0,
          joinDate: new Date().toISOString().split("T")[0],
          employmentType: "full-time",
          salary: undefined,
          emergencyContactName: "",
          emergencyContactRelationship: "",
          emergencyContactPhone: "",
          address: "",
          dateOfBirth: "",
          bloodType: "",
          qualifications: [],
          skills: [],
          languages: ["English"],
        })
      }
    }
  }, [open, staffToEdit, form])

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS
  // ==========================================================================

  /**
   * Handle form submission
   *
   * @param data - Validated form data
   */
  const onSubmit = async (data: CreateStaffInput) => {
    try {
      setIsLoading(true)

      if (staffToEdit) {
        // Update existing staff
        await updateStaff(staffToEdit.id, data)
        toast.success("Staff member updated successfully")
      } else {
        // Create new staff
        await createStaff(data)
        toast.success("Staff member created and invitation email sent")
      }

      onSuccess()
      onOpenChange(false)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to save staff member"
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  /**
   * Handle tab navigation to next tab
   */
  const handleNextTab = async () => {
    const tabs: TabName[] = ["personal", "professional", "employment", "emergency"]
    const currentIndex = tabs.indexOf(activeTab)

    // Validate current tab fields before proceeding
    const fieldsToValidate = getFieldsForTab(activeTab)
    const isValid = await form.trigger(fieldsToValidate as any)

    if (isValid && currentIndex < tabs.length - 1) {
      setActiveTab(tabs[currentIndex + 1])
    } else if (!isValid) {
      toast.error("Please fill in all required fields before proceeding")
    }
  }

  /**
   * Handle tab navigation to previous tab
   */
  const handlePreviousTab = () => {
    const tabs: TabName[] = ["personal", "professional", "employment", "emergency"]
    const currentIndex = tabs.indexOf(activeTab)
    if (currentIndex > 0) {
      setActiveTab(tabs[currentIndex - 1])
    }
  }

  /**
   * Handle final form submission
   */
  const handleFinalSubmit = () => {
    if (!form.formState.isValid) {
      form.trigger()
      return
    }
    form.handleSubmit(onSubmit)()
  }

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS
  // ==========================================================================

  /**
   * Get fields to validate for a specific tab
   *
   * @param tab - Tab name
   * @returns Array of field names to validate
   */
  const getFieldsForTab = (tab: TabName): string[] => {
    switch (tab) {
      case "personal":
        return ["firstName", "lastName", "email", "phone", "address", "dateOfBirth"]
      case "professional":
        return ["role", "department", "position"]
      case "employment":
        return ["experience", "joinDate", "employmentType"]
      case "emergency":
        return ["emergencyContactName", "emergencyContactRelationship", "emergencyContactPhone"]
      default:
        return []
    }
  }

  /**
   * Check if a tab has validation errors
   *
   * @param tab - Tab name
   * @returns True if tab has errors
   */
  const hasTabErrors = (tab: TabName): boolean => {
    const fields = getFieldsForTab(tab)
    return fields.some((field) => form.formState.errors[field as keyof CreateStaffInput])
  }

  // ==========================================================================
  // SECTION 7: RENDER LOGIC
  // ==========================================================================

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0">
        {/* Header */}
        <DialogHeader className="px-6 py-4 border-b">
          <DialogTitle>{staffToEdit ? "Edit Staff Member" : "Add New Staff Member"}</DialogTitle>
          <DialogDescription>
            {staffToEdit
              ? "Update the details of the staff member."
              : "Enter the details to create a new staff account. An invitation email will be sent to set up their password."}
          </DialogDescription>
        </DialogHeader>

        {/* Form Content */}
        <div className="flex-1 overflow-hidden">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="h-full">
              <Tabs
                value={activeTab}
                onValueChange={(value) => setActiveTab(value as TabName)}
                className="h-full flex flex-col"
              >
                {/* Tab Navigation */}
                <TabsList className="mx-6 mt-4 grid w-auto grid-cols-4 bg-muted/50">
                  <TabsTrigger value="personal" className="gap-2">
                    <User className="h-4 w-4" />
                    <span className="hidden sm:inline">Personal</span>
                    {hasTabErrors("personal") && <span className="ml-1 h-2 w-2 bg-red-500 rounded-full" />}
                  </TabsTrigger>
                  <TabsTrigger value="professional" className="gap-2">
                    <Briefcase className="h-4 w-4" />
                    <span className="hidden sm:inline">Professional</span>
                    {hasTabErrors("professional") && <span className="ml-1 h-2 w-2 bg-red-500 rounded-full" />}
                  </TabsTrigger>
                  <TabsTrigger value="employment" className="gap-2">
                    <FileText className="h-4 w-4" />
                    <span className="hidden sm:inline">Employment</span>
                    {hasTabErrors("employment") && <span className="ml-1 h-2 w-2 bg-red-500 rounded-full" />}
                  </TabsTrigger>
                  <TabsTrigger value="emergency" className="gap-2">
                    <Phone className="h-4 w-4" />
                    <span className="hidden sm:inline">Emergency</span>
                    {hasTabErrors("emergency") && <span className="ml-1 h-2 w-2 bg-red-500 rounded-full" />}
                  </TabsTrigger>
                </TabsList>

                {/* Tab Content */}
                <div className="flex-1 overflow-y-auto px-6 py-4">
                  {/* Personal Information Tab */}
                  <TabsContent value="personal" className="mt-0 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="firstName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>First Name *</FormLabel>
                            <FormControl>
                              <Input placeholder="John" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="lastName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Last Name *</FormLabel>
                            <FormControl>
                              <Input placeholder="Doe" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email *</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="john.doe@healthai.com"
                                type="email"
                                {...field}
                                disabled={!!staffToEdit}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      {!staffToEdit && (
                        <div className="col-span-2 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                          <div className="flex items-center gap-2 text-blue-700">
                            <Mail className="h-4 w-4" />
                            <span className="font-medium">Email Invitation</span>
                          </div>
                          <p className="text-sm text-blue-600 mt-1">
                            An invitation email will be sent to {form.watch("email") || "the provided email address"}{" "}
                            with instructions to set up their password.
                          </p>
                        </div>
                      )}
                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone *</FormLabel>
                            <FormControl>
                              <Input placeholder="+1 (555) 000-0000" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="dateOfBirth"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Date of Birth *</FormLabel>
                            <FormControl>
                              <Input
                                type="date"
                                {...field}
                                value={field.value ? new Date(field.value).toISOString().split("T")[0] : ""}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="bloodType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Blood Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select blood type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="A+">A+</SelectItem>
                                <SelectItem value="A-">A-</SelectItem>
                                <SelectItem value="B+">B+</SelectItem>
                                <SelectItem value="B-">B-</SelectItem>
                                <SelectItem value="AB+">AB+</SelectItem>
                                <SelectItem value="AB-">AB-</SelectItem>
                                <SelectItem value="O+">O+</SelectItem>
                                <SelectItem value="O-">O-</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="address"
                        render={({ field }) => (
                          <FormItem className="col-span-2">
                            <FormLabel>Address *</FormLabel>
                            <FormControl>
                              <Textarea placeholder="123 Main St, City, State, ZIP" {...field} rows={3} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </TabsContent>

                  {/* Professional Information Tab */}
                  <TabsContent value="professional" className="mt-0 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="role"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Role *</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select role" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="doctor">Doctor</SelectItem>
                                <SelectItem value="surgeon">Surgeon</SelectItem>
                                <SelectItem value="nurse">Nurse</SelectItem>
                                <SelectItem value="admin">Administrator</SelectItem>
                                <SelectItem value="receptionist">Receptionist</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="department"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Department *</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue
                                    placeholder={departmentsLoading ? "Loading departments..." : "Select department"}
                                  />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {departmentsLoading ? (
                                  <div className="px-2 py-1 text-sm text-muted-foreground">Loading departments...</div>
                                ) : departments.length === 0 ? (
                                  <div className="px-2 py-1 text-sm text-muted-foreground">No departments found</div>
                                ) : (
                                  departments.map((dept) => (
                                    <SelectItem key={dept.id} value={dept.id}>
                                      {dept.name}
                                    </SelectItem>
                                  ))
                                )}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="position"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Position *</FormLabel>
                            <FormControl>
                              <Input placeholder="Senior Cardiologist" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="specialization"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Specialization</FormLabel>
                            <FormControl>
                              <Input placeholder="Interventional Cardiology, Orthopedic Surgery, etc." {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="experience"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Experience (Years) *</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min="0"
                                {...field}
                                onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="licenseNumber"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>License Number</FormLabel>
                            <FormControl>
                              <Input placeholder="MED-12345" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="licenseExpiry"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>License Expiry</FormLabel>
                            <FormControl>
                              <Input
                                type="date"
                                {...field}
                                value={field.value ? new Date(field.value).toISOString().split("T")[0] : ""}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </TabsContent>

                  {/* Employment Details Tab */}
                  <TabsContent value="employment" className="mt-0 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="employmentType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Employment Type *</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="full-time">Full Time</SelectItem>
                                <SelectItem value="part-time">Part Time</SelectItem>
                                <SelectItem value="contract">Contract</SelectItem>
                                <SelectItem value="temporary">Temporary</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="joinDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Join Date *</FormLabel>
                            <FormControl>
                              <Input
                                type="date"
                                {...field}
                                value={field.value ? new Date(field.value).toISOString().split("T")[0] : ""}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="salary"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Salary (Annual)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min="0"
                                placeholder="75000"
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value) || undefined)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </TabsContent>

                  {/* Emergency Contact Tab */}
                  <TabsContent value="emergency" className="mt-0 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="emergencyContactName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Contact Name *</FormLabel>
                            <FormControl>
                              <Input placeholder="Jane Doe" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="emergencyContactRelationship"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Relationship *</FormLabel>
                            <FormControl>
                              <Input placeholder="Spouse, Parent, Sibling, etc." {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="emergencyContactPhone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Contact Phone *</FormLabel>
                            <FormControl>
                              <Input placeholder="+1 (555) 999-9999" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </TabsContent>
                </div>
              </Tabs>
            </form>
          </Form>
        </div>

        {/* Footer with Navigation */}
        <DialogFooter className="px-6 py-4 border-t flex-row justify-between gap-2">
          <div className="flex gap-2">
            {activeTab !== "personal" && (
              <Button type="button" variant="outline" onClick={handlePreviousTab} disabled={isLoading}>
                Previous
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
              Cancel
            </Button>
            {activeTab !== "emergency" ? (
              <Button type="button" onClick={handleNextTab} disabled={isLoading}>
                Next
              </Button>
            ) : (
              <Button type="button" onClick={handleFinalSubmit} disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {staffToEdit ? "Update Staff" : "Add Staff"}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ============================================================================
// SECTION 8: EXPORT
// ============================================================================

export default StaffForm
