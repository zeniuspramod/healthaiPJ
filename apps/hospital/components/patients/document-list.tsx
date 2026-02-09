/**
 * Document List Component
 * Location: apps/hospital/components/patients/document-list.tsx
 *
 * Displays patient documents in a grid organized by category.
 * Shows thumbnails, verification status, and document metadata.
 * Supports category filtering.
 *
 * @module DocumentList
 */

"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  Skeleton,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
import { FileText, CheckCircle, Clock, Eye, Shield } from "lucide-react";
import { usePatientDocuments } from "@/lib/hooks/use-documents";
import {
  DOCUMENT_CATEGORIES,
  type DocumentResponse,
} from "@/services/documents/document.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Sentinel value for "all categories" filter */
const ALL_CATEGORIES_VALUE = "all";

/** Human-readable labels for document categories */
const CATEGORY_LABELS: Record<string, string> = {
  identity: "Identity",
  address_proof: "Address Proof",
  insurance: "Insurance",
  medical: "Medical",
  other: "Other",
};

/** Human-readable labels for document types */
const DOC_TYPE_LABELS: Record<string, string> = {
  aadhaar: "Aadhaar",
  pan: "PAN",
  driving_license: "Driving License",
  passport: "Passport",
  insurance_card: "Insurance Card",
  lab_report: "Lab Report",
  prescription: "Prescription",
  other: "Other",
};

/** Date formatter for document dates */
const DOC_DATE_FMT = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

// =============================================================================
// TYPES
// =============================================================================

interface DocumentListProps {
  patientId: string;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Document grid with category filtering and verification status
 *
 * Fetches documents via SWR and displays them in a responsive grid.
 * Each card shows thumbnail (or icon), document type, verification badge,
 * and upload date.
 *
 * @component
 * @param {DocumentListProps} props - Patient ID to load documents for
 *
 * @example
 * ```tsx
 * <DocumentList patientId="clx123abc" />
 * ```
 */
export function DocumentList({ patientId }: DocumentListProps) {
  const [category, setCategory] = useState<string | undefined>(undefined);
  const { data, error, isLoading } = usePatientDocuments(patientId, category);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-muted-foreground" />
            <CardTitle className="text-base">Documents</CardTitle>
            {data && (
              <Badge variant="secondary" className="ml-1">
                {data.total}
              </Badge>
            )}
          </div>
          <CategoryFilter value={category} onChange={setCategory} />
        </div>
      </CardHeader>
      <CardContent>
        <DocumentGrid
          documents={data?.data}
          error={error}
          isLoading={isLoading}
        />
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Category filter dropdown
 *
 * @component
 * @param props - Current value and change handler
 */
function CategoryFilter({
  value,
  onChange,
}: {
  value: string | undefined;
  onChange: (value: string | undefined) => void;
}) {
  return (
    <Select
      value={value ?? ALL_CATEGORIES_VALUE}
      onValueChange={(v) =>
        onChange(v === ALL_CATEGORIES_VALUE ? undefined : v)
      }
    >
      <SelectTrigger className="w-36 h-8 text-sm">
        <SelectValue placeholder="All categories" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL_CATEGORIES_VALUE}>All categories</SelectItem>
        {DOCUMENT_CATEGORIES.map((cat) => (
          <SelectItem key={cat} value={cat}>
            {CATEGORY_LABELS[cat] ?? cat}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/**
 * Document grid content — renders cards, loading, error, or empty state
 *
 * @component
 * @param props - Documents array, error, and loading flag
 */
function DocumentGrid({
  documents,
  error,
  isLoading,
}: {
  documents: DocumentResponse[] | undefined;
  error: Error | undefined;
  isLoading: boolean;
}) {
  if (isLoading) return <DocumentGridSkeleton />;
  if (error) {
    return (
      <p className="text-sm text-destructive text-center py-4">
        {error.message}
      </p>
    );
  }
  if (!documents?.length) {
    return (
      <div className="flex flex-col items-center py-8 space-y-2">
        <FileText className="h-8 w-8 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">No documents uploaded</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {documents.map((doc) => (
        <DocumentCard key={doc.id} document={doc} />
      ))}
    </div>
  );
}

/**
 * Single document card with thumbnail, type badge, and verification status
 *
 * @component
 * @param props - Document response data
 */
function DocumentCard({ document: doc }: { document: DocumentResponse }) {
  return (
    <div className="flex gap-3 p-3 rounded-md border hover:bg-muted/30 transition-colors">
      <DocumentThumbnail
        thumbnailUrl={doc.thumbnailUrl}
        isSensitive={doc.isSensitive}
      />
      <div className="flex-1 min-w-0 space-y-1">
        <p className="text-sm font-medium truncate">{doc.documentName}</p>
        <div className="flex items-center gap-1.5">
          <Badge variant="outline" className="text-[10px]">
            {DOC_TYPE_LABELS[doc.documentType] ?? doc.documentType}
          </Badge>
          <VerificationBadge isVerified={doc.isVerified} />
        </div>
        <p className="text-xs text-muted-foreground">
          {DOC_DATE_FMT.format(new Date(doc.createdAt))}
        </p>
      </div>
    </div>
  );
}

/**
 * Document thumbnail or placeholder icon
 *
 * @component
 * @param props - Thumbnail URL and sensitivity flag
 */
function DocumentThumbnail({
  thumbnailUrl,
  isSensitive,
}: {
  thumbnailUrl: string | null;
  isSensitive: boolean;
}) {
  if (isSensitive) {
    return (
      <div className="h-12 w-12 rounded bg-muted flex items-center justify-center flex-shrink-0">
        <Shield className="h-5 w-5 text-muted-foreground" />
      </div>
    );
  }

  if (thumbnailUrl) {
    return (
      <img
        src={thumbnailUrl}
        alt="Document thumbnail"
        className="h-12 w-12 rounded object-cover flex-shrink-0"
      />
    );
  }

  return (
    <div className="h-12 w-12 rounded bg-muted flex items-center justify-center flex-shrink-0">
      <Eye className="h-5 w-5 text-muted-foreground" />
    </div>
  );
}

/**
 * Verification status badge (verified or pending)
 *
 * @component
 * @param props - Verification flag
 */
function VerificationBadge({ isVerified }: { isVerified: boolean }) {
  if (isVerified) {
    return (
      <Badge
        variant="secondary"
        className="text-[10px] bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300"
      >
        <CheckCircle className="h-3 w-3 mr-0.5" />
        Verified
      </Badge>
    );
  }

  return (
    <Badge variant="secondary" className="text-[10px]">
      <Clock className="h-3 w-3 mr-0.5" />
      Pending
    </Badge>
  );
}

/**
 * Loading skeleton for the document grid
 *
 * @component
 */
function DocumentGridSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex gap-3 p-3 rounded-md border">
          <Skeleton className="h-12 w-12 rounded flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
