/**
 * Document Upload Component
 * Location: apps/hospital/components/patients/document-upload.tsx
 *
 * File upload form with drag-and-drop, document type selection,
 * and file validation (type + size). Submits via multipart form data.
 *
 * @module DocumentUpload
 */

"use client";

import { useState, useCallback, useRef } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
import { Upload, X, FileText, AlertCircle } from "lucide-react";
import { useUploadDocument } from "@/lib/hooks/use-documents";
import {
  DOCUMENT_TYPES,
  MAX_FILE_SIZE,
  ALLOWED_MIME_TYPES,
  isAllowedMimeType,
  isAllowedFileSize,
} from "@/services/documents/document.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Human-readable labels for document types */
const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  aadhaar: "Aadhaar Card",
  pan: "PAN Card",
  driving_license: "Driving License",
  passport: "Passport",
  insurance_card: "Insurance Card",
  lab_report: "Lab Report",
  prescription: "Prescription",
  other: "Other",
};

/** Maximum file size display string */
const MAX_FILE_SIZE_MB = `${MAX_FILE_SIZE / (1024 * 1024)}MB`;

/** Accepted file types for the file input */
const ACCEPT_STRING = ALLOWED_MIME_TYPES.join(",");

// =============================================================================
// TYPES
// =============================================================================

interface DocumentUploadProps {
  patientId: string;
  onSuccess?: () => void;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Document upload form with drag-and-drop and type selection
 *
 * Validates file type (PDF/JPEG/PNG) and size (max 10MB) before upload.
 * Shows OCR extraction results after successful upload.
 *
 * @component
 * @param {DocumentUploadProps} props - Patient ID and optional success callback
 *
 * @example
 * ```tsx
 * <DocumentUpload patientId="clx123abc" onSuccess={() => mutate()} />
 * ```
 */
export function DocumentUpload({ patientId, onSuccess }: DocumentUploadProps) {
  const { trigger, isMutating } = useUploadDocument(patientId);
  const [file, setFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState<string>("");
  const [documentName, setDocumentName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback(
    (selected: File | null) => {
      setError(null);
      if (!selected) return;
      if (!isAllowedMimeType(selected.type)) {
        setError("Invalid file type. Only PDF, JPEG, and PNG are allowed.");
        return;
      }
      if (!isAllowedFileSize(selected.size)) {
        setError(`File too large. Maximum size is ${MAX_FILE_SIZE_MB}.`);
        return;
      }
      setFile(selected);
      if (!documentName) setDocumentName(selected.name.replace(/\.[^.]+$/, ""));
    },
    [documentName],
  );

  const handleSubmit = async () => {
    if (!file || !documentType || !documentName) return;
    setError(null);
    try {
      await trigger({ file, documentType, documentName });
      resetForm();
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    }
  };

  const resetForm = () => {
    setFile(null);
    setDocumentType("");
    setDocumentName("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Upload className="h-5 w-5 text-muted-foreground" />
          <CardTitle className="text-base">Upload Document</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <DropZone
          isDragOver={isDragOver}
          file={file}
          fileInputRef={fileInputRef}
          onDragOver={() => setIsDragOver(true)}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(f) => {
            setIsDragOver(false);
            handleFileSelect(f);
          }}
          onFileSelect={handleFileSelect}
          onClear={() => {
            setFile(null);
            if (fileInputRef.current) fileInputRef.current.value = "";
          }}
        />
        <MetadataFields
          documentType={documentType}
          documentName={documentName}
          onTypeChange={setDocumentType}
          onNameChange={setDocumentName}
        />
        {error && <ErrorMessage message={error} />}
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={resetForm}
            disabled={isMutating}
          >
            Clear
          </Button>
          <Button
            size="sm"
            onClick={handleSubmit}
            disabled={!file || !documentType || !documentName || isMutating}
          >
            {isMutating ? "Uploading..." : "Upload"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Drag-and-drop file zone with click-to-browse fallback
 *
 * @component
 * @param props - Drag state, file, ref, and event handlers
 */
function DropZone({
  isDragOver,
  file,
  fileInputRef,
  onDragOver,
  onDragLeave,
  onDrop,
  onFileSelect,
  onClear,
}: {
  isDragOver: boolean;
  file: File | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onDragOver: () => void;
  onDragLeave: () => void;
  onDrop: (file: File) => void;
  onFileSelect: (file: File | null) => void;
  onClear: () => void;
}) {
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const dropped = e.dataTransfer.files[0];
      if (dropped) onDrop(dropped);
    },
    [onDrop],
  );

  if (file) {
    return (
      <div className="flex items-center gap-3 p-3 rounded-md border bg-muted/30">
        <FileText className="h-8 w-8 text-muted-foreground flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{file.name}</p>
          <p className="text-xs text-muted-foreground">
            {(file.size / 1024).toFixed(1)} KB · {file.type}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={onClear}>
          <X className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div
      className={`border-2 border-dashed rounded-md p-6 text-center cursor-pointer transition-colors ${
        isDragOver
          ? "border-primary bg-primary/5"
          : "border-muted-foreground/25 hover:border-muted-foreground/50"
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        onDragOver();
      }}
      onDragLeave={onDragLeave}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
      }}
      aria-label="Drop a file here or click to browse"
    >
      <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
      <p className="text-sm text-muted-foreground">
        Drag and drop a file, or click to browse
      </p>
      <p className="text-xs text-muted-foreground mt-1">
        PDF, JPEG, PNG · Max {MAX_FILE_SIZE_MB}
      </p>
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPT_STRING}
        className="hidden"
        onChange={(e) => onFileSelect(e.target.files?.[0] ?? null)}
      />
    </div>
  );
}

/**
 * Document type and name metadata fields
 *
 * @component
 * @param props - Current values and change handlers
 */
function MetadataFields({
  documentType,
  documentName,
  onTypeChange,
  onNameChange,
}: {
  documentType: string;
  documentName: string;
  onTypeChange: (value: string) => void;
  onNameChange: (value: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="space-y-1.5">
        <Label className="text-xs">Document Type</Label>
        <Select value={documentType} onValueChange={onTypeChange}>
          <SelectTrigger className="h-8 text-sm">
            <SelectValue placeholder="Select type" />
          </SelectTrigger>
          <SelectContent>
            {DOCUMENT_TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {DOCUMENT_TYPE_LABELS[t] ?? t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs">Document Name</Label>
        <Input
          value={documentName}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="e.g. Aadhaar Card Front"
          className="h-8 text-sm"
          maxLength={100}
        />
      </div>
    </div>
  );
}

/**
 * Error message display
 *
 * @component
 * @param props - Error message string
 */
function ErrorMessage({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-destructive">
      <AlertCircle className="h-4 w-4 flex-shrink-0" />
      <span>{message}</span>
    </div>
  );
}
