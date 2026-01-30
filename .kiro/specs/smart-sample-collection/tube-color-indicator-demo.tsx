/**
 * TubeColorIndicator Demo Component
 *
 * Purpose: Demonstrate all variants and features of the TubeColorIndicator component
 * This file can be used for visual testing and documentation
 */

"use client";

import { Card } from "@healthai/ui";
import { TubeColorIndicator } from "../../../apps/diagnostic-center/components/technician/tube-color-indicator";

/**
 * Demo component showing all tube color indicators
 */
export function TubeColorIndicatorDemo() {
  const tubeTypes = [
    "EDTA",
    "Plain",
    "Gel Separator",
    "Citrate",
    "Heparin",
    "Fluoride",
    "ESR",
  ];

  return (
    <div className="space-y-8 p-8">
      <div>
        <h1 className="text-2xl font-bold mb-4">Tube Color Indicator Demo</h1>
        <p className="text-muted-foreground mb-8">
          Visual demonstration of all tube color indicators with different sizes
        </p>
      </div>

      {/* All Tube Types - Medium Size */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold mb-4">
          All Tube Types (Medium Size)
        </h2>
        <div className="space-y-3">
          {tubeTypes.map((tube) => (
            <div key={tube} className="flex items-center">
              <TubeColorIndicator container={tube} size="md" />
            </div>
          ))}
        </div>
      </Card>

      {/* Size Variants */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold mb-4">
          Size Variants (EDTA Tube)
        </h2>
        <div className="space-y-4">
          <div>
            <p className="text-sm text-muted-foreground mb-2">Small</p>
            <TubeColorIndicator container="EDTA" size="sm" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground mb-2">
              Medium (Default)
            </p>
            <TubeColorIndicator container="EDTA" size="md" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground mb-2">Large</p>
            <TubeColorIndicator container="EDTA" size="lg" />
          </div>
        </div>
      </Card>

      {/* Common Use Cases */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold mb-4">Common Use Cases</h2>

        <div className="space-y-6">
          {/* Sample Requirement Card */}
          <div className="border rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <TubeColorIndicator container="EDTA" size="md" />
              <span className="text-sm text-muted-foreground">3ml</span>
            </div>
            <p className="text-sm font-medium">Blood Sample</p>
            <p className="text-xs text-muted-foreground mt-1">
              Tests: CBC, ESR, HbA1c
            </p>
          </div>

          {/* Sample List Item */}
          <div className="border rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <TubeColorIndicator container="Gel Separator" size="md" />
              <span className="text-sm text-muted-foreground">5ml</span>
            </div>
            <p className="text-sm font-medium">Serum Sample</p>
            <p className="text-xs text-muted-foreground mt-1">
              Tests: Lipid Profile, Liver Function, Kidney Function
            </p>
          </div>

          {/* Compact List View */}
          <div className="space-y-2">
            <p className="text-sm font-medium mb-2">Compact List View:</p>
            <div className="flex items-center gap-4">
              <TubeColorIndicator container="EDTA" size="sm" />
              <TubeColorIndicator container="Citrate" size="sm" />
              <TubeColorIndicator container="Heparin" size="sm" />
            </div>
          </div>
        </div>
      </Card>

      {/* Unknown Container Type */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold mb-4">Unknown Container Type</h2>
        <p className="text-sm text-muted-foreground mb-4">
          When an unknown container type is provided, a default gray indicator
          is shown and a warning is logged to the console.
        </p>
        <TubeColorIndicator container="Unknown Type" size="md" />
      </Card>

      {/* Accessibility Features */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold mb-4">Accessibility Features</h2>
        <ul className="space-y-2 text-sm">
          <li className="flex items-start gap-2">
            <span className="text-green-600">✓</span>
            <span>
              ARIA labels for screen readers (role="img" with descriptive label)
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-600">✓</span>
            <span>Tooltips provide additional context on hover</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-600">✓</span>
            <span>Color is not the only indicator (text labels included)</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-600">✓</span>
            <span>High contrast borders for better visibility</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-600">✓</span>
            <span>Keyboard accessible (can tab to tooltip trigger)</span>
          </li>
        </ul>
      </Card>
    </div>
  );
}

export default TubeColorIndicatorDemo;
