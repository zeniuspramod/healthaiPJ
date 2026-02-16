/**
 * StaffMember Form Component
 * Location: apps/hospital/components/staff-member/staff-member-form.tsx
 * Requirements: 2.6, 2.8, 5.1, 5.2, 5.3, 5.4, 12.8
 *
 * Enhanced with provisioning support:
 * - "Grant System Access" toggle in create mode (System Access tab)
 * - When toggle ON: email required, role multi-select shown
 * - Create mode uses provisionStaffRequestSchema + POST /provision
 * - Edit mode unchanged (uses createStaffMemberRequestSchema + PUT)
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
  Button,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@healthai/ui";
import {
  Loader2,
  AlertCircle,
  CheckCircle,
  User,
  Briefcase,
  GraduationCap,
  Phone,
  ShieldCheck,
} from "lucide-react";
import {
  createStaffMemberRequestSchema,
  type StaffMemberResponse,
} from "@/services/staff-member/staff-member.contract";
import {
  provisionStaffRequestSchema,
  type ProvisionStaffRequest,
} from "@/services/staff-provisioning";
import { useDepartmentSearch } from "@/lib/hooks/use-department";
import { useRoleList } from "@/lib/hooks/use-role";
import {
  PersonalTab,
  EmploymentTab,
  ProfessionalTab,
  EmergencyTab,
  SystemAccessTab,
} from "./staff-member-form-tabs";

// =============================================================================
// CONSTANTS
// =============================================================================

const CREATE_ENDPOINT = "/api/v1/staff-member/provision";
const EDIT_ENDPOINT_PREFIX = "/api/v1/staff-member";
const STAFF_SETTINGS_PATH = "/dashboard/settings/staff";
const CLINICAL_CATEGORIES = [
  "doctor",
  "nurse",
  "technician",
  "pharmacist",
  "lab_technician",
];

// =============================================================================
// TYPES
// =============================================================================

interface StaffMemberFormProps {
  mode: "create" | "edit";
  initialData?: Partial<StaffMemberResponse>;
  id?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

// =============================================================================
// COMPONENT
// =============================================================================

export function StaffMemberForm({
  mode,
  initialData,
  id,
  onSuccess,
  onCancel,
}: StaffMemberFormProps) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState("personal");
  const [grantAccess, setGrantAccess] = useState(false);

  const [deptSearch] = useState("");
  const { data: departments } = useDepartmentSearch(deptSearch);
  const { data: rolesData } = useRoleList({ isActive: true, pageSize: 100 });
  const availableRoles = rolesData?.data ?? [];

  const isCreateMode = mode === "create";

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProvisionStaffRequest>({
    resolver: zodResolver(provisionStaffRequestSchema) as any,
    defaultValues: buildDefaultValues(initialData, isCreateMode),
  });

  const category = watch("category");
  const selectedRoleIds = watch("roleIds") ?? [];
  const isClinicalStaff = CLINICAL_CATEGORIES.includes(category ?? "");

  // Track which tabs have errors
  const personalErrors = !!(
    errors.firstName ||
    errors.lastName ||
    errors.phone ||
    errors.email ||
    errors.pincode ||
    errors.aadhaarNumber ||
    errors.panNumber
  );

  const employmentErrors = !!(
    errors.category ||
    errors.employmentType ||
    errors.designation ||
    errors.joiningDate
  );

  const emergencyErrors = !!(
    errors.emergencyContactName ||
    errors.emergencyContactPhone ||
    errors.emergencyContactRelation
  );

  const accessErrors = !!(errors.roleIds || errors.email);

  const handleToggleAccess = (checked: boolean) => {
    setGrantAccess(checked);
    setValue("grantSystemAccess", checked);
    if (!checked) {
      setValue("roleIds", []);
    }
  };

  const handleRoleToggle = (roleId: string, checked: boolean) => {
    const updated = checked
      ? [...selectedRoleIds, roleId]
      : selectedRoleIds.filter((rid) => rid !== roleId);
    setValue("roleIds", updated, { shouldValidate: true });
  };

  const onSubmit = async (data: ProvisionStaffRequest) => {
    console.log("Form submitted with data:", data);
    setSubmitError(null);
    setSubmitSuccess(false);
    try {
      const url = isCreateMode
        ? CREATE_ENDPOINT
        : `${EDIT_ENDPOINT_PREFIX}/${id}`;
      const method = isCreateMode ? "POST" : "PUT";
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error?.message || "Failed to save");
      setSubmitSuccess(true);
      onSuccess ? onSuccess() : router.push(STAFF_SETTINGS_PATH);
    } catch (error) {
      console.error("Form submission error:", error);
      setSubmitError(
        error instanceof Error ? error.message : "An error occurred",
      );
    }
  };

  const onError = (errors: unknown) => {
    console.error("Form validation errors:", errors);
    setSubmitError("Please fix the validation errors before submitting");
  };

  const handleCancel = () => {
    onCancel ? onCancel() : router.back();
  };

  return (
    <Card className="max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>
          {isCreateMode ? "Add New Staff Member" : "Edit Staff Member"}
        </CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit, onError)}>
        <CardContent className="space-y-6">
          <FormAlerts error={submitError} success={submitSuccess} />

          {Object.keys(errors).length > 0 && (
            <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-md">
              <p className="text-sm font-medium text-destructive mb-2">
                Please fix the following errors:
              </p>
              <ul className="list-disc list-inside text-sm text-destructive space-y-1">
                {Object.entries(errors).map(([field, error]) => (
                  <li key={field}>
                    {field}: {error?.message?.toString() || "Invalid value"}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList
              className={`grid w-full ${isCreateMode ? "grid-cols-5" : "grid-cols-4"}`}
            >
              <TabsTrigger value="personal" className="flex items-center gap-2">
                <User className="h-4 w-4" /> Personal
                {personalErrors && (
                  <span className="ml-1 h-2 w-2 rounded-full bg-destructive" />
                )}
              </TabsTrigger>
              <TabsTrigger
                value="employment"
                className="flex items-center gap-2"
              >
                <Briefcase className="h-4 w-4" /> Employment
                {employmentErrors && (
                  <span className="ml-1 h-2 w-2 rounded-full bg-destructive" />
                )}
              </TabsTrigger>
              <TabsTrigger
                value="professional"
                className="flex items-center gap-2"
              >
                <GraduationCap className="h-4 w-4" /> Professional
              </TabsTrigger>
              <TabsTrigger
                value="emergency"
                className="flex items-center gap-2"
              >
                <Phone className="h-4 w-4" /> Emergency
                {emergencyErrors && (
                  <span className="ml-1 h-2 w-2 rounded-full bg-destructive" />
                )}
              </TabsTrigger>
              {isCreateMode && (
                <TabsTrigger value="access" className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4" /> System Access
                  {accessErrors && (
                    <span className="ml-1 h-2 w-2 rounded-full bg-destructive" />
                  )}
                </TabsTrigger>
              )}
            </TabsList>

            {activeTab === "personal" && (
              <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-md">
                <p className="text-sm text-blue-800">
                  <strong>Required fields:</strong> First Name, Last Name, Phone
                  (in this tab) + Category, Employment Type, Designation,
                  Joining Date (in Employment tab)
                </p>
              </div>
            )}

            <PersonalTab
              register={register}
              errors={errors}
              setValue={setValue}
              initialData={initialData}
              isSubmitting={isSubmitting}
              isActive={activeTab === "personal"}
            />
            <EmploymentTab
              register={register}
              errors={errors}
              setValue={setValue}
              initialData={initialData}
              isSubmitting={isSubmitting}
              isActive={activeTab === "employment"}
              departments={departments}
            />
            <ProfessionalTab
              register={register}
              errors={errors}
              isSubmitting={isSubmitting}
              isActive={activeTab === "professional"}
              isClinicalStaff={isClinicalStaff}
            />
            <EmergencyTab
              register={register}
              errors={errors}
              isSubmitting={isSubmitting}
              isActive={activeTab === "emergency"}
            />
            {isCreateMode && (
              <SystemAccessTab
                grantAccess={grantAccess}
                onToggleAccess={handleToggleAccess}
                errors={errors}
                isSubmitting={isSubmitting}
                isActive={activeTab === "access"}
                availableRoles={availableRoles}
                selectedRoleIds={selectedRoleIds}
                onRoleToggle={handleRoleToggle}
                onSendWelcomeEmailChange={(checked) =>
                  setValue("sendWelcomeEmail", checked)
                }
              />
            )}
          </Tabs>
        </CardContent>

        <CardFooter className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {isCreateMode ? "Create Staff Member" : "Save Changes"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

// =============================================================================
// HELPERS
// =============================================================================

function buildDefaultValues(
  initialData: Partial<StaffMemberResponse> | undefined,
  isCreateMode: boolean,
): Partial<ProvisionStaffRequest> {
  return {
    firstName: initialData?.firstName || "",
    middleName: initialData?.middleName || "",
    lastName: initialData?.lastName || "",
    phone: initialData?.phone || "",
    email: initialData?.email || "",
    address: initialData?.address || "",
    city: initialData?.city || "",
    state: initialData?.state || "",
    pincode: initialData?.pincode || "",
    gender: initialData?.gender as ProvisionStaffRequest["gender"],
    bloodGroup: initialData?.bloodGroup as ProvisionStaffRequest["bloodGroup"],
    category:
      (initialData?.category as ProvisionStaffRequest["category"]) || "admin",
    employmentType:
      (initialData?.employmentType as ProvisionStaffRequest["employmentType"]) ||
      "full_time",
    designation: initialData?.designation || "",
    departmentId: initialData?.departmentId || undefined,
    qualification: initialData?.qualification || "",
    specialization: initialData?.specialization || "",
    registrationNo: initialData?.registrationNo || "",
    experience: initialData?.experience || undefined,
    joiningDate: initialData?.joiningDate
      ? new Date(initialData.joiningDate)
      : new Date(),
    salary: initialData?.salary || undefined,
    emergencyContactName: initialData?.emergencyContactName || "",
    emergencyContactPhone: initialData?.emergencyContactPhone || "",
    emergencyContactRelation: initialData?.emergencyContactRelation || "",
    grantSystemAccess: false,
    roleIds: [],
    sendWelcomeEmail: true,
  };
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

function FormAlerts({
  error,
  success,
}: {
  error: string | null;
  success: boolean;
}) {
  return (
    <>
      {error && (
        <div className="flex items-center gap-2 p-4 bg-destructive/10 border border-destructive/20 rounded-md">
          <AlertCircle className="h-5 w-5 text-destructive" />
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-md">
          <CheckCircle className="h-5 w-5 text-green-600" />
          <p className="text-sm text-green-700">Saved successfully!</p>
        </div>
      )}
    </>
  );
}
