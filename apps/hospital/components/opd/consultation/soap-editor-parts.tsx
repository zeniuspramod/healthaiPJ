/**
 * SOAP Editor Sub-Components
 * Location: apps/hospital/components/opd/consultation/soap-editor-parts.tsx
 *
 * Extracted sub-components for the SOAP notes editor to keep the main
 * file under the 300-line limit. Includes the chief complaint field
 * with template selector, individual SOAP tab content, and template
 * quick-pick buttons.
 *
 * @module SoapEditorParts
 */

"use client";

import { useState, useCallback } from "react";
import { Input, Textarea, Label, Button, Badge } from "@healthai/ui";
import { Search, Zap } from "lucide-react";
import type { ComplaintTemplate } from "@/services/opd/shared/templates.types";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Placeholder text for the chief complaint input */
const COMPLAINT_PLACEHOLDER = "Type or select a chief complaint...";

/** Placeholder text for SOAP section textareas */
const SOAP_PLACEHOLDER = "Enter notes...";

/** Minimum rows for SOAP textareas */
const SOAP_TEXTAREA_ROWS = 6;

// =============================================================================
// TYPES
// =============================================================================

/** Props for the ComplaintField component */
interface ComplaintFieldProps {
  /** Current chief complaint value */
  value: string;
  /** Callback when complaint text changes */
  onChange: (value: string) => void;
  /** Available complaint templates for quick-pick */
  templates: ComplaintTemplate[];
  /** Callback when a template is selected */
  onTemplateSelect: (template: ComplaintTemplate) => void;
}

/** Props for the SoapTabContent component */
interface SoapTabContentProps {
  /** Tab label for the textarea */
  label: string;
  /** Current text value */
  value: string;
  /** Callback when text changes */
  onChange: (value: string) => void;
}

/** Props for the TemplateSelector component */
interface TemplateSelectorProps {
  /** Available complaint templates */
  templates: ComplaintTemplate[];
  /** Callback when a template is selected */
  onSelect: (template: ComplaintTemplate) => void;
  /** Whether the selector panel is visible */
  isOpen: boolean;
}

// =============================================================================
// COMPONENTS
// =============================================================================

/**
 * Chief complaint field with template quick-pick toggle
 *
 * Always-visible input at the top of the SOAP editor. Includes a
 * toggle button to show/hide the template quick-pick panel for
 * one-tap complaint selection.
 *
 * @component
 * @param {ComplaintFieldProps} props - Component props
 *
 * @example
 * ```tsx
 * <ComplaintField
 *   value={complaint}
 *   onChange={setComplaint}
 *   templates={templates}
 *   onTemplateSelect={handleTemplate}
 * />
 * ```
 */
export function ComplaintField({
  value,
  onChange,
  templates,
  onTemplateSelect,
}: ComplaintFieldProps): React.ReactNode {
  const [showTemplates, setShowTemplates] = useState(false);

  const handleTemplateClick = useCallback(
    (template: ComplaintTemplate) => {
      onChange(template.name);
      onTemplateSelect(template);
      setShowTemplates(false);
    },
    [onChange, onTemplateSelect],
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor="chief-complaint" className="text-sm font-medium">
          Chief Complaint
        </Label>
        {templates.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowTemplates((prev) => !prev)}
            className="h-7 text-xs"
          >
            <Zap className="h-3.5 w-3.5 mr-1" />
            {showTemplates ? "Hide Templates" : "Quick Pick"}
          </Button>
        )}
      </div>
      <Input
        id="chief-complaint"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={COMPLAINT_PLACEHOLDER}
      />
      <TemplateSelector
        templates={templates}
        onSelect={handleTemplateClick}
        isOpen={showTemplates}
      />
    </div>
  );
}

/**
 * Template quick-pick panel with complaint buttons
 *
 * Displays available complaint templates as tappable badges.
 * Selecting a template auto-fills the chief complaint and
 * populates SOAP sections from the template content.
 *
 * @component
 * @param {TemplateSelectorProps} props - Component props
 *
 * @example
 * ```tsx
 * <TemplateSelector
 *   templates={templates}
 *   onSelect={handleSelect}
 *   isOpen={true}
 * />
 * ```
 */
export function TemplateSelector({
  templates,
  onSelect,
  isOpen,
}: TemplateSelectorProps): React.ReactNode {
  if (!isOpen || templates.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 p-3 bg-muted/50 rounded-md border">
      {templates.map((template) => (
        <Button
          key={template.id}
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onSelect(template)}
          className="h-7 text-xs"
        >
          {template.name}
        </Button>
      ))}
    </div>
  );
}

/**
 * Individual SOAP tab content with labeled textarea
 *
 * Renders a textarea for a single SOAP section (Subjective,
 * Objective, Assessment, or Plan) with a descriptive label.
 *
 * @component
 * @param {SoapTabContentProps} props - Component props
 *
 * @example
 * ```tsx
 * <SoapTabContent
 *   label="Subjective"
 *   value={subjectiveText}
 *   onChange={setSubjectiveText}
 * />
 * ```
 */
export function SoapTabContent({
  label,
  value,
  onChange,
}: SoapTabContentProps): React.ReactNode {
  return (
    <div className="space-y-2 pt-3">
      <Label className="text-sm text-muted-foreground">{label}</Label>
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={`${SOAP_PLACEHOLDER} (${label})`}
        rows={SOAP_TEXTAREA_ROWS}
        className="resize-y"
      />
    </div>
  );
}
