/**
 * Drug Search Component
 * Location: apps/hospital/components/opd/prescription/drug-search.tsx
 *
 * Medication search with provider favorites prioritization.
 * Displays search results with drug schedule badges and default
 * dosage information. Selecting a drug triggers the onSelect callback
 * with pre-filled dosage template data.
 *
 * @module DrugSearch
 */

"use client";

import { useState, useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Badge,
} from "@healthai/ui";
import { Search, Star, Pill } from "lucide-react";
import { useSearchDrugs } from "@/lib/hooks/use-prescription";
import type { DrugSearchResult } from "@/services/opd/prescription";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Placeholder text for the drug search input */
const SEARCH_PLACEHOLDER = "Search medication by name, generic, or brand...";

/** Maximum search results to display */
const MAX_SEARCH_RESULTS = 10;

/** Badge variant mapping for drug schedule classifications */
const SCHEDULE_BADGE_VARIANT: Record<
  string,
  "destructive" | "secondary" | "default"
> = {
  H: "destructive",
  H1: "destructive",
  X: "destructive",
  GENERAL: "secondary",
};

// =============================================================================
// TYPES
// =============================================================================

/** Props for the DrugSearch component */
interface DrugSearchProps {
  /** Provider ID for favorites prioritization */
  providerId: string;
  /** Callback when a drug is selected from search results */
  onSelect: (drug: DrugSearchResult) => void;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Medication search with favorites and drug schedule badges
 *
 * Provides a search input that queries medications by name, generic name,
 * or brand name. Provider favorites appear first in results. Each result
 * shows the drug schedule badge (H/H1/X) and default dosage info.
 *
 * @component
 * @param {DrugSearchProps} props - Component props
 * @param {string} props.providerId - Provider ID for favorites
 * @param {Function} props.onSelect - Callback with selected DrugSearchResult
 *
 * @example
 * ```tsx
 * <DrugSearch
 *   providerId="doc_123"
 *   onSelect={(drug) => addMedication(drug)}
 * />
 * ```
 */
export function DrugSearch({
  providerId,
  onSelect,
}: DrugSearchProps): React.ReactNode {
  const [query, setQuery] = useState("");
  const { data: searchResults, isLoading } = useSearchDrugs(query, providerId);

  const handleSelect = useCallback(
    (drug: DrugSearchResult) => {
      onSelect(drug);
      setQuery("");
    },
    [onSelect],
  );

  const displayResults = (searchResults ?? []).slice(0, MAX_SEARCH_RESULTS);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Pill className="h-5 w-5" />
          Add Medication
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={SEARCH_PLACEHOLDER}
            className="pl-9"
          />
        </div>
        {isLoading && (
          <p className="text-xs text-muted-foreground">Searching...</p>
        )}
        {displayResults.length > 0 && (
          <DrugResultsList results={displayResults} onSelect={handleSelect} />
        )}
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/** Props for the DrugResultsList component */
interface DrugResultsListProps {
  /** Search results to display */
  results: DrugSearchResult[];
  /** Callback when a result is selected */
  onSelect: (drug: DrugSearchResult) => void;
}

/**
 * Scrollable list of drug search results
 *
 * @component
 * @param {DrugResultsListProps} props - Component props
 */
function DrugResultsList({
  results,
  onSelect,
}: DrugResultsListProps): React.ReactNode {
  return (
    <div className="max-h-56 overflow-y-auto space-y-1 border rounded-md p-1">
      {results.map((drug) => (
        <DrugResultItem key={drug.id} drug={drug} onSelect={onSelect} />
      ))}
    </div>
  );
}

/** Props for the DrugResultItem component */
interface DrugResultItemProps {
  /** Drug search result to display */
  drug: DrugSearchResult;
  /** Callback when this result is selected */
  onSelect: (drug: DrugSearchResult) => void;
}

/**
 * Individual drug search result with favorite star and schedule badge
 *
 * @component
 * @param {DrugResultItemProps} props - Component props
 */
function DrugResultItem({
  drug,
  onSelect,
}: DrugResultItemProps): React.ReactNode {
  return (
    <button
      type="button"
      onClick={() => onSelect(drug)}
      className="w-full text-left px-3 py-2 rounded-sm hover:bg-accent transition-colors"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          {drug.isFavorite && (
            <Star className="h-3.5 w-3.5 text-yellow-500 fill-yellow-500 shrink-0" />
          )}
          <span className="text-sm font-medium truncate">
            {drug.medicationName}
          </span>
        </div>
        <ScheduleBadge schedule={drug.drugSchedule} />
      </div>
      <DrugSubtext drug={drug} />
    </button>
  );
}

/** Props for the ScheduleBadge component */
interface ScheduleBadgeProps {
  /** Drug schedule classification (H, H1, X, GENERAL, or null) */
  schedule: string | null;
}

/**
 * Drug schedule classification badge (H/H1/X)
 *
 * @component
 * @param {ScheduleBadgeProps} props - Component props
 */
function ScheduleBadge({ schedule }: ScheduleBadgeProps): React.ReactNode {
  if (!schedule || schedule === "GENERAL") return null;

  const variant = SCHEDULE_BADGE_VARIANT[schedule] ?? "secondary";

  return (
    <Badge variant={variant} className="text-[10px] px-1.5 shrink-0">
      Sch. {schedule}
    </Badge>
  );
}

/** Props for the DrugSubtext component */
interface DrugSubtextProps {
  /** Drug search result for subtext display */
  drug: DrugSearchResult;
}

/**
 * Subtext line showing generic name, dosage form, and default dosage
 *
 * @component
 * @param {DrugSubtextProps} props - Component props
 */
function DrugSubtext({ drug }: DrugSubtextProps): React.ReactNode {
  const parts: string[] = [];
  if (drug.genericName) parts.push(drug.genericName);
  if (drug.dosageForm) parts.push(drug.dosageForm);
  if (drug.defaultDosage) parts.push(drug.defaultDosage);

  if (parts.length === 0) return null;

  return (
    <p className="text-xs text-muted-foreground mt-0.5 truncate">
      {parts.join(" · ")}
    </p>
  );
}
