# TubeColorIndicator Component

## Overview

The `TubeColorIndicator` component displays color-coded visual indicators for standard blood collection tubes. It follows international laboratory standards for tube cap colors and provides an accessible, responsive interface for lab technicians.

## Features

- ✅ **Color-coded indicators** for 7 standard tube types
- ✅ **Size variants** (sm, md, lg) for different contexts
- ✅ **Tooltips** with full container name and description
- ✅ **Accessible** with ARIA labels and keyboard navigation
- ✅ **Responsive** design with Tailwind CSS
- ✅ **Type-safe** with TypeScript strict mode
- ✅ **No custom UI** - uses @healthai/ui components only

## Supported Tube Types

| Container Type | Color            | Cap Color | Common Use            |
| -------------- | ---------------- | --------- | --------------------- |
| EDTA           | Purple (#9333EA) | Purple    | CBC, ESR, HbA1c       |
| Plain          | Red (#DC2626)    | Red       | Serology, Blood Bank  |
| Gel Separator  | Yellow (#EAB308) | Yellow    | Chemistry tests       |
| Citrate        | Blue (#3B82F6)   | Blue      | Coagulation studies   |
| Heparin        | Green (#10B981)  | Green     | Plasma determinations |
| Fluoride       | Gray (#6B7280)   | Gray      | Glucose testing       |
| ESR            | Black (#1F2937)  | Black     | ESR testing           |

## Usage

### Basic Usage

```tsx
import { TubeColorIndicator } from "@/components/technician/tube-color-indicator";

export function SampleCard() {
  return (
    <div>
      <TubeColorIndicator container="EDTA" />
    </div>
  );
}
```

### With Size Variants

```tsx
// Small size (for compact lists)
<TubeColorIndicator container="EDTA" size="sm" />

// Medium size (default)
<TubeColorIndicator container="EDTA" size="md" />

// Large size (for emphasis)
<TubeColorIndicator container="EDTA" size="lg" />
```

### In Sample Requirement Card

```tsx
export function SampleRequirementCard({ sample }) {
  return (
    <Card>
      <div className="flex items-center justify-between">
        <TubeColorIndicator container={sample.container} size="md" />
        <span>{sample.volume}</span>
      </div>
      <p>Tests: {sample.tests.join(", ")}</p>
    </Card>
  );
}
```

### In Compact List

```tsx
export function SampleSummary({ samples }) {
  return (
    <div className="flex items-center gap-2">
      {samples.map((sample) => (
        <TubeColorIndicator
          key={sample.id}
          container={sample.container}
          size="sm"
        />
      ))}
    </div>
  );
}
```

## Props

### TubeColorIndicatorProps

| Prop        | Type                   | Required | Default | Description                                 |
| ----------- | ---------------------- | -------- | ------- | ------------------------------------------- |
| `container` | `string`               | Yes      | -       | Container type name (e.g., "EDTA", "Plain") |
| `size`      | `'sm' \| 'md' \| 'lg'` | No       | `'md'`  | Size variant for the indicator              |
| `className` | `string`               | No       | `''`    | Additional CSS classes                      |

## Size Specifications

| Size | Color Bar  | Badge Text | Use Case                 |
| ---- | ---------- | ---------- | ------------------------ |
| `sm` | 2px × 24px | text-xs    | Compact lists, summaries |
| `md` | 3px × 32px | text-sm    | Default, sample cards    |
| `lg` | 4px × 40px | text-base  | Emphasis, headers        |

## Accessibility

### ARIA Support

- **role="img"**: Indicates the component is an image/icon
- **aria-label**: Provides descriptive label (e.g., "EDTA (Purple Cap)")
- **aria-hidden="true"**: Hides decorative elements from screen readers

### Keyboard Navigation

- Component is keyboard accessible via tooltip trigger
- Tab to focus, Enter/Space to show tooltip
- Escape to close tooltip

### Color Contrast

- All colors meet WCAG AA standards
- Text labels provided (not relying on color alone)
- High contrast borders for better visibility

### Screen Reader Support

- Announces full container name and cap color
- Provides context about tube type
- Decorative elements hidden from screen readers

## Error Handling

### Unknown Container Types

When an unknown container type is provided:

1. **Visual**: Displays gray indicator with "Unknown Container" label
2. **Console**: Logs warning message with container type
3. **Graceful**: Component still renders without crashing

```tsx
// This will show gray indicator and log warning
<TubeColorIndicator container="InvalidType" />

// Console output:
// [TubeColorIndicator] Unknown container type: InvalidType
```

## Implementation Details

### Template Compliance

This component follows `documentation/templates/component-template.tsx` exactly:

- ✅ All 8 sections complete
- ✅ Uses @healthai/ui components (Badge, Tooltip)
- ✅ No custom UI components
- ✅ TypeScript strict mode
- ✅ Proper JSDoc comments
- ✅ Error handling
- ✅ Accessibility attributes

### Dependencies

```json
{
  "@healthai/ui": "Badge, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger",
  "lucide-react": "TestTube icon"
}
```

### File Structure

```
tube-color-indicator.tsx
├── Section 1: Type Definitions
│   ├── TubeColorIndicatorProps
│   └── TubeColorMapping
├── Section 2: Constants
│   ├── TUBE_COLORS (7 tube types)
│   └── DEFAULT_COLOR
├── Section 3: Component Definition
├── Section 4-6: State/Effects/Handlers (none needed)
├── Section 7: Helper Functions
│   ├── getTubeColor()
│   ├── getSizeClasses()
│   └── getBadgeSize()
├── Section 8: Render Logic
└── Section 9: Export
```

## Testing

### Manual Testing Checklist

- [ ] All 7 tube types display correct colors
- [ ] Size variants (sm, md, lg) render correctly
- [ ] Tooltips show on hover
- [ ] Unknown container types show gray indicator
- [ ] Console warning logged for unknown types
- [ ] ARIA labels present
- [ ] Keyboard navigation works
- [ ] Responsive on mobile/tablet/desktop
- [ ] No TypeScript errors
- [ ] No console errors (except expected warnings)

### Visual Testing

Use the demo component for visual testing:

```tsx
import { TubeColorIndicatorDemo } from "@/components/technician/tube-color-indicator-demo";

// In a test page or Storybook
<TubeColorIndicatorDemo />;
```

### Unit Testing (Future)

```tsx
import { render, screen } from "@testing-library/react";
import { TubeColorIndicator } from "./tube-color-indicator";

describe("TubeColorIndicator", () => {
  it("renders EDTA tube with purple color", () => {
    render(<TubeColorIndicator container="EDTA" />);
    expect(screen.getByRole("img")).toHaveAttribute(
      "aria-label",
      "EDTA (Purple Cap)",
    );
  });

  it("renders unknown container with default color", () => {
    const consoleSpy = jest.spyOn(console, "warn");
    render(<TubeColorIndicator container="Unknown" />);
    expect(consoleSpy).toHaveBeenCalledWith(
      "[TubeColorIndicator] Unknown container type: Unknown",
    );
  });

  it("applies size variants correctly", () => {
    const { rerender } = render(
      <TubeColorIndicator container="EDTA" size="sm" />,
    );
    // Assert small size classes

    rerender(<TubeColorIndicator container="EDTA" size="lg" />);
    // Assert large size classes
  });
});
```

## Performance

- **Lightweight**: No state, no effects, no API calls
- **Fast render**: Pure presentational component
- **Memoization**: Not needed (no expensive computations)
- **Bundle size**: Minimal (uses shared UI components)

## Browser Support

- ✅ Chrome/Edge (latest)
- ✅ Firefox (latest)
- ✅ Safari (latest)
- ✅ Mobile browsers (iOS Safari, Chrome Mobile)

## Related Components

- `SampleRequirementCard` - Uses TubeColorIndicator to show sample details
- `SampleCollectionModal` - Displays multiple TubeColorIndicators
- `BarcodeLabelPrinter` - May include tube color in printed labels

## Requirements Coverage

This component satisfies **Requirement 5** from the Smart Sample Collection spec:

> **Requirement 5: Container Type Display from Test Catalog**
>
> As a lab technician, I want to see the container types defined in the test catalog, so that I use the correct tubes as specified by the lab's test definitions.

### Acceptance Criteria Met

- ✅ 5.2: Color-coded visual indicators based on standard tube color mappings
- ✅ 5.3: Recognized tube types display corresponding color indicator
- ✅ 5.4: Unrecognized container types display default indicator and log warning
- ✅ 5.5: Supports displaying any container type value without hardcoded restrictions

## Changelog

### Version 1.0.0 (Initial Release)

- ✅ Created component following template structure
- ✅ Implemented 7 standard tube colors
- ✅ Added 3 size variants (sm, md, lg)
- ✅ Added tooltip with full container name
- ✅ Implemented accessibility features
- ✅ Added error handling for unknown types
- ✅ Created demo component
- ✅ Created comprehensive documentation

## Support

For questions or issues:

1. Check this documentation
2. Review the demo component
3. Check the design document: `.kiro/specs/smart-sample-collection/design.md`
4. Check the requirements: `.kiro/specs/smart-sample-collection/requirements.md`

## License

Internal use only - Part of HealthAI Diagnostic Center application
