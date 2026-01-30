"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { createStaffSchema, type CreateStaffInput } from "@/lib/validations/staff"
import { Button } from "@healthai/ui"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@healthai/ui"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@healthai/ui"
import { Input } from "@healthai/ui"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { Loader2, User, Briefcase, Phone, FileText, Mail } from "lucide-react"
import { toast } from "sonner"
import { createStaff, updateStaff, type StaffWithUser } from "@/lib/hooks/use-staff"
import { useDepartments } from "@/lib/hooks/use-departments"

interface StaffFormProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    staffToEdit?: StaffWithUser | null
    onSuccess: () => void
}

export function StaffForm({ open, onOpenChange, staffToEdit, onSuccess }: StaffFormProps) {
    const [isLoading, setIsLoading] = useState(false)
    const [activeTab, setActiveTab] = useState("personal")
    
    // Fetch departments
    const { departments, isLoading: departmentsLoading } = useDepartments()

    const form = useForm({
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

    // Reset form when opening/closing or changing edit mode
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
                    department: staffToEdit.departmentId, // Use departmentId instead of department name
                    position: staffToEdit.position || "",
                    specialization: staffToEdit.specialization || "",
                    licenseNumber: staffToEdit.licenseNumber || "",
                    licenseExpiry: staffToEdit.licenseExpiry ? new Date(staffToEdit.licenseExpiry).toISOString().split("T")[0] : "",
                    experience: typeof staffToEdit.experience === 'number' ? staffToEdit.experience : (staffToEdit.experience ? parseInt(staffToEdit.experience) : 0),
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

    const onSubmit = async (data: CreateStaffInput) => {
        console.log("=== Staff Form Submission ===")
        console.log("Form data:", JSON.stringify(data, null, 2))
        
        setIsLoading(true)
        try {
            if (staffToEdit) {
                // Update existing staff
                console.log("Updating existing staff:", staffToEdit.id)
                const updateData = data
                await updateStaff(staffToEdit.id, updateData)
                toast.success("Staff member updated successfully")
            } else {
                // Create new staff
                console.log("Creating new staff member")
                await createStaff(data)
                toast.success("Staff member created and invitation email sent")
            }
            onSuccess()
            onOpenChange(false)
        } catch (error: any) {
            console.error("❌ Staff form submission error:", error)
            toast.error(error.message || "Failed to save staff member")
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0">
                <DialogHeader className="px-6 py-4 border-b">
                    <DialogTitle>{staffToEdit ? "Edit Staff Member" : "Add New Staff Member"}</DialogTitle>
                    <DialogDescription>
                        {staffToEdit
                            ? "Update the details of the staff member."
                            : "Enter the details to create a new staff account. An invitation email will be sent to set up their password."}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-hidden">
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="h-full">
                            <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
                                <TabsList className="mx-6 mt-4 grid w-auto grid-cols-4 bg-muted/50">
                                    <TabsTrigger value="personal" className="gap-2">
                                        <User className="h-4 w-4" />
                                        <span className="hidden sm:inline">Personal</span>
                                        {(form.formState.errors.firstName || form.formState.errors.lastName || form.formState.errors.email || form.formState.errors.phone || form.formState.errors.address || form.formState.errors.dateOfBirth) && (
                                            <span className="ml-1 h-2 w-2 bg-red-500 rounded-full"></span>
                                        )}
                                    </TabsTrigger>
                                    <TabsTrigger value="professional" className="gap-2">
                                        <Briefcase className="h-4 w-4" />
                                        <span className="hidden sm:inline">Professional</span>
                                        {(form.formState.errors.role || form.formState.errors.department || form.formState.errors.position) && (
                                            <span className="ml-1 h-2 w-2 bg-red-500 rounded-full"></span>
                                        )}
                                    </TabsTrigger>
                                    <TabsTrigger value="employment" className="gap-2">
                                        <FileText className="h-4 w-4" />
                                        <span className="hidden sm:inline">Employment</span>
                                        {(form.formState.errors.experience || form.formState.errors.joinDate || form.formState.errors.employmentType) && (
                                            <span className="ml-1 h-2 w-2 bg-red-500 rounded-full"></span>
                                        )}
                                    </TabsTrigger>
                                    <TabsTrigger value="emergency" className="gap-2">
                                        <Phone className="h-4 w-4" />
                                        <span className="hidden sm:inline">Emergency</span>
                                        {(form.formState.errors.emergencyContactName || form.formState.errors.emergencyContactRelationship || form.formState.errors.emergencyContactPhone) && (
                                            <span className="ml-1 h-2 w-2 bg-red-500 rounded-full"></span>
                                        )}
                                    </TabsTrigger>
                                </TabsList>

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
                                                            <Input placeholder="john.doe@healthai.com" type="email" {...field} disabled={!!staffToEdit} />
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
                                                        An invitation email will be sent to {form.watch('email') || 'the provided email address'} with instructions to set up their password.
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
                                                            <Input type="date" {...field} value={field.value ? new Date(field.value).toISOString().split("T")[0] : ""} />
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
                                                                    <SelectValue placeholder={departmentsLoading ? "Loading departments..." : "Select department"} />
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
                                                            <Input type="number" min="0" {...field} onChange={e => field.onChange(parseInt(e.target.value) || 0)} />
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
                                                            <Input type="date" {...field} value={field.value ? new Date(field.value).toISOString().split("T")[0] : ""} />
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
                                                            <Input type="date" {...field} value={field.value ? new Date(field.value).toISOString().split("T")[0] : ""} />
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
                                                            <Input type="number" min="0" placeholder="75000" {...field} onChange={e => field.onChange(parseFloat(e.target.value) || undefined)} />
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

                <DialogFooter className="px-6 py-4 border-t flex-row justify-between gap-2">
                    <div className="flex gap-2">
                        {activeTab !== "personal" && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    const tabs = ["personal", "professional", "employment", "emergency"]
                                    const currentIndex = tabs.indexOf(activeTab)
                                    if (currentIndex > 0) setActiveTab(tabs[currentIndex - 1])
                                }}
                                disabled={isLoading}
                            >
                                Previous
                            </Button>
                        )}
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
                            Cancel
                        </Button>
                        {activeTab !== "emergency" ? (
                            <Button
                                type="button"
                                onClick={async () => {
                                    // Validate current tab fields before proceeding
                                    const tabs = ["personal", "professional", "employment", "emergency"]
                                    const currentIndex = tabs.indexOf(activeTab)
                                    
                                    let fieldsToValidate: string[] = []
                                    if (activeTab === "personal") {
                                        fieldsToValidate = ["firstName", "lastName", "email", "phone", "address", "dateOfBirth"]
                                    } else if (activeTab === "professional") {
                                        fieldsToValidate = ["role", "department", "position"]
                                    } else if (activeTab === "employment") {
                                        fieldsToValidate = ["experience", "joinDate", "employmentType"]
                                    }
                                    
                                    const isValid = await form.trigger(fieldsToValidate as any)
                                    if (isValid && currentIndex < tabs.length - 1) {
                                        setActiveTab(tabs[currentIndex + 1])
                                    } else if (!isValid) {
                                        console.log("❌ Current tab has validation errors:", form.formState.errors)
                                        toast.error("Please fill in all required fields before proceeding")
                                    }
                                }}
                                disabled={isLoading}
                            >
                                Next
                            </Button>
                        ) : (
                            <Button 
                                type="button"
                                onClick={() => {
                                    console.log("=== Submit Button Clicked ===")
                                    console.log("Form values:", form.getValues())
                                    console.log("Form errors:", JSON.stringify(form.formState.errors, null, 2))
                                    console.log("Form is valid:", form.formState.isValid)
                                    
                                    // Check if form is valid before submitting
                                    if (!form.formState.isValid) {
                                        console.log("❌ Form validation failed, not submitting")
                                        // Trigger validation to show errors
                                        form.trigger()
                                        return
                                    }
                                    
                                    form.handleSubmit(onSubmit)()
                                }} 
                                disabled={isLoading}
                            >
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
