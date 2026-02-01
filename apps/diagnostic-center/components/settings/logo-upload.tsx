/**
 * Logo Upload Component
 *
 * MANDATORY: Follows component-template.tsx structure
 *
 * Component for uploading and managing tenant logo
 */

"use client";

import { useState, useRef } from "react";
import { Button, Card } from "@healthai/ui";
import { Upload, Loader2, X, Image as ImageIcon } from "lucide-react";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 */
interface LogoUploadProps {
  currentLogoUrl?: string | null;
  onUpload: (file: File) => Promise<void>;
  onDelete: () => Promise<void>;
  isUploading: boolean;
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * LogoUpload Component
 *
 * Purpose: Upload and manage tenant logo with preview
 *
 * Features:
 * - File input with drag-and-drop support
 * - Client-side validation (file type, size)
 * - Image preview
 * - Upload and delete buttons
 *
 * Usage:
 * ```tsx
 * <LogoUpload
 *   currentLogoUrl={logoUrl}
 *   onUpload={handleUpload}
 *   onDelete={handleDelete}
 *   isUploading={isUploading}
 * />
 * ```
 */
export function LogoUpload({
  currentLogoUrl,
  onUpload,
  onDelete,
  isUploading,
}: LogoUploadProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle file selection
   */
  const handleFileSelect = (file: File) => {
    setError(null);

    // Validate file type
    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/jpg",
      "image/svg+xml",
    ];
    if (!allowedTypes.includes(file.type)) {
      setError("File type must be PNG, JPG, or SVG");
      return;
    }

    // Validate file size (2MB)
    const maxSize = 2 * 1024 * 1024;
    if (file.size > maxSize) {
      setError("File size must not exceed 2MB");
      return;
    }

    // Set selected file and preview
    setSelectedFile(file);

    // Create preview URL
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  /**
   * Handle file input change
   */
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  /**
   * Handle drag over
   */
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  /**
   * Handle drag leave
   */
  const handleDragLeave = () => {
    setIsDragging(false);
  };

  /**
   * Handle drop
   */
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  /**
   * Handle upload button click
   */
  const handleUpload = async () => {
    if (!selectedFile) return;

    try {
      await onUpload(selectedFile);
      setSelectedFile(null);
      setPreviewUrl(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    }
  };

  /**
   * Handle delete button click
   */
  const handleDelete = async () => {
    try {
      await onDelete();
      setSelectedFile(null);
      setPreviewUrl(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  };

  /**
   * Handle cancel selection
   */
  const handleCancel = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  /**
   * Trigger file input click
   */
  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  const displayUrl = previewUrl || currentLogoUrl;

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-medium mb-2">Logo</h3>
          <p className="text-sm text-gray-500">
            Upload your center's logo (PNG, JPG, or SVG, max 2MB)
          </p>
        </div>

        {/* Error Display */}
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Logo Preview */}
        {displayUrl && (
          <div className="flex items-center gap-4">
            <div className="w-32 h-32 border-2 border-gray-200 rounded-lg overflow-hidden bg-gray-50 flex items-center justify-center">
              <img
                src={displayUrl}
                alt="Logo preview"
                className="max-w-full max-h-full object-contain"
              />
            </div>
            <div className="flex-1">
              {selectedFile ? (
                <div className="space-y-2">
                  <p className="text-sm font-medium">{selectedFile.name}</p>
                  <p className="text-xs text-gray-500">
                    {(selectedFile.size / 1024).toFixed(2)} KB
                  </p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={handleUpload}
                      disabled={isUploading}
                    >
                      {isUploading && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Upload
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleCancel}
                      disabled={isUploading}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm text-gray-600">Current logo</p>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={handleDelete}
                    disabled={isUploading}
                  >
                    {isUploading && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    <X className="mr-2 h-4 w-4" />
                    Remove Logo
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Upload Area */}
        {!displayUrl && (
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              isDragging
                ? "border-blue-500 bg-blue-50"
                : "border-gray-300 hover:border-gray-400"
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <ImageIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <p className="text-sm text-gray-600 mb-2">
              Drag and drop your logo here, or
            </p>
            <Button
              variant="outline"
              onClick={handleBrowseClick}
              disabled={isUploading}
            >
              <Upload className="mr-2 h-4 w-4" />
              Browse Files
            </Button>
            <p className="text-xs text-gray-500 mt-2">
              PNG, JPG, or SVG (max 2MB)
            </p>
          </div>
        )}

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/svg+xml"
          onChange={handleFileInputChange}
          className="hidden"
        />
      </div>
    </Card>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default LogoUpload;
