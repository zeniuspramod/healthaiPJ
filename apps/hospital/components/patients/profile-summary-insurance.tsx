/**
 * Profile Summary: Insurance Policies Card
 * Location: apps/hospital/components/patients/profile-summary-insurance.tsx
 *
 * Displays all linked insurance policies ordered by priority.
 * Shows expiry warnings for policies nearing expiration (within 30 days).
 * Formats currency in INR using Indian number system.
 *
 * @module ProfileSummaryInsurance
 */

"use client";

import { Card, CardContent, CardHeader, CardTitle, Badge } from "@healthai/ui";
import { ShieldCheck, AlertTriangle, Calendar } from "lucide-react";
import type { InsurancePolicySummary } from "@/services/patient-profile/profile.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

/** INR currency formatter using Indian number system */
const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** Date formatter for policy dates */
const DATE_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

// =============================================================================
// TYPES
// =============================================================================

interface InsuranceCardProps {
  policies: InsurancePolicySummary[];
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Insurance policies card with expiry warnings and coverage details
 *
 * @component
 * @param {InsuranceCardProps} props - Array of insurance policy summaries
 *
 * @example
 * ```tsx
 * <InsuranceCard policies={profileSummary.insurancePolicies} />
 * ```
 */
export function InsuranceCard({ policies }: InsuranceCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-muted-foreground" />
          <CardTitle className="text-base">Insurance Policies</CardTitle>
          {policies.length > 0 && (
            <Badge variant="secondary" className="ml-auto">
              {policies.length}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {policies.length === 0 ? (
          <EmptyInsurance />
        ) : (
          <div className="space-y-3">
            {policies.map((policy) => (
              <PolicyRow key={policy.id} policy={policy} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Single insurance policy row with coverage and expiry info
 *
 * @component
 * @param props - Insurance policy summary data
 */
function PolicyRow({ policy }: { policy: InsurancePolicySummary }) {
  return (
    <div className="flex items-start justify-between p-3 rounded-md border">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{policy.insuranceCompany}</span>
          <PolicyStatusBadge
            isActive={policy.isActive}
            isExpiringSoon={policy.isExpiringSoon}
          />
        </div>
        <p className="text-xs text-muted-foreground font-mono">
          {policy.policyNumber}
        </p>
        <PolicyDates
          startDate={policy.policyStartDate}
          endDate={policy.policyEndDate}
          daysUntilExpiry={policy.daysUntilExpiry}
        />
      </div>
      <PolicyCoverage
        sumInsured={policy.sumInsured}
        sumAvailable={policy.sumAvailable}
      />
    </div>
  );
}

/**
 * Status badge showing active/expired/expiring-soon state
 *
 * @component
 * @param props - Policy active and expiry flags
 */
function PolicyStatusBadge({
  isActive,
  isExpiringSoon,
}: {
  isActive: boolean;
  isExpiringSoon: boolean;
}) {
  if (!isActive) {
    return (
      <Badge variant="secondary" className="text-[10px]">
        Expired
      </Badge>
    );
  }
  if (isExpiringSoon) {
    return (
      <Badge
        variant="secondary"
        className="text-[10px] bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300"
      >
        <AlertTriangle className="h-3 w-3 mr-1" />
        Expiring Soon
      </Badge>
    );
  }
  return (
    <Badge
      variant="secondary"
      className="text-[10px] bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300"
    >
      Active
    </Badge>
  );
}

/**
 * Policy validity date range display
 *
 * @component
 * @param props - Start date, end date, and days until expiry
 */
function PolicyDates({
  startDate,
  endDate,
  daysUntilExpiry,
}: {
  startDate: Date;
  endDate: Date;
  daysUntilExpiry: number | null;
}) {
  return (
    <div className="flex items-center gap-1 text-xs text-muted-foreground">
      <Calendar className="h-3 w-3" />
      <span>
        {DATE_FORMATTER.format(new Date(startDate))} —{" "}
        {DATE_FORMATTER.format(new Date(endDate))}
      </span>
      {daysUntilExpiry != null &&
        daysUntilExpiry > 0 &&
        daysUntilExpiry <= 30 && (
          <span className="text-yellow-600 dark:text-yellow-400 font-medium ml-1">
            ({daysUntilExpiry}d left)
          </span>
        )}
    </div>
  );
}

/**
 * Coverage amount display (sum insured and available balance)
 *
 * @component
 * @param props - Sum insured and available balance amounts
 */
function PolicyCoverage({
  sumInsured,
  sumAvailable,
}: {
  sumInsured: number;
  sumAvailable: number;
}) {
  return (
    <div className="text-right space-y-1">
      <p className="text-sm font-medium">
        {INR_FORMATTER.format(sumAvailable)}
      </p>
      <p className="text-xs text-muted-foreground">
        of {INR_FORMATTER.format(sumInsured)}
      </p>
    </div>
  );
}

/**
 * Empty state when no insurance policies are linked
 *
 * @component
 */
function EmptyInsurance() {
  return (
    <p className="text-sm text-muted-foreground text-center py-4">
      No insurance policies linked to this patient.
    </p>
  );
}
