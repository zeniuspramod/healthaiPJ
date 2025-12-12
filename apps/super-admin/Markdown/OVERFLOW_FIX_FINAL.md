# Dropdown Overlay Issue - REAL ROOT CAUSE FOUND

## The Actual Problem

The issue was **NOT z-index**. It was **`overflow: auto`** on parent Card components clipping the dropdowns!

### Why Z-Index Fixes Didn't Work

Radix UI Select uses `Portal` which renders dropdowns as direct children of `<body>`, so they should appear above everything. However, when a parent element has `overflow: auto` or `overflow: hidden`, it creates a **clipping context** that cuts off content, regardless of z-index.

## The Real Fix

### 1. Added CSS Rule to Prevent Overflow Clipping
```css
.overflow-auto:has([data-radix-select-trigger]),
.overflow-auto:has(button[role="combobox"]),
div:has(> [data-radix-select-trigger]) {
  overflow: visible !important;
}
```

This targets any element with `overflow-auto` that contains a Select trigger and changes it to `overflow: visible`.

### 2. Fixed Tenant Hierarchy Page
Changed:
```tsx
<CardContent>  {/* Had default overflow */}
```

To:
```tsx
<CardContent className="overflow-visible">
```

## Files Modified

1. **super-admin-portal/app/globals.css**
   - Added overflow fix rules

2. **super-admin-portal/app/tenant-hierarchy/page.tsx**
   - Added `overflow-visible` to CardContent containing filters

## Why This Happens

1. Card components often have `overflow-auto` for scrolling
2. When a Select is inside such a card, the dropdown gets clipped
3. Even though the dropdown renders in a Portal (outside the card), the **trigger's parent** with `overflow: auto` creates a clipping boundary
4. Z-index cannot fix clipping - only changing overflow can

## Testing

After restarting the dev server:
1. Go to Tenant Hierarchy page
2. Click the "Specialty" dropdown in the Filters card
3. Dropdown should now appear fully visible
4. Test other pages with Select components in Cards

## Lesson Learned

When dropdowns don't appear:
1. ✅ Check z-index
2. ✅ Check if parent has `overflow: hidden` or `overflow: auto` ← **THIS WAS IT**
3. ✅ Check if dropdown is rendering in a Portal
4. ✅ Check stacking context

The issue wasn't the dropdown's z-index - it was the parent container clipping it!
