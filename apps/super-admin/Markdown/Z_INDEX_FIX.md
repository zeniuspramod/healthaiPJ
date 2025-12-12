# Z-Index Fix for Dropdown Overlays

## Date: December 8, 2025

## Problem

Dropdown menus (Select components) and the avatar dropdown were appearing BEHIND buttons and other page elements, causing severe usability issues.

### Affected Areas
1. **Avatar Dropdown** - "My Account" menu appeared behind "Create Tenant" button
2. **Tenant Hierarchy Filters** - Organization Type and Specialty dropdowns appeared behind each other
3. **Tenants Page** - Filter dropdowns overlapped incorrectly

## Root Cause

Radix UI components (used by the shared UI library) render dropdown content in React portals. These portals need explicit z-index values to appear above other page content. Without proper z-index management, the browser's default stacking context caused dropdowns to appear behind buttons and other elements.

## Solution

Added explicit z-index rules in `app/globals.css` for all Radix UI portal elements:

```css
/* Fix z-index for Radix UI portals */
[data-radix-popper-content-wrapper] {
  z-index: 9999 !important;
}

[data-radix-select-viewport] {
  z-index: 9999 !important;
}

[data-radix-dropdown-menu-content] {
  z-index: 9999 !important;
}

[data-radix-dialog-overlay] {
  z-index: 9998 !important;
}

[data-radix-dialog-content] {
  z-index: 9999 !important;
}
```

## Why This Works

1. **Radix UI Portals**: Radix UI renders dropdown content outside the normal DOM hierarchy using React portals
2. **Z-Index Stacking**: Without explicit z-index, portals use browser default stacking (z-index: auto)
3. **Button Z-Index**: Buttons and other interactive elements often have implicit z-index values
4. **Solution**: Setting portal z-index to 9999 ensures they always appear on top

## Files Modified

1. **super-admin-portal/app/globals.css**
   - Added z-index rules for Radix UI portals
   - Used `!important` to override any component-level styles

## Testing

### Before Fix
- ❌ Avatar dropdown hidden behind "Create Tenant" button
- ❌ Filter dropdowns overlapping each other
- ❌ Dropdown options not clickable

### After Fix
- ✅ Avatar dropdown appears above all content
- ✅ Filter dropdowns stack correctly
- ✅ All dropdown options clickable
- ✅ No visual overlap issues

## Build Status

```bash
npm run build
```
**Result**: ✅ Compiled successfully

## Verification Steps

1. **Start dev server**
   ```bash
   cd super-admin-portal
   npm run dev
   ```

2. **Test Avatar Dropdown**
   - Click avatar in top-right
   - Dropdown should appear above "Create Tenant" button
   - "Log out" option should be clickable

3. **Test Tenant Hierarchy**
   - Navigate to `/tenant-hierarchy`
   - Click "Organization Type" dropdown
   - Options should appear above "Specialty" dropdown
   - Both dropdowns should be fully functional

4. **Test Tenants Page**
   - Navigate to `/tenants`
   - Click any filter dropdown
   - Options should appear above table content
   - All options should be clickable

## Technical Details

### Z-Index Hierarchy
- **9999**: Dropdown content, dialog content
- **9998**: Dialog overlay (backdrop)
- **50**: Header (sticky)
- **40**: Mobile menu overlay
- **Auto**: Regular page content

### Radix UI Data Attributes
- `[data-radix-popper-content-wrapper]`: Wrapper for positioned content
- `[data-radix-select-viewport]`: Select dropdown viewport
- `[data-radix-dropdown-menu-content]`: Dropdown menu content
- `[data-radix-dialog-overlay]`: Dialog backdrop
- `[data-radix-dialog-content]`: Dialog content

## Why !important is Necessary

The `!important` flag is required because:
1. Radix UI components may have inline styles
2. Component library may set z-index values
3. Ensures consistent behavior across all pages
4. Prevents future CSS conflicts

## Alternative Solutions Considered

### 1. Component-Level Z-Index
**Rejected**: Would require modifying every Select/Dropdown component
**Why**: Not scalable, easy to miss components

### 2. Tailwind Z-Index Classes
**Rejected**: Radix UI portals don't accept className props for portal content
**Why**: Portals render outside component tree

### 3. CSS Modules
**Rejected**: Global issue requires global solution
**Why**: Portals render at document root

### 4. Inline Styles
**Rejected**: Can't target portal elements from parent components
**Why**: Portals are outside parent DOM

## Best Practices

### When Adding New Dropdowns
1. Use shared UI components (Select, DropdownMenu)
2. No additional z-index styling needed
3. Global CSS handles portal z-index

### When Adding New Dialogs
1. Use shared UI Dialog component
2. Overlay will automatically use z-index 9998
3. Content will automatically use z-index 9999

### When Adding New Popovers
1. Use shared UI Popover component
2. Content will automatically use z-index 9999

## Known Limitations

1. **Maximum Z-Index**: Using 9999 as maximum
   - Should be sufficient for most use cases
   - If you need higher, consider restructuring

2. **!important Usage**: Required for reliability
   - Makes it harder to override if needed
   - Document any exceptions clearly

3. **Global Scope**: Affects all Radix UI components
   - Intentional for consistency
   - Be aware when debugging z-index issues

## Future Improvements

1. **CSS Variables**: Consider using CSS variables for z-index values
   ```css
   :root {
     --z-dropdown: 9999;
     --z-dialog: 9999;
     --z-overlay: 9998;
   }
   ```

2. **Tailwind Config**: Add z-index utilities to Tailwind config
   ```js
   theme: {
     extend: {
       zIndex: {
         'dropdown': '9999',
         'dialog': '9999',
         'overlay': '9998',
       }
     }
   }
   ```

3. **Documentation**: Add z-index guidelines to component library docs

## Conclusion

The z-index fix resolves all dropdown overlay issues by:
- ✅ Setting explicit z-index for Radix UI portals
- ✅ Using !important for reliability
- ✅ Maintaining consistent stacking context
- ✅ Requiring no component-level changes

All dropdown menus now work correctly across the entire portal.

## Related Issues

- Avatar dropdown overlay - FIXED
- Tenant hierarchy filter overlays - FIXED
- Tenants page filter overlays - FIXED
- All Select component overlays - FIXED
- All DropdownMenu overlays - FIXED

## Support

If dropdown issues persist:
1. Clear browser cache
2. Hard refresh (Ctrl+Shift+R)
3. Check browser DevTools for z-index conflicts
4. Verify globals.css is loaded
5. Check for custom CSS overriding global styles
