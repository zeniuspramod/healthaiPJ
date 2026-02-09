/**
 * Patient List Component
 * Location: apps/hospital/components/patients/patient-list.tsx
 *
 * Displays a paginated, searchable, filterable list of patients.
 * Follows the same pattern as department-list.tsx.
 * Shows profile completeness indicators and patient type badges.
 *
 * @module PatientList
 */

"use client";

import { useState, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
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
  Input,
  Skeleton,
  Badge,
  Progress,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
import {
  Search,
  Plus,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Users,
} from "lucide-react";
import { usePatients } from "@/lib/hooks/use-patients";
import { useDebounce } from "@/lib/hooks/use-debounce";
import type { PatientResponse } from "@/services/patients";
import { PATIENT_TYPE_OPTIONS } from "./registration-types";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Default page size for the patient list */
const PAGE_SIZE = 20;

/** Patient type badge variant mapping */
const TYPE_VARIANTS: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  vip: "destructive",
  staff: "outline",
  government: "secondary",
};

// =============================================================================
// TYPES
// =============================================================================

interface PatientListProps {
  initialPage?: number;
  initialSearch?: string;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Paginated patient list with search, filtering, and completeness indicators
 *
 * @component
 * @param {PatientListProps} props - Initial page and search values
 *
 * @example
 * ```tsx
 * <PatientList initialPage={1} />
 * ```
 */
export function PatientList({
  initialPage = 1,
  initialSearch = "",
}: PatientListProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [search, setSearch] = useState(initialSearch);
  const [page, setPage] = useState(initialPage);
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const debouncedSearch = useDebounce(search, 300);

  const { data, error, isLoading, mutate } = usePatients({
    page,
    pageSize: PAGE_SIZE,
    search: debouncedSearch || undefined,
    patientType: typeFilter === "all" ? undefined : typeFilter,
    status: statusFilter === "all" ? undefined : statusFilter,
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const handleRowClick = useCallback(
    (id: string) => {
      router.push(`${pathname}/${id}`);
    },
    [router, pathname],
  );

  const handleAddNew = useCallback(() => {
    router.push(`${pathname}/new`);
  }, [router, pathname]);

  if (isLoading) return <PatientListSkeleton />;

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <p className="text-sm text-muted-foreground">
            Failed to load patients
          </p>
          <Button onClick={() => mutate()} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" /> Try Again
          </Button>
        </CardContent>
      </Card>
    );
  }

  const items = data?.data ?? [];
  const pagination = data?.pagination ?? {
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrevious: false,
  };

  return (
    <Card>
      <ListHeader
        search={search}
        typeFilter={typeFilter}
        statusFilter={statusFilter}
        onSearchChange={handleSearchChange}
        onTypeFilterChange={setTypeFilter}
        onStatusFilterChange={setStatusFilter}
        onRefresh={() => mutate()}
        onAddNew={handleAddNew}
      />
      <CardContent>
        {items.length === 0 ? (
          <EmptyState onAddNew={handleAddNew} />
        ) : (
          <>
            <PatientTable items={items} onRowClick={handleRowClick} />
            <ListPagination
              page={page}
              pageSize={PAGE_SIZE}
              total={pagination.total}
              totalPages={pagination.totalPages}
              hasNext={pagination.hasNext}
              hasPrevious={pagination.hasPrevious}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * List header with search, filters, and action buttons
 *
 * @component
 */
function ListHeader({
  search,
  typeFilter,
  statusFilter,
  onSearchChange,
  onTypeFilterChange,
  onStatusFilterChange,
  onRefresh,
  onAddNew,
}: {
  search: string;
  typeFilter: string;
  statusFilter: string;
  onSearchChange: (v: string) => void;
  onTypeFilterChange: (v: string) => void;
  onStatusFilterChange: (v: string) => void;
  onRefresh: () => void;
  onAddNew: () => void;
}) {
  return (
    <CardHeader>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-muted-foreground" />
          <CardTitle>Patients</CardTitle>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={onRefresh} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button onClick={onAddNew} size="sm">
            <Plus className="h-4 w-4 mr-2" /> Register Patient
          </Button>
        </div>
      </div>
      <div className="flex items-center gap-4 mt-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, phone, or registration number..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={typeFilter} onValueChange={onTypeFilterChange}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {PATIENT_TYPE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={onStatusFilterChange}>
          <SelectTrigger className="w-[130px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="ACTIVE">Active</SelectItem>
            <SelectItem value="INACTIVE">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </CardHeader>
  );
}

/**
 * Patient data table with completeness indicators
 *
 * @component
 * @param props - Patient items and row click handler
 */
function PatientTable({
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
          <TableHead>Gender</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Completeness</TableHead>
          <TableHead>Status</TableHead>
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
            <TableCell className="capitalize">{patient.gender}</TableCell>
            <TableCell>
              <Badge
                variant={TYPE_VARIANTS[patient.patientType] ?? "default"}
                className="text-xs capitalize"
              >
                {patient.patientType}
              </Badge>
            </TableCell>
            <TableCell>
              <CompletenessIndicator
                completeness={patient.profileCompleteness}
              />
            </TableCell>
            <TableCell>
              <Badge
                variant={patient.status === "ACTIVE" ? "default" : "secondary"}
              >
                {patient.status}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/**
 * Compact profile completeness indicator showing OPD percentage
 *
 * @component
 * @param props - Profile completeness record by workflow
 */
function CompletenessIndicator({
  completeness,
}: {
  completeness: Record<string, number>;
}) {
  // Show OPD completeness as the primary indicator
  const opdPct = completeness?.opd ?? 0;

  return (
    <div className="flex items-center gap-2 min-w-[100px]">
      <Progress value={opdPct} className="h-2 flex-1" />
      <span className="text-xs text-muted-foreground w-8 text-right">
        {opdPct}%
      </span>
    </div>
  );
}

/**
 * Empty state when no patients are found
 *
 * @component
 * @param props - Add new patient handler
 */
function EmptyState({ onAddNew }: { onAddNew: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center p-8">
      <Users className="h-12 w-12 text-muted-foreground mb-4" />
      <p className="text-sm text-muted-foreground">No patients found</p>
      <Button onClick={onAddNew} variant="outline" size="sm" className="mt-4">
        <Plus className="h-4 w-4 mr-2" /> Register First Patient
      </Button>
    </div>
  );
}

/**
 * Pagination controls for the patient list
 *
 * @component
 */
function ListPagination({
  page,
  pageSize,
  total,
  totalPages,
  hasNext,
  hasPrevious,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
  onPageChange: (p: number) => void;
}) {
  return (
    <div className="flex items-center justify-between mt-4">
      <p className="text-sm text-muted-foreground">
        Showing {(page - 1) * pageSize + 1} to{" "}
        {Math.min(page * pageSize, total)} of {total}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={!hasPrevious}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-sm">
          Page {page} of {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={!hasNext}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// =============================================================================
// SKELETON
// =============================================================================

/**
 * Loading skeleton for the patient list
 *
 * @component
 */
export function PatientListSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-24" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-9" />
            <Skeleton className="h-9 w-36" />
          </div>
        </div>
        <div className="flex items-center gap-4 mt-4">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 w-[140px]" />
          <Skeleton className="h-10 w-[130px]" />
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
