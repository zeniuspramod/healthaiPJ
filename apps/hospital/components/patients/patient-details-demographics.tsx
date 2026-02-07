/**
 * Patient Details: Demographics Card
 * Location: apps/hospital/components/patients/patient-details-demographics.tsx
 *
 * Displays patient demographic information including name, DOB, gender,
 * phone, address, and identity documents. Shows contextual validation
 * warnings when data is missing for specific workflows.
 *
 * @module PatientDetailsDemographics
 */

"use client";

import { Card, CardContent, CardHeader, CardTitle, Badge } from "@healthai/ui";
import { User, Phone, MapPin, Shield, AlertTriangle } from "lucide-react";
import type { PatientResponse } from "@/services/patients";
import type { ContextualWarning } from "@/services/patients";

// =============================================================================
// TYPES
// =============================================================================

interface DemographicsCardProps {
  patient: PatientResponse;
  warnings?: ContextualWarning[];
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Demographics card showing patient personal information
 *
 * Displays name, DOB, gender, phone, address, and identity docs.
 * Shows contextual warnings for missing workflow-critical data.
 *
 * @component
 * @param {DemographicsCardProps} props - Patient data and optional warnings
 *
 * @example
 * ```tsx
 * <DemographicsCard patient={patientData} warnings={warningsList} />
 * ```
 */
export function DemographicsCard({ patient, warnings }: DemographicsCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-muted-foreground" />
            <CardTitle className="text-base">Demographics</CardTitle>
          </div>
          <div className="flex gap-2">
            <Badge variant="outline" className="capitalize">
              {patient.patientType}
            </Badge>
            <Badge
              variant={patient.status === "ACTIVE" ? "default" : "secondary"}
            >
              {patient.status}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <WarningBanner warnings={warnings} />
        <IdentityRow patient={patient} />
        <ContactRow patient={patient} />
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Displays contextual validation warnings as a banner
 *
 * @component
 * @param props - Array of contextual warnings
 */
function WarningBanner({ warnings }: { warnings?: ContextualWarning[] }) {
  if (!warnings?.length) return null;

  return (
    <div className="space-y-2">
      {warnings.map((w, i) => (
        <div
          key={i}
          className={`flex items-start gap-2 p-3 rounded-md text-sm ${
            w.severity === "blocking"
              ? "bg-destructive/10 border border-destructive/20 text-destructive"
              : "bg-yellow-50 border border-yellow-200 text-yellow-800 dark:bg-yellow-950/20 dark:text-yellow-300"
          }`}
        >
          <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <div>
            <p>{w.message}</p>
            {w.missingFields.length > 0 && (
              <p className="text-xs mt-1 opacity-75">
                Missing: {w.missingFields.join(", ")}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Identity and personal info row (name, DOB, gender, reg number, Aadhaar)
 *
 * @component
 * @param props - Patient data
 */
function IdentityRow({ patient }: { patient: PatientResponse }) {
  const dob = new Date(patient.dateOfBirth).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      <InfoField icon={<User className="h-4 w-4" />} label="Full Name">
        {patient.firstName} {patient.middleName ?? ""} {patient.lastName}
      </InfoField>
      <InfoField label="Date of Birth">{dob}</InfoField>
      <InfoField label="Gender" className="capitalize">
        {patient.gender}
      </InfoField>
      <InfoField label="Registration No." className="font-mono">
        {patient.registrationNumber ?? "Not assigned"}
      </InfoField>
      <InfoField icon={<Shield className="h-4 w-4" />} label="Aadhaar">
        {patient.aadhaarMasked ?? "Not provided"}
      </InfoField>
    </div>
  );
}

/**
 * Contact information row (phone, WhatsApp)
 *
 * @component
 * @param props - Patient data
 */
function ContactRow({ patient }: { patient: PatientResponse }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-2 border-t">
      <InfoField icon={<Phone className="h-4 w-4" />} label="Phone">
        +91 {patient.phone}
      </InfoField>
      <InfoField label="WhatsApp">
        {patient.allowWhatsApp ? (
          <span className="text-green-600">
            +91 {patient.whatsappNumber ?? patient.phone}
          </span>
        ) : (
          <span className="text-muted-foreground">Disabled</span>
        )}
      </InfoField>
      <InfoField icon={<MapPin className="h-4 w-4" />} label="Address">
        <span className="text-muted-foreground text-xs">View in profile</span>
      </InfoField>
    </div>
  );
}

/**
 * Reusable labeled info field with optional icon
 *
 * @component
 * @param props - Label, optional icon, className, and children content
 */
function InfoField({
  label,
  icon,
  className,
  children,
}: {
  label: string;
  icon?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1 text-xs text-muted-foreground">
        {icon}
        <span>{label}</span>
      </div>
      <p className={`text-sm ${className ?? ""}`}>{children}</p>
    </div>
  );
}
