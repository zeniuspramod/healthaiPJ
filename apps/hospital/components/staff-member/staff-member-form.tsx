/**
 * StaffMember Form Component
 * Location: apps/hospital/components/staff-member/staff-member-form.tsx
 * Requirements: 2.6, 2.8, 12.8
 */

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@healthai/ui'
import { Loader2, AlertCircle, CheckCircle, User, Briefcase, GraduationCap, Phone } from 'lucide-react'
import {
  createStaffMemberRequestSchema,
  type CreateStaffMemberRequest,
  type StaffMemberResponse,
} from '@/services/staff-member/staff-member.contract'
import { useDepartmentSearch } from '@/lib/hooks/use-department'

// =============================================================================
// CONSTANTS
// =============================================================================

const STAFF_CATEGORIES = [
  { value: 'doctor', label: 'Doctor' },
  { value: 'nurse', label: 'Nurse' },
  { value: 'technician', label: 'Technician' },
  { value: 'pharmacist', label: 'Pharmacist' },
  { value: 'receptionist', label: 'Receptionist' },
  { value: 'lab_technician', label: 'Lab Technician' },
  { value: 'admin', label: 'Admin' },
  { value: 'driver', label: 'Driver' },
  { value: 'housekeeping', label: 'Housekeeping' },
  { value: 'security', label: 'Security' },
]

const EMPLOYMENT_TYPES = [
  { value: 'full_time', label: 'Full Time' },
  { value: 'part_time', label: 'Part Time' },
  { value: 'visiting', label: 'Visiting' },
  { value: 'contract', label: 'Contract' },
  { value: 'intern', label: 'Intern' },
]

const GENDERS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
]

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-']

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Delhi', 'Jammu and Kashmir', 'Ladakh',
]

// =============================================================================
// TYPES
// =============================================================================

interface StaffMemberFormProps {
  mode: 'create' | 'edit'
  initialData?: Partial<StaffMemberResponse>
  id?: string
  onSuccess?: () => void
  onCancel?: () => void
}

// =============================================================================
// COMPONENT
// =============================================================================

