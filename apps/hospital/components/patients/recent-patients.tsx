/**
 * Recent Patients Component
 * Location: apps/hospital/components/patients/recent-patients.tsx
 *
 * Displays recently updated patients sorted by updatedAt descending.
 * Reuses the usePatients hook with pre-configured sorting.
 *
 * @module RecentPatients
 */

"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Button,
  Skeleton,
  Badge,
} from "@healthai/ui";
import { Clock, AlertCircle, RefreshCw, Users } from "lucide-react";
import { usePatients } from "@/lib/hooks/use-patients";
import type { PatientResponse } from "@/services/patients";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Number of recent patients to display */
const RECENT_PAGE_SIZE = 20;

/** Type badge variant mapping */
const TYPE_VARIANTS: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  vip: "destructive",
  staff: "outline",
  government: "secondary",
};

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Recent patients list sorted by last update time
 *
 * @component
 * @example
 * ```tsx
 * <RecentPatients />
 * ```
 */
export function RecentPatients() {
  const router = useRouter();

  const { data, error, isLoading, mutate } = usePatients({
    pageSize: RECENT_PAGE_SIZE,
    sortBy: "updatedAt",
    sortOrder: "desc",
  });

  const handleRowClick = useCallback(
    (id: string) => router.push(`/dashboard/patients/${id}`),
    [router],
  );

  if (isLoading) return <RecentPatientsSkeleton />;

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <p className="text-sm text-muted-foreground">
            Failed to load recent patients
          </p>
          <Button onClick={() => mutate()} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" /> Try Again
          </Button>
        </CardContent>
      </Card>
    );
  }

  const items = data?.data ?? [];

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-muted-foreground" />
            <CardTitle>Recent Patients</CardTitle>
          </div>
          <Button onClick={() => mutate()} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <RecentEmptyState />
        ) : (
          <RecentTable items={items} onRowClick={handleRowClick} />
        )}
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Recent patients data table
 *
 * @component
 * @param props - Patient items and row click handler
 */
function RecentTable({
  items,
  onRowClick,
}: {
  items: PatientResponse[];
  onRowClick: (id: string) => void;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Reg. No.</TableHead>
          <TableHead>Name</TableHead>
          <TableHead>Phone</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Last Updated</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((patient) => (
          <TableRow
            key={patient.id}
            className="cursor-pointer hover:bg-muted/50"
            onClick={() => onRowClick(patient.id)}
          >
            <TableCell className="font-mono text-sm">
              {patient.registrationNumber ?? "-"}
            </TableCell>
            <TableCell className="font-medium">
              {patient.firstName} {patient.lastName}
            </TableCell>
            <TableCell>+91 {patient.phone}</TableCell>
            <TableCell>
              <Badge
                variant={TYPE_VARIANTS[patient.patientType] ?? "default"}
                className="text-xs capitalize"
              >
                {patient.patientType}
              </Badge>
            </TableCell>
            <TableCell>
              <Badge
                variant={patient.status === "ACTIVE" ? "default" : "secondary"}
              >
                {patient.status}
              </Badge>
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">
              {formatRelativeTime(patient.updatedAt)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/**
 * Empty state when no recent patients exist
 *
 * @component
 */
function RecentEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center p-8">
      <Users className="h-12 w-12 text-muted-foreground mb-4" />
      <p className="text-sm text-muted-foreground">
        No recent patient activity
      </p>
    </div>
  );
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Formats a date as a relative time (e.g. "2 hours ago")
 *
 * @param dateInput - Date object or ISO date string
 * @returns Human-readable relative time string
 */
function formatRelativeTime(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60_000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// =============================================================================
// SKELETON
// =============================================================================

/**
 * Loading skeleton for the recent patients page
 *
 * @component
 */
export function RecentPatientsSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-9 w-9" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
