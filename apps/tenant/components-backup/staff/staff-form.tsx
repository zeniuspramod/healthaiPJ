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
import { Loader2, User, Briefcase, Phone, FileText } from "lucide-react"
import { toast } from "sonner"
import { createStaff, updateStaff, type StaffWithUser } from "@/lib/hooks/use-staff"

interface StaffFormProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    staffToEdit?: StaffWithUser | null
    onSuccess: () => void
}

export function StaffForm({ open, onOpenChange, staffToEdit, onSuccess }: StaffFormProps) {
    const [isLoading, setIsLoading] = useState(false)
    const [activeTab, setActiveTab] = useState("personal")

    const form = useForm<CreateStaffInput>({
        // @ts-ignore
        resolver: zodResolver(createStaffSchema),
        defaultValues: {
            email: "",
            password: "",
            firstName: "",
            lastName: "",
            role: "doctor",
            phone: "",
            department: "",
            position: "",
            specialization: "",
            experience: 0,
            joinDate: new Date().toISOString().split("T")[0],
            employmentType: "full-time",
            emergencyContactName: "",
            emergencyContactRelationship: "",
            emergencyContactPhone: "",
            address: "",
            dateOfBirth: "",
            qualifications: [],
            skills: [],
            languages: ["English"],
        },
    })

    // Reset form when opening/closing or changing edit mode
    useEffect(() => {
        if (open) {
            setActiveTab("personal")
            if (staffToEdit) {
                // Populate form with existing data
                form.reset({
                    email: staffToEdit.user.email,
                    password: "placeholder-password", // Password not editable directly here
                    firstName: staffToEdit.user.firstName,
                    lastName: staffToEdit.user.lastName,
                    role: staffToEdit.user.role as any,
                    phone: staffToEdit.user.phone || "",
                    department: staffToEdit.departmentId,
                    position: staffToEdit.position || "",
                    specialization: staffToEdit.specialization || "",
                    experience: staffToEdit.experience ? Number(staffToEdit.experience) : 0,
                    joinDate: staffToEdit.joinDate ? new Date(staffToEdit.joinDate).toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
                    employmentType: staffToEdit.employmentType as any,
                    emergencyContactName: staffToEdit.emergencyContactName || "",
                    emergencyContactRelationship: staffToEdit.emergencyContactRelationship || "",
                    emergencyContactPhone: staffToEdit.emergencyContactPhone || "",
                    address: staffToEdit.address || "",
                    dateOfBirth: staffToEdit.dateOfBirth ? new Date(staffToEdit.dateOfBirth).toISOString().split("T")[0] : "",
                    qualifications: (staffToEdit.qualifications as any) || [],
                    skills: (staffToEdit.skills as any) || [],
                    languages: (staffToEdit.languages as any) || ["English"],
                })
            } else {
                form.reset({
                    email: "",
                    password: "",
                    firstName: "",
                    lastName: "",
                    role: "doctor",
                    phone: "",
                    department: "",
                    position: "",
                    specialization: "",
                    experience: 0,
                    joinDate: new Date().toISOString().split("T")[0],
                    employmentType: "full-time",
                    emergencyContactName: "",
                    emergencyContactRelationship: "",
                    emergencyContactPhone: "",
                    address: "",
                    dateOfBirth: "",
                    qualifications: [],
                    skills: [],
                    languages: ["English"],
                })
            }
        }
    }, [open, staffToEdit, form])

    const onSubmit = async (data: CreateStaffInput) => {
        setIsLoading(true)
        try {
            if (staffToEdit) {
                // Update existing staff
                const { password, ...updateData } = data
                await updateStaff(staffToEdit.id, updateData)
                toast.success("Staff member updated successfully")
            } else {
                // Create new staff
                await createStaff(data)
                toast.success("Staff member created successfully")
            }
            onSuccess()
            onOpenChange(false)
        } catch (error: any) {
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
                            : "Enter the details to create a new staff account."}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-hidden">
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit as any)} className="h-full">
                            <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
                                <TabsList className="mx-6 mt-4 grid w-auto grid-cols-4 bg-muted/50">
                                    <TabsTrigger value="personal" className="gap-2">
                                        <User className="h-4 w-4" />
                                        <span className="hidden sm:inline">Personal</span>
                                    </TabsTrigger>
                                    <TabsTrigger value="professional" className="gap-2">
                                        <Briefcase className="h-4 w-4" />
                                        <span className="hidden sm:inline">Professional</span>
                                    </TabsTrigger>
                                    <TabsTrigger value="employment" className="gap-2">
                                        <FileText className="h-4 w-4" />
                                        <span className="hidden sm:inline">Employment</span>
                                    </TabsTrigger>
                                    <TabsTrigger value="emergency" className="gap-2">
                                        <Phone className="h-4 w-4" />
                                        <span className="hidden sm:inline">Emergency</span>
                                    </TabsTrigger>
                                </TabsList>

                                <div className="flex-1 overflow-y-auto px-6 py-4">
                                    {/* Personal Information Tab */}
                                    <TabsContent value="personal" className="mt-0 space-y-4">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <FormField
                                                control={form.control as any}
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
                                                control={form.control as any}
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
                                                control={form.control as any}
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
                                                <FormField
                                                    control={form.control as any}
                                                    name="password"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>Password *</FormLabel>
                                                            <FormControl>
                                                                <Input type="password" placeholder="********" {...field} />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                            )}
                                            <FormField
                                                control={form.control as any}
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
                                                control={form.control as any}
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
                                                control={form.control as any}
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
                                                control={form.control as any}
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
                                                control={form.control as any}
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
                                                control={form.control as any}
                                                name="department"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Department *</FormLabel>
                                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                            <FormControl>
                                                                <SelectTrigger>
                                                                    <SelectValue placeholder="Select department" />
                                                                </SelectTrigger>
                                                            </FormControl>
                                                            <SelectContent>
                                                                <SelectItem value="Cardiology">Cardiology</SelectItem>
                                                                <SelectItem value="Neurology">Neurology</SelectItem>
                                                                <SelectItem value="Pediatrics">Pediatrics</SelectItem>
                                                                <SelectItem value="Orthopedics">Orthopedics</SelectItem>
                                                                <SelectItem value="Emergency">Emergency</SelectItem>
                                                                <SelectItem value="Surgery">Surgery</SelectItem>
                                                                <SelectItem value="Radiology">Radiology</SelectItem>
                                                                <SelectItem value="Laboratory">Laboratory</SelectItem>
                                                                <SelectItem value="Pharmacy">Pharmacy</SelectItem>
                                                                <SelectItem value="Nursing">Nursing</SelectItem>
                                                                <SelectItem value="Administration">Administration</SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            <FormField
                                                control={form.control as any}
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
                                                control={form.control as any}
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
                                                control={form.control as any}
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
                                                control={form.control as any}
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
                                                control={form.control as any}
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
                                                control={form.control as any}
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
                                                control={form.control as any}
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
                                                control={form.control as any}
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
                                                control={form.control as any}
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
                                                control={form.control as any}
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
                                                control={form.control as any}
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
                                onClick={() => {
                                    const tabs = ["personal", "professional", "employment", "emergency"]
                                    const currentIndex = tabs.indexOf(activeTab)
                                    if (currentIndex < tabs.length - 1) setActiveTab(tabs[currentIndex + 1])
                                }}
                                disabled={isLoading}
                            >
                                Next
                            </Button>
                        ) : (
                            <Button onClick={form.handleSubmit(onSubmit as any)} disabled={isLoading}>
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

