/**
 * StaffMember Form Tab Components
 * Location: apps/hospital/components/staff-member/staff-member-form-tabs.tsx
 * Requirements: 2.6, 5.1, 5.2
 *
 * Extracted tab content from staff-member-form to keep files under 300 lines.
 */

"use client";

import type {
  UseFormRegister,
  FieldErrors,
  UseFormSetValue,
} from "react-hook-form";
import type { ReactNode } from "react";
import {
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Checkbox,
} from "@healthai/ui";
import { ShieldCheck } from "lucide-react";
import type { ProvisionStaffRequest } from "@/services/staff-provisioning";
import type { StaffMemberResponse } from "@/services/staff-member/staff-member.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

const STAFF_CATEGORIES = [
  { value: "doctor", label: "Doctor" },
  { value: "nurse", label: "Nurse" },
  { value: "technician", label: "Technician" },
  { value: "pharmacist", label: "Pharmacist" },
  { value: "receptionist", label: "Receptionist" },
  { value: "lab_technician", label: "Lab Technician" },
  { value: "admin", label: "Admin" },
  { value: "driver", label: "Driver" },
  { value: "housekeeping", label: "Housekeeping" },
  { value: "security", label: "Security" },
];

const EMPLOYMENT_TYPES = [
  { value: "full_time", label: "Full Time" },
  { value: "part_time", label: "Part Time" },
  { value: "visiting", label: "Visiting" },
  { value: "contract", label: "Contract" },
  { value: "intern", label: "Intern" },
];

const GENDERS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
];

// =============================================================================
// TYPES
// =============================================================================

interface RoleSummary {
  id: string;
  name: string;
  displayName?: string;
}

interface BaseTabProps {
  register: UseFormRegister<ProvisionStaffRequest>;
  errors: FieldErrors<ProvisionStaffRequest>;
  isSubmitting: boolean;
  isActive: boolean;
}

interface SelectTabProps extends BaseTabProps {
  setValue: UseFormSetValue<ProvisionStaffRequest>;
  initialData?: Partial<StaffMemberResponse>;
}

interface DepartmentOption {
  id: string;
  name: string;
}

// =============================================================================
// PERSONAL TAB
// =============================================================================

