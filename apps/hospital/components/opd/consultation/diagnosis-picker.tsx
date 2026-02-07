/**
 * Diagnosis Picker
 * Location: apps/hospital/components/opd/consultation/diagnosis-picker.tsx
 *
 * ICD-10 diagnosis search with provider favorites, add diagnosis form
 * with type/severity selection, and current diagnoses list. Uses
 * useSearchIcd10 and useAddDiagnosis hooks.
 *
 * @module DiagnosisPicker
 */

"use client";

import { useState, useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Button,
  Badge,
} from "@healthai/ui";
import { Search, Plus, Star, Stethoscope } from "lucide-react";
import { useSearchIcd10 } from "@/lib/hooks/use-clinical-templates";
import { useAddDiagnosis } from "@/lib/hooks/use-consultation";
import type {
  Icd10SearchResult,
  DiagnosisResponse,
} from "@/services/opd/consultation";
import {
  DiagnosisAddForm,
  DiagnosisList,
  SearchResultItem,
} from "./diagnosis-picker-parts";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Placeholder text for the ICD-10 search input */
const SEARCH_PLACEHOLDER = "Search ICD-10 codes or diagnosis name...";

/** Maximum search results to display */
const MAX_SEARCH_RESULTS = 10;

// =============================================================================
// TYPES
// =============================================================================

/** Props for the DiagnosisPicker component */
interface DiagnosisPickerProps {
  /** Appointment ID for adding diagnoses */
  appointmentId: string;
  /** Provider ID for favorites prioritization */
  providerId: string;
  /** Current diagnoses already added to the consultation */
  diagnoses: DiagnosisResponse[];
  /** Callback after a diagnosis is successfully added */
  onDiagnosisAdded?: () => void;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * ICD-10 diagnosis picker with search, favorites, and add form
 *
 * Provides a search input that queries ICD-10 codes with provider
 * favorites appearing first. Each result has an "Add" button that
 * opens a mini-form for selecting diagnosis type and severity.
 * Shows the current diagnoses list with type badges.
 *
 * @component
 * @param {DiagnosisPickerProps} props - Component props
 * @param {string} props.appointmentId - Appointment ID for mutations
 * @param {string} props.providerId - Provider ID for favorites
 * @param {DiagnosisResponse[]} props.diagnoses - Current diagnoses
 * @param {Function} [props.onDiagnosisAdded] - Success callback
 *
 * @example
 * ```tsx
 * <DiagnosisPicker
 *   appointmentId="apt_123"
 *   providerId="doc_456"
 *   diagnoses={consultation.diagnoses}
 *   onDiagnosisAdded={() => mutate()}
 * />
 * ```
 */
export function DiagnosisPicker({
  appointmentId,
  providerId,
  diagnoses,
  onDiagnosisAdded,
}: DiagnosisPickerProps): React.ReactNode {
  const [query, setQuery] = useState("");
  const [selectedResult, setSelectedResult] =
    useState<Icd10SearchResult | null>(null);

  const { data: searchResults, isLoading: isSearching } = useSearchIcd10(
    query,
    providerId,
  );
  const { trigger: addDiagnosis, isMutating: isAdding } =
    useAddDiagnosis(appointmentId);

  const handleResultSelect = useCallback((result: Icd10SearchResult) => {
    setSelectedResult(result);
  }, []);

  const handleAddComplete = useCallback(async () => {
    setSelectedResult(null);
    setQuery("");
    onDiagnosisAdded?.();
  }, [onDiagnosisAdded]);

  const handleCancel = useCallback(() => {
    setSelectedResult(null);
  }, []);

  const displayResults = (searchResults ?? []).slice(0, MAX_SEARCH_RESULTS);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Stethoscope className="h-5 w-5" />
          Diagnosis
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <DiagnosisList diagnoses={diagnoses} />

        {selectedResult ? (
          <DiagnosisAddForm
            result={selectedResult}
            appointmentId={appointmentId}
            onComplete={handleAddComplete}
            onCancel={handleCancel}
            trigger={addDiagnosis}
            isAdding={isAdding}
          />
        ) : (
          <SearchSection
            query={query}
            onQueryChange={setQuery}
            results={displayResults}
            isSearching={isSearching}
            onResultSelect={handleResultSelect}
          />
        )}
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/** Props for the SearchSection component */
interface SearchSectionProps {
  /** Current search query */
  query: string;
  /** Callback when query changes */
  onQueryChange: (query: string) => void;
  /** Search results to display */
  results: Icd10SearchResult[];
  /** Whether search is in progress */
  isSearching: boolean;
  /** Callback when a result is selected */
  onResultSelect: (result: Icd10SearchResult) => void;
}

/**
 * Search input and results list for ICD-10 codes
 *
 * @component
 * @param {SearchSectionProps} props - Component props
 */
function SearchSection({
  query,
  onQueryChange,
  results,
  isSearching,
  onResultSelect,
}: SearchSectionProps): React.ReactNode {
  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={SEARCH_PLACEHOLDER}
          className="pl-9"
        />
      </div>
      {isSearching && (
        <p className="text-xs text-muted-foreground">Searching...</p>
      )}
      {results.length > 0 && (
        <div className="max-h-48 overflow-y-auto space-y-1 border rounded-md p-1">
          {results.map((result) => (
            <SearchResultItem
              key={result.code}
              result={result}
              onSelect={onResultSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}
