/**
 * Patient Lookup Component
 * Location: apps/hospital/components/shared/patient-lookup.tsx
 *
 * Reusable patient search component with phone/name-based lookup.
 * Displays search results as selectable cards with patient details.
 *
 * @module PatientLookup
 */

"use client";

import { Input, Label, Badge } from "@healthai/ui";
import { Search } from "lucide-react";

// =============================================================================
// TYPES
// =============================================================================

/** Patient data shape for lookup results */
export interface PatientLookupData {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  registrationNumber: string | null;
}

/** Props for PatientLookup component */
export interface PatientLookupProps {
  /** Current search query value */
  phoneQuery: string;
  /** Callback when search query changes */
  onPhoneChange: (query: string) => void;
  /** Array of patient search results */
  patients: PatientLookupData[];
  /** Currently selected patient ID */
  selectedId: string | undefined;
  /** Callback when a patient is selected */
  onSelect: (patientId: string) => void;
  /** Optional label text (defaults to "Patient Lookup") */
  label?: string;
  /** Optional placeholder text */
  placeholder?: string;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Patient lookup component with phone/name search
 *
 * Provides a search input with real-time results display. Users can search
 * by phone number or name, and select a patient from the results list.
 * The selected patient is highlighted with a visual indicator.
 *
 * @component
 * @param {PatientLookupProps} props - Component props
 *
 * @example
 * ```tsx
 * <PatientLookup
 *   phoneQuery={query}
 *   onPhoneChange={setQuery}
 *   patients={searchResults}
 *   selectedId={selectedPatientId}
 *   onSelect={(id) => form.setValue('patientId', id)}
 * />
 * ```
 */
export function PatientLookup({
  phoneQuery,
  onPhoneChange,
  patients,
  selectedId,
  onSelect,
  label = "Patient Lookup",
  placeholder = "Search by phone number or name...",
}: PatientLookupProps) {
  return (
    <div className="space-y-3">
      <Label>{label}</Label>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder={placeholder}
          value={phoneQuery}
          onChange={(e) => onPhoneChange(e.target.value)}
          className="pl-9"
        />
      </div>
      {patients.length > 0 && (
        <div className="border rounded-md divide-y max-h-48 overflow-y-auto">
          {patients.map((patient) => (
            <button
              key={patient.id}
              type="button"
              onClick={() => onSelect(patient.id)}
              className={`w-full text-left px-3 py-2 text-sm hover:bg-muted/50 flex justify-between ${
                selectedId === patient.id
                  ? "bg-primary/5 border-l-2 border-primary"
                  : ""
              }`}
            >
              <span>
                {patient.firstName} {patient.lastName}
              </span>
              <span className="text-muted-foreground font-mono">
                {patient.registrationNumber ?? patient.phone}
              </span>
            </button>
          ))}
        </div>
      )}
      {selectedId && (
        <Badge variant="outline" className="text-xs">
          Patient selected
        </Badge>
      )}
    </div>
  );
}
