/**
 * Investigation Panel
 * Location: apps/hospital/components/opd/consultation/investigation-panel.tsx
 *
 * Categorized quick-pick investigation ordering panel. Fetches
 * investigation categories via useClinicalTemplates('investigation_panel')
 * and displays them as tappable buttons grouped by category
 * (Common Labs, Imaging, Specialized).
 *
 * @module InvestigationPanel
 */

"use client";

import { useState, useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Badge,
} from "@healthai/ui";
import { FlaskConical, X, Check } from "lucide-react";
import { useClinicalTemplates } from "@/lib/hooks/use-clinical-templates";
import type {
  InvestigationCategory,
  InvestigationTest,
} from "@/services/opd/shared/templates.types";

// =============================================================================
// TYPES
// =============================================================================

/** Props for the InvestigationPanel component */
interface InvestigationPanelProps {
  /** Callback when the selected investigations list changes */
  onInvestigationsChange: (investigations: SelectedInvestigation[]) => void;
}

/** A selected investigation with its metadata */
export interface SelectedInvestigation {
  /** Test name (e.g., "CBC") */
  name: string;
  /** Test code for ordering */
  code: string | undefined;
  /** Test type (e.g., "lab", "imaging") */
  type: string;
  /** Category the test belongs to */
  category: string;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Categorized quick-pick investigation ordering panel
 *
 * Fetches investigation categories and displays tests as tappable
 * buttons grouped by category. Selected investigations appear in
 * a list with remove buttons. Changes are reported to the parent
 * via onInvestigationsChange.
 *
 * @component
 * @param {InvestigationPanelProps} props - Component props
 * @param {Function} props.onInvestigationsChange - Callback with selected list
 *
 * @example
 * ```tsx
 * <InvestigationPanel
 *   onInvestigationsChange={(items) => setOrders(items)}
 * />
 * ```
 */
export function InvestigationPanel({
  onInvestigationsChange,
}: InvestigationPanelProps): React.ReactNode {
  const { data: rawCategories, isLoading } = useClinicalTemplates(
    "investigation_panel",
  );
  const [selected, setSelected] = useState<SelectedInvestigation[]>([]);

  const categories = (rawCategories ?? []) as InvestigationCategory[];

  const isSelected = useCallback(
    (testName: string) => selected.some((s) => s.name === testName),
    [selected],
  );

  const handleToggleTest = useCallback(
    (test: InvestigationTest, categoryName: string) => {
      setSelected((prev) => {
        const exists = prev.some((s) => s.name === test.name);
        const next = exists
          ? prev.filter((s) => s.name !== test.name)
          : [
              ...prev,
              {
                name: test.name,
                code: test.code,
                type: test.type,
                category: categoryName,
              },
            ];
        onInvestigationsChange(next);
        return next;
      });
    },
    [onInvestigationsChange],
  );

  const handleRemove = useCallback(
    (testName: string) => {
      setSelected((prev) => {
        const next = prev.filter((s) => s.name !== testName);
        onInvestigationsChange(next);
        return next;
      });
    },
    [onInvestigationsChange],
  );

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <FlaskConical className="h-5 w-5" />
            Investigations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Loading panels...</p>
        </CardContent>
      </Card>
    );
  }

  if (categories.length === 0) return null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <FlaskConical className="h-5 w-5" />
          Investigations
          {selected.length > 0 && (
            <Badge variant="secondary" className="ml-auto text-xs">
              {selected.length} selected
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <SelectedList items={selected} onRemove={handleRemove} />
        {categories.map((category) => (
          <CategorySection
            key={category.id}
            category={category}
            isSelected={isSelected}
            onToggle={handleToggleTest}
          />
        ))}
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/** Props for the SelectedList component */
interface SelectedListProps {
  /** Currently selected investigations */
  items: SelectedInvestigation[];
  /** Callback to remove an investigation */
  onRemove: (testName: string) => void;
}

/**
 * List of selected investigations with remove buttons
 *
 * @component
 * @param {SelectedListProps} props - Component props
 */
function SelectedList({ items, onRemove }: SelectedListProps): React.ReactNode {
  if (items.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <Badge
          key={item.name}
          variant="default"
          className="flex items-center gap-1 text-xs"
        >
          {item.name}
          <button
            type="button"
            onClick={() => onRemove(item.name)}
            className="ml-0.5 hover:text-destructive"
            aria-label={`Remove ${item.name}`}
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}
    </div>
  );
}

/** Props for the CategorySection component */
interface CategorySectionProps {
  /** Investigation category with tests */
  category: InvestigationCategory;
  /** Check if a test is currently selected */
  isSelected: (testName: string) => boolean;
  /** Toggle a test selection */
  onToggle: (test: InvestigationTest, categoryName: string) => void;
}

/**
 * Single investigation category with quick-pick test buttons
 *
 * @component
 * @param {CategorySectionProps} props - Component props
 */
function CategorySection({
  category,
  isSelected,
  onToggle,
}: CategorySectionProps): React.ReactNode {
  const categoryName = category.content.category ?? category.name;

  return (
    <div className="space-y-2">
      <Badge variant="outline" className="text-xs">
        {categoryName}
      </Badge>
      <div className="flex flex-wrap gap-1.5">
        {category.content.tests.map((test) => {
          const active = isSelected(test.name);
          return (
            <Button
              key={test.name}
              type="button"
              variant={active ? "default" : "outline"}
              size="sm"
              onClick={() => onToggle(test, categoryName)}
              className="h-7 text-xs"
            >
              {active && <Check className="h-3 w-3 mr-1" />}
              {test.name}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
