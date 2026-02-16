/**
 * Provider Lookup Component
 * Location: apps/hospital/components/shared/provider-lookup.tsx
 *
 * Reusable provider (doctor/staff) search component with name/specialty-based lookup.
 * Displays search results as selectable cards with provider details.
 *
 * @module ProviderLookup
 */

"use client";

import { Input, Label, Badge } from "@healthai/ui";
import { Search } from "lucide-react";

// =============================================================================
// TYPES
// =============================================================================

/** Provider data shape for lookup results */
export interface ProviderLookupData {
  id: string;
  firstName: string;
  lastName: string;
  specialty: string | null;
  registrationNumber: string | null;
}

/** Props for ProviderLookup component */
export interface ProviderLookupProps {
  /** Current search query value */
  searchQuery: string;
  /** Callback when search query changes */
  onSearchChange: (query: string) => void;
  /** Array of provider search results */
  providers: ProviderLookupData[];
  /** Currently selected provider ID */
  selectedId: string | undefined;
  /** Callback when a provider is selected */
  onSelect: (providerId: string) => void;
  /** Optional label text (defaults to "Provider Lookup") */
  label?: string;
  /** Optional placeholder text */
  placeholder?: string;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Provider lookup component with name/specialty search
 *
 * Provides a search input with real-time results display. Users can search
 * by provider name or specialty, and select a provider from the results list.
 * The selected provider is highlighted with a visual indicator.
 *
 * @component
 * @param {ProviderLookupProps} props - Component props
 *
 * @example
 * ```tsx
 * <ProviderLookup
 *   searchQuery={query}
 *   onSearchChange={setQuery}
 *   providers={searchResults}
 *   selectedId={selectedProviderId}
 *   onSelect={(id) => form.setValue('providerId', id)}
 * />
 * ```
 */
export function ProviderLookup({
  searchQuery,
  onSearchChange,
  providers,
  selectedId,
  onSelect,
  label = "Provider Lookup",
  placeholder = "Search by name or specialty...",
}: ProviderLookupProps) {
  return (
    <div className="space-y-3">
      <Label>{label}</Label>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder={placeholder}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>
      {providers.length > 0 && (
        <div className="border rounded-md divide-y max-h-48 overflow-y-auto">
          {providers.map((provider) => (
            <button
              key={provider.id}
              type="button"
              onClick={() => onSelect(provider.id)}
              className={`w-full text-left px-3 py-2 text-sm hover:bg-muted/50 flex justify-between ${
                selectedId === provider.id
                  ? "bg-primary/5 border-l-2 border-primary"
                  : ""
              }`}
            >
              <div className="flex flex-col">
                <span>
                  {provider.firstName} {provider.lastName}
                </span>
                {provider.specialty && (
                  <span className="text-xs text-muted-foreground">
                    {provider.specialty}
                  </span>
                )}
              </div>
              {provider.registrationNumber && (
                <span className="text-muted-foreground font-mono text-xs">
                  {provider.registrationNumber}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
      {selectedId && (
        <Badge variant="outline" className="text-xs">
          Provider selected
        </Badge>
      )}
    </div>
  );
}
