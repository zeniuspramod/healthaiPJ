# Select Dropdown Visibility Fix

## Issue
In the tenant creation wizard, the Organization Type, Parent Organization, and Timezone dropdown items had poor text visibility compared to the Country dropdown. The text appeared very light/faded and was difficult to read.

## Root Cause
The `SelectItem` and `SelectContent` components were using generic color classes (`bg-popover`, `text-popover-foreground`) that didn't provide sufficient contrast for text visibility in all dropdown menus.

## Changes Made

### 1. Enhanced SelectItem Styling
**File**: `components/ui/select.tsx`

**Before**:
```tsx
className={cn(
  "relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
  className,
)}
```

**After**:
```tsx
className={cn(
  "relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm text-foreground outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 hover:bg-accent/50",
  className,
)}
```

**Changes**:
- Added `text-foreground` for explicit dark text color
- Added `hover:bg-accent/50` for better hover feedback

### 2. Enhanced SelectContent Styling
**File**: `components/ui/select.tsx`

**Before**:
```tsx
className={cn(
  "relative z-[9999] max-h-96 min-w-[8rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md ...",
  ...
)}
```

**After**:
```tsx
className={cn(
  "relative z-[9999] max-h-96 min-w-[8rem] overflow-hidden rounded-md border border-border bg-white text-foreground shadow-lg ...",
  ...
)}
```

**Changes**:
- Changed `bg-popover` to `bg-white` for consistent white background
- Changed `text-popover-foreground` to `text-foreground` for darker text
- Added explicit `border-border` for consistent border styling
- Changed `shadow-md` to `shadow-lg` for better visual separation

## Benefits

1. **Consistent Visibility**: All dropdown menus now have the same clear, readable text
2. **Better Contrast**: Dark text on white background provides optimal readability
3. **Improved UX**: Users can easily read all dropdown options
4. **Uniform Styling**: All Select components across the application now have consistent appearance

## Testing
- Organization Type dropdown: ✓ Clear text visibility
- Parent Organization dropdown: ✓ Clear text visibility  
- Timezone dropdown: ✓ Clear text visibility
- Country dropdown: ✓ Maintains existing clear visibility

## Date
December 9, 2025
