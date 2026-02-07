/**
 * Patient Documents Hub Component
 * Location: apps/hospital/components/patients/patient-documents-hub.tsx
 *
 * Centralized document management entry point. Users search for a patient,
 * then view and upload documents. Reuses existing DocumentList and
 * DocumentUpload components.
 *
 * @module PatientDocumentsHub
 */

"use client";

import { useState, useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Input,
  Skeleton,
} from "@healthai/ui";
import { FileText, Search } from "lucide-react";
import { usePatientSearch } from "@/lib/hooks/use-patients";
import { useDebounce } from "@/lib/hooks/use-debounce";
import { DocumentList } from "./document-list";
import { DocumentUpload } from "./document-upload";
import type { PatientResponse } from "@/services/patients";

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Documents hub — patient lookup + document list and upload
 *
 * @component
 * @example
 * ```tsx
 * <PatientDocumentsHub />
 * ```
 */
export function PatientDocumentsHub() {
  const [query, setQuery] = useState("");
  const [selectedPatient, setSelectedPatient] =
    useState<PatientResponse | null>(null);
  const debouncedQuery = useDebounce(query, 300);

  const handleSelect = useCallback((patient: PatientResponse) => {
    setSelectedPatient(patient);
    setQuery("");
  }, []);

  return (
    <div className="space-y-6">
      <DocumentPatientLookup
        query={query}
        debouncedQuery={debouncedQuery}
        selectedPatient={selectedPatient}
        onQueryChange={setQuery}
        onSelect={handleSelect}
        onClear={() => setSelectedPatient(null)}
      />
      {selectedPatient ? (
        <DocumentsContent patientId={selectedPatient.id} />
      ) : (
        <DocumentsPlaceholder />
      )}
    </div>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Patient lookup for the documents hub
 *
 * @component
 * @param props - Search state and handlers
 */
function DocumentPatientLookup({
  query,
  debouncedQuery,
  selectedPatient,
  onQueryChange,
  onSelect,
  onClear,
}: {
  query: string;
  debouncedQuery: string;
  selectedPatient: PatientResponse | null;
  onQueryChange: (v: string) => void;
  onSelect: (p: PatientResponse) => void;
  onClear: () => void;
}) {
  const { data: searchResults } = usePatientSearch(
    debouncedQuery,
    !selectedPatient,
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-muted-foreground" />
          <CardTitle>Patient Documents</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        {selectedPatient ? (
          <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
            <div>
              <p className="font-medium">
                {selectedPatient.firstName} {selectedPatient.lastName}
              </p>
              <p className="text-sm text-muted-foreground">
                {selectedPatient.registrationNumber} · +91{" "}
                {selectedPatient.phone}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={onClear}>
              Change Patient
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search patient by name or phone..."
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                className="pl-9"
              />
            </div>
            {searchResults?.data && searchResults.data.length > 0 && (
              <DocumentSearchDropdown
                items={searchResults.data}
                onSelect={onSelect}
              />
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Dropdown list of patient search results for document lookup
 *
 * @component
 * @param props - Patient items and selection handler
 */
function DocumentSearchDropdown({
  items,
  onSelect,
}: {
  items: PatientResponse[];
  onSelect: (p: PatientResponse) => void;
}) {
  return (
    <Card className="border shadow-md">
      <CardContent className="p-1">
        {items.map((p) => (
          <button
            key={p.id}
            type="button"
            className="w-full text-left px-3 py-2 rounded hover:bg-muted transition-colors"
            onClick={() => onSelect(p)}
          >
            <p className="text-sm font-medium">
              {p.firstName} {p.lastName}
            </p>
            <p className="text-xs text-muted-foreground">
              {p.registrationNumber} · +91 {p.phone}
            </p>
          </button>
        ))}
      </CardContent>
    </Card>
  );
}

/**
 * Document list and upload for a selected patient
 *
 * @component
 * @param props - Patient ID to show documents for
 */
function DocumentsContent({ patientId }: { patientId: string }) {
  const [showUpload, setShowUpload] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          size="sm"
          onClick={() => setShowUpload(!showUpload)}
          variant={showUpload ? "outline" : "default"}
        >
          {showUpload ? "Hide Upload" : "Upload Document"}
        </Button>
      </div>
      {showUpload && (
        <DocumentUpload
          patientId={patientId}
          onSuccess={() => setShowUpload(false)}
        />
      )}
      <DocumentList patientId={patientId} />
    </div>
  );
}

/**
 * Placeholder shown when no patient is selected
 *
 * @component
 */
function DocumentsPlaceholder() {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center p-12">
        <FileText className="h-16 w-16 text-muted-foreground/50 mb-4" />
        <p className="text-muted-foreground">
          Search for a patient above to view and manage their documents
        </p>
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SKELETON
// =============================================================================

/**
 * Loading skeleton for the documents hub page
 *
 * @component
 */
export function PatientDocumentsHubSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-6 w-40" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-10 w-full" />
      </CardContent>
    </Card>
  );
}
