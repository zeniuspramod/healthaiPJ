/**
 * Patient Advanced Search Component
 * Location: apps/hospital/components/patients/patient-advanced-search.tsx
 *
 * Multi-criteria search for patients by phone, name, Aadhaar,
 * or registration number. Uses the /api/v1/patients/search endpoint.
 *
 * @module PatientAdvancedSearch
 */

"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Input,
  Skeleton,
  Badge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
import { Search, AlertCircle, Users, RefreshCw } from "lucide-react";
import { usePatients } from "@/lib/hooks/use-patients";
import type { PatientResponse } from "@/services/patients";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Search criteria options */
const SEARCH_CRITERIA = [
  { value: "name", label: "Name" },
  { value: "phone", label: "Phone Number" },
  { value: "registrationNumber", label: "Registration No." },
] as const;

/** Default search page size */
const PAGE_SIZE = 20;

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
// TYPES
// =============================================================================

type SearchCriterion = (typeof SEARCH_CRITERIA)[number]["value"];

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Advanced patient search with multiple criteria and result display
 *
 * @component
 * @example
 * ```tsx
 * <PatientAdvancedSearch />
 * ```
 */
export function PatientAdvancedSearch() {
  const router = useRouter();
  const [criterion, setCriterion] = useState<SearchCriterion>("name");
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [searchParams, setSearchParams] = useState<Record<string, string>>({});

  const { data, error, isLoading, mutate } = usePatients(
    submitted ? { ...searchParams, pageSize: PAGE_SIZE } : {},
    { revalidateOnFocus: false },
  );

  const handleSearch = useCallback(() => {
    if (!query.trim()) return;
    const params: Record<string, string> = {};
    if (criterion === "phone") params.phone = query.trim();
    else if (criterion === "registrationNumber") params.search = query.trim();
    else params.search = query.trim();
    setSearchParams(params);
    setSubmitted(true);
  }, [criterion, query]);

  const handleRowClick = useCallback(
    (id: string) => router.push(`/dashboard/patients/${id}`),
    [router],
  );

  return (
    <div className="space-y-6">
      <SearchForm
        criterion={criterion}
        query={query}
        isLoading={isLoading}
        onCriterionChange={setCriterion}
        onQueryChange={setQuery}
        onSearch={handleSearch}
      />
      {submitted && (
        <SearchResults
          items={data?.data ?? []}
          error={error}
          isLoading={isLoading}
          onRowClick={handleRowClick}
          onRetry={() => mutate()}
        />
      )}
    </div>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Search form with criteria selector and input
 *
 * @component
 * @param props - Search form state and handlers
 */
function SearchForm({
  criterion,
  query,
  isLoading,
  onCriterionChange,
  onQueryChange,
  onSearch,
}: {
  criterion: SearchCriterion;
  query: string;
  isLoading: boolean;
  onCriterionChange: (v: SearchCriterion) => void;
  onQueryChange: (v: string) => void;
  onSearch: () => void;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Search className="h-5 w-5 text-muted-foreground" />
          <CardTitle>Advanced Patient Search</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <form
          className="flex items-end gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSearch();
          }}
        >
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Search By</label>
            <Select
              value={criterion}
              onValueChange={(v) => onCriterionChange(v as SearchCriterion)}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SEARCH_CRITERIA.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex-1 space-y-1.5">
            <label className="text-sm font-medium">
              {criterion === "phone"
                ? "Phone Number"
                : criterion === "registrationNumber"
                  ? "Registration Number"
                  : "Patient Name"}
            </label>
            <Input
              placeholder={
                criterion === "phone"
                  ? "Enter 10-digit phone number..."
                  : criterion === "registrationNumber"
                    ? "Enter registration number (e.g. REG-...)..."
                    : "Enter patient name..."
              }
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={isLoading || !query.trim()}>
            <Search className="h-4 w-4 mr-2" />
            Search
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

/**
 * Search results table with error and empty states
 *
 * @component
 * @param props - Result items, error state, and handlers
 */
function SearchResults({
  items,
  error,
  isLoading,
  onRowClick,
  onRetry,
}: {
  items: PatientResponse[];
  error: Error | undefined;
  isLoading: boolean;
  onRowClick: (id: string) => void;
  onRetry: () => void;
}) {
  if (isLoading) return <PatientSearchSkeleton />;

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <p className="text-sm text-muted-foreground">Search failed</p>
          <Button onClick={onRetry} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" /> Try Again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8">
          <Users className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-sm text-muted-foreground">
            No patients found matching your criteria
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {items.length} result{items.length !== 1 ? "s" : ""} found
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Reg. No.</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Gender</TableHead>
              <TableHead>Type</TableHead>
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
                  <Badge
                    variant={
                      patient.status === "ACTIVE" ? "default" : "secondary"
                    }
                  >
                    {patient.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SKELETON
// =============================================================================

/**
 * Loading skeleton for the advanced search page
 *
 * @component
 */
export function PatientSearchSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-6 w-48" />
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