export function StaffMemberForm({ mode, initialData, id, onSuccess, onCancel }: StaffMemberFormProps) {
  const router = useRouter()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState(false)
  const [activeTab, setActiveTab] = useState('personal')

  // Department search
  const [deptSearch, setDeptSearch] = useState('')
  const { data: departments } = useDepartmentSearch(deptSearch)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateStaffMemberRequest>({
    resolver: zodResolver(createStaffMemberRequestSchema),
    defaultValues: {
      firstName: initialData?.firstName || '',
      middleName: initialData?.middleName || '',
      lastName: initialData?.lastName || '',
      phone: initialData?.phone || '',
      email: initialData?.email || '',
      address: initialData?.address || '',
      city: initialData?.city || '',
      state: initialData?.state || '',
      pincode: initialData?.pincode || '',
      gender: initialData?.gender as 'male' | 'female' | 'other' | undefined,
      bloodGroup: initialData?.bloodGroup as 'A+' | 'A-' | 'B+' | 'B-' | 'O+' | 'O-' | 'AB+' | 'AB-' | undefined,
      category: (initialData?.category as CreateStaffMemberRequest['category']) || 'admin',
      employmentType: (initialData?.employmentType as CreateStaffMemberRequest['employmentType']) || 'full_time',
      designation: initialData?.designation || '',
      departmentId: initialData?.departmentId || undefined,
      qualification: initialData?.qualification || '',
      specialization: initialData?.specialization || '',
      registrationNo: initialData?.registrationNo || '',
      experience: initialData?.experience || undefined,
      joiningDate: initialData?.joiningDate ? new Date(initialData.joiningDate) : new Date(),
      salary: initialData?.salary || undefined,
      emergencyContactName: initialData?.emergencyContactName || '',
      emergencyContactPhone: initialData?.emergencyContactPhone || '',
      emergencyContactRelation: initialData?.emergencyContactRelation || '',
    },
  })

  const category = watch('category')
  const isClinicalStaff = ['doctor', 'nurse', 'technician', 'pharmacist', 'lab_technician'].includes(category)

  const onSubmit = async (data: CreateStaffMemberRequest) => {
    setSubmitError(null)
    setSubmitSuccess(false)
    try {
      const url = mode === 'create' ? '/api/v1/staff-member' : `/api/v1/staff-member/${id}`
      const method = mode === 'create' ? 'POST' : 'PUT'
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error?.message || 'Failed to save')
      setSubmitSuccess(true)
      if (onSuccess) onSuccess()
      else router.push('/dashboard/settings/staff')
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'An error occurred')
    }
  }

  const handleCancel = () => {
    if (onCancel) onCancel()
    else router.back()
  }

  return (
    <Card className="max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>{mode === 'create' ? 'Add New Staff Member' : 'Edit Staff Member'}</CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)}>
        <CardContent className="space-y-6">
          {submitError && (
            <div className="flex items-center gap-2 p-4 bg-destructive/10 border border-destructive/20 rounded-md">
              <AlertCircle className="h-5 w-5 text-destructive" />
              <p className="text-sm text-destructive">{submitError}</p>
            </div>
          )}
          {submitSuccess && (
            <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-md">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <p className="text-sm text-green-700">Saved successfully!</p>
            </div>
          )}

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="personal" className="flex items-center gap-2">
                <User className="h-4 w-4" />
                Personal
              </TabsTrigger>
              <TabsTrigger value="employment" className="flex items-center gap-2">
                <Briefcase className="h-4 w-4" />
                Employment
              </TabsTrigger>
              <TabsTrigger value="professional" className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4" />
                Professional
              </TabsTrigger>
              <TabsTrigger value="emergency" className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                Emergency
              </TabsTrigger>
            </TabsList>

            {/* Personal Details Tab */}
            <TabsContent value="personal" className="space-y-4 mt-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name <span className="text-destructive">*</span></Label>
                  <Input id="firstName" {...register('firstName')} disabled={isSubmitting} />
                  {errors.firstName && <p className="text-sm text-destructive">{errors.firstName.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="middleName">Middle Name</Label>
                  <Input id="middleName" {...register('middleName')} disabled={isSubmitting} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name <span className="text-destructive">*</span></Label>
                  <Input id="lastName" {...register('lastName')} disabled={isSubmitting} />
                  {errors.lastName && <p className="text-sm text-destructive">{errors.lastName.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone <span className="text-destructive">*</span></Label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 bg-muted border border-r-0 rounded-l-md text-sm">+91</span>
                    <Input id="phone" {...register('phone')} placeholder="9876543210" className="rounded-l-none" disabled={isSubmitting} />
                  </div>
                  {errors.phone && <p className="text-sm text-destructive">{errors.phone.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" {...register('email')} disabled={isSubmitting} />
                  {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="dateOfBirth">Date of Birth</Label>
                  <Input id="dateOfBirth" type="date" {...register('dateOfBirth', { valueAsDate: true })} disabled={isSubmitting} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <Select onValueChange={(v) => setValue('gender', v as 'male' | 'female' | 'other')} defaultValue={initialData?.gender || undefined}>
                    <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
                    <SelectContent>
                      {GENDERS.map((g) => <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bloodGroup">Blood Group</Label>
                  <Select onValueChange={(v) => setValue('bloodGroup', v as 'A+' | 'A-' | 'B+' | 'B-' | 'O+' | 'O-' | 'AB+' | 'AB-')} defaultValue={initialData?.bloodGroup || undefined}>
                    <SelectTrigger><SelectValue placeholder="Select blood group" /></SelectTrigger>
                    <SelectContent>
                      {BLOOD_GROUPS.map((bg) => <SelectItem key={bg} value={bg}>{bg}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input id="address" {...register('address')} disabled={isSubmitting} />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input id="city" {...register('city')} disabled={isSubmitting} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="state">State</Label>
                  <Select onValueChange={(v) => setValue('state', v)} defaultValue={initialData?.state || undefined}>
                    <SelectTrigger><SelectValue placeholder="Select state" /></SelectTrigger>
                    <SelectContent>
                      {INDIAN_STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pincode">Pincode</Label>
                  <Input id="pincode" {...register('pincode')} placeholder="400001" maxLength={6} disabled={isSubmitting} />
                  {errors.pincode && <p className="text-sm text-destructive">{errors.pincode.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="aadhaarNumber">Aadhaar Number</Label>
                  <Input id="aadhaarNumber" {...register('aadhaarNumber')} placeholder="XXXX XXXX XXXX" maxLength={12} disabled={isSubmitting} />
                  {errors.aadhaarNumber && <p className="text-sm text-destructive">{errors.aadhaarNumber.message}</p>}
                  <p className="text-xs text-muted-foreground">Will be encrypted and stored securely</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="panNumber">PAN Number</Label>
                  <Input id="panNumber" {...register('panNumber')} placeholder="ABCDE1234F" maxLength={10} disabled={isSubmitting} className="uppercase" />
                  {errors.panNumber && <p className="text-sm text-destructive">{errors.panNumber.message}</p>}
                  <p className="text-xs text-muted-foreground">Will be encrypted and stored securely</p>
                </div>
              </div>
            </TabsContent>

            {/* Employment Details Tab */}
            <TabsContent value="employment" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category">Category <span className="text-destructive">*</span></Label>
                  <Select onValueChange={(v) => setValue('category', v as CreateStaffMemberRequest['category'])} defaultValue={initialData?.category || 'admin'}>
                    <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                    <SelectContent>
                      {STAFF_CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  {errors.category && <p className="text-sm text-destructive">{errors.category.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="employmentType">Employment Type <span className="text-destructive">*</span></Label>
                  <Select onValueChange={(v) => setValue('employmentType', v as CreateStaffMemberRequest['employmentType'])} defaultValue={initialData?.employmentType || 'full_time'}>
                    <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                    <SelectContent>
                      {EMPLOYMENT_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="designation">Designation <span className="text-destructive">*</span></Label>
                  <Input id="designation" {...register('designation')} placeholder="e.g., Senior Nurse, Lab Technician" disabled={isSubmitting} />
                  {errors.designation && <p className="text-sm text-destructive">{errors.designation.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="departmentId">Department</Label>
                  <Select onValueChange={(v) => setValue('departmentId', v)} defaultValue={initialData?.departmentId || undefined}>
                    <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                    <SelectContent>
                      {departments?.data?.map((d) => (
                        <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="joiningDate">Joining Date <span className="text-destructive">*</span></Label>
                  <Input id="joiningDate" type="date" {...register('joiningDate', { valueAsDate: true })} disabled={isSubmitting} />
                  {errors.joiningDate && <p className="text-sm text-destructive">{errors.joiningDate.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="salary">Monthly Salary (₹)</Label>
                  <Input id="salary" type="number" {...register('salary', { valueAsNumber: true })} placeholder="50000" disabled={isSubmitting} />
                </div>
              </div>
            </TabsContent>

            {/* Professional Details Tab */}
            <TabsContent value="professional" className="space-y-4 mt-4">
              {!isClinicalStaff && (
                <div className="p-4 bg-muted rounded-md">
                  <p className="text-sm text-muted-foreground">
                    Professional details are only required for clinical staff (doctors, nurses, technicians, pharmacists, lab technicians).
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="qualification">Qualification</Label>
                  <Input id="qualification" {...register('qualification')} placeholder="e.g., MBBS, MD, BSc Nursing" disabled={isSubmitting} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="specialization">Specialization</Label>
                  <Input id="specialization" {...register('specialization')} placeholder="e.g., Cardiology, Orthopedics" disabled={isSubmitting} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="registrationNo">Registration Number</Label>
                  <Input id="registrationNo" {...register('registrationNo')} placeholder="Medical Council Registration" disabled={isSubmitting} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="experience">Years of Experience</Label>
                  <Input id="experience" type="number" {...register('experience', { valueAsNumber: true })} placeholder="5" min={0} max={60} disabled={isSubmitting} />
                </div>
              </div>
            </TabsContent>

            {/* Emergency Contact Tab */}
            <TabsContent value="emergency" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="emergencyContactName">Contact Name</Label>
                  <Input id="emergencyContactName" {...register('emergencyContactName')} disabled={isSubmitting} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergencyContactRelation">Relationship</Label>
                  <Input id="emergencyContactRelation" {...register('emergencyContactRelation')} placeholder="e.g., Spouse, Parent, Sibling" disabled={isSubmitting} />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="emergencyContactPhone">Contact Phone</Label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 bg-muted border border-r-0 rounded-l-md text-sm">+91</span>
                  <Input id="emergencyContactPhone" {...register('emergencyContactPhone')} placeholder="9876543210" className="rounded-l-none" disabled={isSubmitting} />
                </div>
                {errors.emergencyContactPhone && <p className="text-sm text-destructive">{errors.emergencyContactPhone.message}</p>}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>

        <CardFooter className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={handleCancel} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {mode === 'create' ? 'Create Staff Member' : 'Save Changes'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
