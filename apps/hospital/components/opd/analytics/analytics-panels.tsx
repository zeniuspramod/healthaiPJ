/**
 * Analytics Panel Sub-Components
 * Location: apps/hospital/components/opd/analytics/analytics-panels.tsx
 *
 * Reusable panel components for the analytics dashboard: summary metric
 * cards, department distribution table, and provider utilization table.
 * Extracted from analytics-dashboard.tsx for file size compliance.
 *
 * @module AnalyticsPanels
 *
 * Requirements: 11.1, 11.4, 11.5
 */

"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui";
import {
  Activity,
  Users,
  Clock,
  Stethoscope,
  Building2,
  IndianRupee,
} from "lucide-react";
import type {
  AnalyticsResponse,
  DepartmentDistributionItem,
  ProviderUtilizationItem,
} from "@/services/opd/analytics";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Placeholder for null metric values */
const NULL_PLACEHOLDER = "—";

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Formats a number as Indian Rupee currency (₹1,00,000)
 *
 * @param amount - Amount in rupees
 * @returns Formatted currency string
 *
 * @example
 * ```typescript
 * formatINR(150000) // "₹1,50,000"
 * ```
 */
function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Formats a nullable number with a unit suffix, or returns placeholder
 *
 * @param value - Numeric value or null
 * @param unit - Unit suffix (e.g., "min", "%")
 * @returns Formatted string or placeholder
 */
function formatMetric(value: number | null, unit: string): string {
  if (value === null) return NULL_PLACEHOLDER;
  return `${value} ${unit}`;
}

// =============================================================================
// SUMMARY CARDS
// =============================================================================

/**
 * Single summary metric card with icon, label, and value
 *
 * @component
 * @param props - Card props
 * @param props.icon - Lucide icon component
 * @param props.label - Metric label
 * @param props.value - Formatted metric value string
 *
 * @example
 * ```tsx
 * <SummaryCard icon={Users} label="Total Patients" value="150" />
 * ```
 */
function SummaryCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}): React.ReactNode {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <div className="rounded-lg bg-primary/10 p-2">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-lg font-bold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Row of summary metric cards for total patients, avg wait, avg consultation, revenue
 *
 * @component
 * @param props - Summary row props
 * @param props.data - Full analytics response
 *
 * @example
 * ```tsx
 * <SummaryRow data={analyticsData} />
 * ```
 */
export function SummaryRow({
  data,
}: {
  data: AnalyticsResponse;
}): React.ReactNode {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <SummaryCard
        icon={Users}
        label="Total Patients"
        value={String(data.summary.totalPatients)}
      />
      <SummaryCard
        icon={Clock}
        label="Avg Wait Time"
        value={formatMetric(data.summary.avgWaitMinutes, "min")}
      />
      <SummaryCard
        icon={Stethoscope}
        label="Avg Consultation"
        value={formatMetric(data.summary.avgConsultationMinutes, "min")}
      />
      <SummaryCard
        icon={IndianRupee}
        label="Total Revenue"
        value={formatINR(data.revenue.total)}
      />
    </div>
  );
}

// =============================================================================
// DEPARTMENT DISTRIBUTION
// =============================================================================

/**
 * Department distribution table showing patient counts per department
 *
 * @component
 * @param props - Table props
 * @param props.items - Department distribution data
 *
 * @example
 * ```tsx
 * <DepartmentTable items={data.departmentDistribution} />
 * ```
 */
export function DepartmentTable({
  items,
}: {
  items: DepartmentDistributionItem[];
}): React.ReactNode {
  if (items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No department data available.
      </p>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Building2 className="h-4 w-4" />
          Department Distribution
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {items.map((dept) => (
            <div
              key={dept.departmentId}
              className="flex items-center justify-between rounded border px-3 py-2"
            >
              <span className="text-sm">{dept.departmentName}</span>
              <span className="text-sm font-medium">
                {dept.patientCount} patients
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// =============================================================================
// PROVIDER UTILIZATION
// =============================================================================

/**
 * Provider utilization table showing patient count, avg duration, and utilization %
 *
 * @component
 * @param props - Table props
 * @param props.items - Provider utilization data
 *
 * @example
 * ```tsx
 * <ProviderTable items={data.providerUtilization} />
 * ```
 */
export function ProviderTable({
  items,
}: {
  items: ProviderUtilizationItem[];
}): React.ReactNode {
  if (items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No provider data available.
      </p>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Activity className="h-4 w-4" />
          Provider Utilization
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {items.map((provider) => (
            <div
              key={provider.providerId}
              className="flex items-center justify-between rounded border px-3 py-2"
            >
              <div>
                <p className="text-sm font-medium">{provider.providerName}</p>
                <p className="text-xs text-muted-foreground">
                  {provider.patientCount} patients ·{" "}
                  {formatMetric(provider.avgConsultationMinutes, "min avg")}
                </p>
              </div>
              <span className="text-sm font-medium">
                {formatMetric(provider.utilizationPercent, "%")}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
