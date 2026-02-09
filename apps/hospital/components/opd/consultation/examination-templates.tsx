/**
 * Examination Templates
 * Location: apps/hospital/components/opd/consultation/examination-templates.tsx
 *
 * System-wise examination checkboxes (Cardiovascular, Respiratory, etc.)
 * fetched via useClinicalTemplates('examination'). Selected findings
 * auto-populate the Objective/systemicExamination field.
 *
 * @module ExaminationTemplates
 */

"use client";

import { useState, useCallback, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Label,
  Badge,
} from "@healthai/ui";
import { ClipboardList } from "lucide-react";
import { useClinicalTemplates } from "@/lib/hooks/use-clinical-templates";
import type {
  ExamTemplate,
  ExamFinding,
} from "@/services/opd/shared/templates.types";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Separator between findings in the generated text */
const FINDING_SEPARATOR = "; ";

/** Separator between system sections in the generated text */
const SYSTEM_SEPARATOR = "\n";

/** Prefix for system name in generated text */
const SYSTEM_PREFIX = ": ";

// =============================================================================
// TYPES
// =============================================================================

/** Props for the ExaminationTemplates component */
interface ExaminationTemplatesProps {
  /** Callback when selected findings change, providing formatted text */
  onFindingsChange: (text: string) => void;
}

/** Tracks selected findings per system per finding name */
type SelectedFindings = Record<string, Record<string, Set<string>>>;

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Formats selected findings into a readable text summary
 *
 * Produces a multi-line string with each system on its own line,
 * followed by the selected options separated by semicolons.
 *
 * @param findings - Selected findings map (system → finding → options)
 * @param templates - Examination templates for system names
 * @returns Formatted examination text
 *
 * @example
 * ```typescript
 * formatFindings(selected, templates)
 * // "Cardiovascular: Heart sounds normal; No murmur\nRespiratory: Clear breath sounds"
 * ```
 */
function formatFindings(
  findings: SelectedFindings,
  templates: ExamTemplate[],
): string {
  const lines: string[] = [];

  for (const template of templates) {
    const systemKey = template.id;
    const systemFindings = findings[systemKey];
    if (!systemFindings) continue;

    const selectedOptions: string[] = [];
    for (const finding of template.content.findings) {
      const options = systemFindings[finding.name];
      if (options && options.size > 0) {
        selectedOptions.push(...Array.from(options));
      }
    }

    if (selectedOptions.length > 0) {
      const systemName = template.content.system ?? template.name;
      lines.push(
        `${systemName}${SYSTEM_PREFIX}${selectedOptions.join(FINDING_SEPARATOR)}`,
      );
    }
  }

  return lines.join(SYSTEM_SEPARATOR);
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * System-wise examination templates with checkbox findings
 *
 * Fetches examination templates grouped by body system and renders
 * each system's findings as checkboxes. When findings are toggled,
 * the formatted text is passed to the parent via onFindingsChange
 * for auto-populating the Objective/systemicExamination field.
 *
 * @component
 * @param {ExaminationTemplatesProps} props - Component props
 * @param {Function} props.onFindingsChange - Callback with formatted text
 *
 * @example
 * ```tsx
 * <ExaminationTemplates
 *   onFindingsChange={(text) => handleExamUpdate(text)}
 * />
 * ```
 */
export function ExaminationTemplates({
  onFindingsChange,
}: ExaminationTemplatesProps): React.ReactNode {
  const { data: rawTemplates, isLoading } = useClinicalTemplates("examination");
  const [selected, setSelected] = useState<SelectedFindings>({});

  const templates = (rawTemplates ?? []) as ExamTemplate[];

  const handleToggle = useCallback(
    (
      systemId: string,
      findingName: string,
      option: string,
      checked: boolean,
    ) => {
      setSelected((prev) => {
        const next = { ...prev };
        if (!next[systemId]) next[systemId] = {};
        if (!next[systemId][findingName])
          next[systemId][findingName] = new Set();

        const optionSet = new Set(next[systemId][findingName]);
        if (checked) {
          optionSet.add(option);
        } else {
          optionSet.delete(option);
        }
        next[systemId] = { ...next[systemId], [findingName]: optionSet };
        return next;
      });
    },
    [],
  );

  // Notify parent when selections change
  useEffect(() => {
    if (templates.length === 0) return;
    const text = formatFindings(selected, templates);
    onFindingsChange(text);
  }, [selected, templates, onFindingsChange]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <ClipboardList className="h-5 w-5" />
            Examination
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Loading templates...</p>
        </CardContent>
      </Card>
    );
  }

  if (templates.length === 0) return null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <ClipboardList className="h-5 w-5" />
          Examination
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {templates.map((template) => (
          <SystemSection
            key={template.id}
            template={template}
            selected={selected[template.id] ?? {}}
            onToggle={(findingName, option, checked) =>
              handleToggle(template.id, findingName, option, checked)
            }
          />
        ))}
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/** Props for the SystemSection component */
interface SystemSectionProps {
  /** Examination template for this body system */
  template: ExamTemplate;
  /** Currently selected findings for this system */
  selected: Record<string, Set<string>>;
  /** Callback when a finding option is toggled */
  onToggle: (findingName: string, option: string, checked: boolean) => void;
}

/**
 * Single body system examination section with findings checkboxes
 *
 * @component
 * @param {SystemSectionProps} props - Component props
 */
function SystemSection({
  template,
  selected,
  onToggle,
}: SystemSectionProps): React.ReactNode {
  const systemName = template.content.system ?? template.name;

  return (
    <div className="space-y-2">
      <Badge variant="secondary" className="text-xs">
        {systemName}
      </Badge>
      <div className="grid gap-2 pl-1">
        {template.content.findings.map((finding) => (
          <FindingRow
            key={finding.name}
            finding={finding}
            selectedOptions={selected[finding.name] ?? new Set()}
            onToggle={(option, checked) =>
              onToggle(finding.name, option, checked)
            }
          />
        ))}
      </div>
    </div>
  );
}

/** Props for the FindingRow component */
interface FindingRowProps {
  /** Examination finding with selectable options */
  finding: ExamFinding;
  /** Currently selected options for this finding */
  selectedOptions: Set<string>;
  /** Callback when an option is toggled */
  onToggle: (option: string, checked: boolean) => void;
}

/**
 * Single examination finding with option checkboxes
 *
 * @component
 * @param {FindingRowProps} props - Component props
 */
function FindingRow({
  finding,
  selectedOptions,
  onToggle,
}: FindingRowProps): React.ReactNode {
  return (
    <div className="space-y-1">
      <Label className="text-xs font-medium text-muted-foreground">
        {finding.name}
      </Label>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {finding.options.map((option) => (
          <label
            key={option}
            className="flex items-center gap-1.5 text-sm cursor-pointer"
          >
            <Checkbox
              checked={selectedOptions.has(option)}
              onCheckedChange={(checked) => onToggle(option, checked === true)}
            />
            {option}
          </label>
        ))}
      </div>
    </div>
  );
}