export function PersonalTab({
  register,
  errors,
  setValue,
  initialData,
  isSubmitting,
  isActive,
}: SelectTabProps): ReactNode {
  return (
    <div
      className={`space-y-4 mt-4 ${isActive ? "block" : "hidden"}`}
      role="tabpanel"
      aria-hidden={!isActive}
    >
      <div className="grid grid-cols-3 gap-4">
        <FormField
          label="First Name"
          required
          error={errors.firstName?.message}
        >
          <Input
            id="firstName"
            {...register("firstName")}
            disabled={isSubmitting}
          />
        </FormField>
        <FormField label="Middle Name">
          <Input
            id="middleName"
            {...register("middleName")}
            disabled={isSubmitting}
          />
        </FormField>
        <FormField label="Last Name" required error={errors.lastName?.message}>
          <Input
            id="lastName"
            {...register("lastName")}
            disabled={isSubmitting}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <FormField label="Phone" required error={errors.phone?.message}>
          <div className="flex">
            <span className="inline-flex items-center px-3 bg-muted border border-r-0 rounded-l-md text-sm">
              +91
            </span>
            <Input
              id="phone"
              {...register("phone")}
              placeholder="9876543210"
              className="rounded-l-none"
              disabled={isSubmitting}
            />
          </div>
        </FormField>
        <FormField label="Email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            {...register("email")}
            disabled={isSubmitting}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <FormField label="Date of Birth">
          <Input
            id="dateOfBirth"
            type="date"
            {...register("dateOfBirth", { valueAsDate: true })}
            disabled={isSubmitting}
          />
        </FormField>
        <FormField label="Gender">
          <Select
            onValueChange={(v) =>
              setValue("gender", v as ProvisionStaffRequest["gender"])
            }
            defaultValue={initialData?.gender || undefined}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select gender" />
            </SelectTrigger>
            <SelectContent>
              {GENDERS.map((g) => (
                <SelectItem key={g.value} value={g.value}>
                  {g.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
        <FormField label="Blood Group">
          <Select
            onValueChange={(v) =>
              setValue("bloodGroup", v as ProvisionStaffRequest["bloodGroup"])
            }
            defaultValue={initialData?.bloodGroup || undefined}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select blood group" />
            </SelectTrigger>
            <SelectContent>
              {BLOOD_GROUPS.map((bg) => (
                <SelectItem key={bg} value={bg}>
                  {bg}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>

      <FormField label="Address">
        <Input id="address" {...register("address")} disabled={isSubmitting} />
      </FormField>

      <div className="grid grid-cols-3 gap-4">
        <FormField label="City">
          <Input id="city" {...register("city")} disabled={isSubmitting} />
        </FormField>
        <FormField label="State">
          <Select
            onValueChange={(v) => setValue("state", v)}
            defaultValue={initialData?.state || undefined}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select state" />
            </SelectTrigger>
            <SelectContent>
              {INDIAN_STATES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
        <FormField label="Pincode" error={errors.pincode?.message}>
          <Input
            id="pincode"
            {...register("pincode")}
            placeholder="400001"
            maxLength={6}
            disabled={isSubmitting}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <FormField
          label="Aadhaar Number"
          error={errors.aadhaarNumber?.message}
          hint="Will be encrypted and stored securely"
        >
          <Input
            id="aadhaarNumber"
            {...register("aadhaarNumber")}
            placeholder="XXXX XXXX XXXX"
            maxLength={12}
            disabled={isSubmitting}
          />
        </FormField>
        <FormField
          label="PAN Number"
          error={errors.panNumber?.message}
          hint="Will be encrypted and stored securely"
        >
          <Input
            id="panNumber"
            {...register("panNumber")}
            placeholder="ABCDE1234F"
            maxLength={10}
            disabled={isSubmitting}
            className="uppercase"
          />
        </FormField>
      </div>
    </div>
  );
}

// =============================================================================
// EMPLOYMENT TAB
// =============================================================================

export function EmploymentTab({
  register,
  errors,
  setValue,
  initialData,
  isSubmitting,
  isActive,
  departments,
}: SelectTabProps & {
  departments?: { data?: DepartmentOption[] };
}): ReactNode {
  return (
    <div
      className={`space-y-4 mt-4 ${isActive ? "block" : "hidden"}`}
      role="tabpanel"
      aria-hidden={!isActive}
    >
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Category" required error={errors.category?.message}>
          <Select
            onValueChange={(v) =>
              setValue("category", v as ProvisionStaffRequest["category"])
            }
            defaultValue={initialData?.category || "admin"}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {STAFF_CATEGORIES.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
        <FormField label="Employment Type" required>
          <Select
            onValueChange={(v) =>
              setValue(
                "employmentType",
                v as ProvisionStaffRequest["employmentType"],
              )
            }
            defaultValue={initialData?.employmentType || "full_time"}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              {EMPLOYMENT_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <FormField
          label="Designation"
          required
          error={errors.designation?.message}
        >
          <Input
            id="designation"
            {...register("designation")}
            placeholder="e.g., Senior Nurse, Lab Technician"
            disabled={isSubmitting}
          />
        </FormField>
        <FormField label="Department">
          <Select
            onValueChange={(v) => setValue("departmentId", v)}
            defaultValue={initialData?.departmentId || undefined}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select department" />
            </SelectTrigger>
            <SelectContent>
              {departments?.data?.map((d: DepartmentOption) => (
                <SelectItem key={d.id} value={d.id}>
                  {d.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <FormField
          label="Joining Date"
          required
          error={errors.joiningDate?.message}
        >
          <Input
            id="joiningDate"
            type="date"
            {...register("joiningDate", { valueAsDate: true })}
            disabled={isSubmitting}
          />
        </FormField>
        <FormField label="Monthly Salary (₹)">
          <Input
            id="salary"
            type="number"
            {...register("salary", { valueAsNumber: true })}
            placeholder="50000"
            disabled={isSubmitting}
          />
        </FormField>
      </div>
    </div>
  );
}

// =============================================================================
// PROFESSIONAL TAB
// =============================================================================

export function ProfessionalTab({
  register,
  errors,
  isSubmitting,
  isActive,
  isClinicalStaff,
}: BaseTabProps & { isClinicalStaff: boolean }): ReactNode {
  return (
    <div
      className={`space-y-4 mt-4 ${isActive ? "block" : "hidden"}`}
      role="tabpanel"
      aria-hidden={!isActive}
    >
      {!isClinicalStaff && (
        <div className="p-4 bg-muted rounded-md">
          <p className="text-sm text-muted-foreground">
            Professional details are only required for clinical staff (doctors,
            nurses, technicians, pharmacists, lab technicians).
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <FormField label="Qualification">
          <Input
            id="qualification"
            {...register("qualification")}
            placeholder="e.g., MBBS, MD, BSc Nursing"
            disabled={isSubmitting}
          />
        </FormField>
        <FormField label="Specialization">
          <Input
            id="specialization"
            {...register("specialization")}
            placeholder="e.g., Cardiology, Orthopedics"
            disabled={isSubmitting}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <FormField label="Registration Number">
          <Input
            id="registrationNo"
            {...register("registrationNo")}
            placeholder="Medical Council Registration"
            disabled={isSubmitting}
          />
        </FormField>
        <FormField label="Years of Experience">
          <Input
            id="experience"
            type="number"
            {...register("experience", { valueAsNumber: true })}
            placeholder="5"
            min={0}
            max={60}
            disabled={isSubmitting}
          />
        </FormField>
      </div>
    </div>
  );
}

// =============================================================================
// EMERGENCY TAB
// =============================================================================

export function EmergencyTab({
  register,
  errors,
  isSubmitting,
  isActive,
}: BaseTabProps): ReactNode {
  return (
    <div
      className={`space-y-4 mt-4 ${isActive ? "block" : "hidden"}`}
      role="tabpanel"
      aria-hidden={!isActive}
    >
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Contact Name">
          <Input
            id="emergencyContactName"
            {...register("emergencyContactName")}
            disabled={isSubmitting}
          />
        </FormField>
        <FormField label="Relationship">
          <Input
            id="emergencyContactRelation"
            {...register("emergencyContactRelation")}
            placeholder="e.g., Spouse, Parent, Sibling"
            disabled={isSubmitting}
          />
        </FormField>
      </div>

      <FormField
        label="Contact Phone"
        error={errors.emergencyContactPhone?.message}
      >
        <div className="flex">
          <span className="inline-flex items-center px-3 bg-muted border border-r-0 rounded-l-md text-sm">
            +91
          </span>
          <Input
            id="emergencyContactPhone"
            {...register("emergencyContactPhone")}
            placeholder="9876543210"
            className="rounded-l-none"
            disabled={isSubmitting}
          />
        </div>
      </FormField>
    </div>
  );
}

// =============================================================================
// SYSTEM ACCESS TAB (Create mode only)
// =============================================================================

interface SystemAccessTabProps {
  grantAccess: boolean;
  onToggleAccess: (checked: boolean) => void;
  errors: FieldErrors<ProvisionStaffRequest>;
  isSubmitting: boolean;
  isActive: boolean;
  availableRoles: RoleSummary[];
  selectedRoleIds: string[];
  onRoleToggle: (roleId: string, checked: boolean) => void;
  onSendWelcomeEmailChange: (checked: boolean) => void;
}

export function SystemAccessTab({
  grantAccess,
  onToggleAccess,
  errors,
  isSubmitting,
  isActive,
  availableRoles,
  selectedRoleIds,
  onRoleToggle,
  onSendWelcomeEmailChange,
}: SystemAccessTabProps): ReactNode {
  return (
    <div
      className={`space-y-4 mt-4 ${isActive ? "block" : "hidden"}`}
      role="tabpanel"
      aria-hidden={!isActive}
    >
      <div className="flex items-center justify-between p-4 border rounded-lg">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <Label htmlFor="grantSystemAccess" className="font-medium">
              Grant System Access
            </Label>
          </div>
          <p className="text-sm text-muted-foreground">
            Allow this staff member to log into the hospital portal
          </p>
        </div>
        <Switch
          id="grantSystemAccess"
          checked={grantAccess}
          onCheckedChange={onToggleAccess}
          disabled={isSubmitting}
        />
      </div>

      {grantAccess && (
        <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
          <p className="text-sm text-muted-foreground">
            Email is required in the Personal tab when granting system access.
            Login credentials will be sent to that email.
          </p>

          <div className="space-y-2">
            <Label>
              Roles <span className="text-destructive">*</span>
            </Label>
            {errors.roleIds && (
              <p className="text-sm text-destructive">
                {errors.roleIds.message}
              </p>
            )}
            <div className="grid grid-cols-2 gap-2">
              {availableRoles.map((role) => (
                <label
                  key={role.id}
                  className="flex items-center gap-2 p-2 border rounded-md cursor-pointer hover:bg-muted/50"
                >
                  <Checkbox
                    checked={selectedRoleIds.includes(role.id)}
                    onCheckedChange={(checked) =>
                      onRoleToggle(role.id, checked === true)
                    }
                    disabled={isSubmitting}
                  />
                  <span className="text-sm">
                    {role.displayName ?? role.name}
                  </span>
                </label>
              ))}
            </div>
            {availableRoles.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No roles available. Create roles in Settings first.
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="sendWelcomeEmail"
              defaultChecked
              onCheckedChange={(checked) =>
                onSendWelcomeEmailChange(checked === true)
              }
              disabled={isSubmitting}
            />
            <Label htmlFor="sendWelcomeEmail" className="text-sm">
              Send welcome email with login instructions
            </Label>
          </div>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// SHARED: FORM FIELD WRAPPER
// =============================================================================

function FormField({
  label,
  required,
  error,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}): ReactNode {
  return (
    <div className="space-y-2">
      <Label>
        {label}
        {required && <span className="text-destructive"> *</span>}
      </Label>
      {children}
      {error && <p className="text-sm text-destructive">{error}</p>}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
