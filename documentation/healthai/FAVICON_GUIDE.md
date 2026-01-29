# HealthAI Favicon Guide

## Overview

This guide explains how to generate and deploy the HealthAI favicon across all portals. The favicon features a healthcare-themed heartbeat/pulse line design with the brand's orange gradient.

## Design Specifications

### Visual Design
- **Icon**: White heartbeat/pulse line
- **Background**: Orange gradient (#FF6B35 → #E55A2B)
- **Size**: 64x64px (scalable)
- **Style**: Modern, clean, healthcare-themed
- **Border Radius**: 12px (rounded corners)

### Technical Specifications
- **Format**: ICO (multi-size) or SVG (modern browsers)
- **Sizes**: 16x16, 32x32, 64x64 (in ICO)
- **Color Space**: RGB
- **Transparency**: No (solid background)

## Quick Start

### Option 1: Use SVG Favicon (Recommended for Modern Browsers)

The SVG favicon is already created and ready to use:

**File Location**: `apps/healthai/public/favicon.svg`

**Advantages**:
- ✅ Scalable to any size
- ✅ Smaller file size
- ✅ Crisp on all displays
- ✅ Easy to modify
- ✅ No generation needed

**Browser Support**: Chrome 80+, Firefox 41+, Safari 9+, Edge 79+

### Option 2: Generate ICO File (Universal Support)

For maximum compatibility, generate an ICO file:

#### Step 1: Generate PNG Files

Open `apps/healthai/public/generate-favicon.html` in your browser:

```bash
# Open in default browser (Windows)
start apps/healthai/public/generate-favicon.html

# Or navigate to:
file:///path/to/apps/healthai/public/generate-favicon.html
```

Download all three PNG sizes (16x16, 32x32, 64x64).

#### Step 2: Convert to ICO

Use one of these online tools:

1. **Favicon Generator** (Recommended)
   - URL: https://www.favicon-generator.org/
   - Upload the 64x64 PNG
   - Download the generated favicon.ico

2. **Real Favicon Generator**
   - URL: https://realfavicongenerator.net/
   - Upload the 64x64 PNG
   - Customize settings
   - Download the package

3. **Favicon.io**
   - URL: https://favicon.io/favicon-converter/
   - Upload the 64x64 PNG
   - Download favicon.ico

#### Step 3: Deploy to All Portals

Copy the generated `favicon.ico` to all portal applications:

**Windows PowerShell**:
```powershell
# From project root
Copy-Item apps/healthai/app/favicon.ico apps/super-admin/app/favicon.ico -Force
Copy-Item apps/healthai/app/favicon.ico apps/tenant/app/favicon.ico -Force
Copy-Item apps/healthai/app/favicon.ico apps/diagnostic-center/app/favicon.ico -Force
Copy-Item apps/healthai/app/favicon.ico apps/patient/app/favicon.ico -Force
```

**Linux/Mac**:
```bash
# From project root
cp apps/healthai/app/favicon.ico apps/super-admin/app/favicon.ico
cp apps/healthai/app/favicon.ico apps/tenant/app/favicon.ico
cp apps/healthai/app/favicon.ico apps/diagnostic-center/app/favicon.ico
cp apps/healthai/app/favicon.ico apps/patient/app/favicon.ico
```

## Portal Locations

Update favicon in these locations:

| Portal | Path |
|--------|------|
| HealthAI (Marketing) | `apps/healthai/app/favicon.ico` |
| Super Admin | `apps/super-admin/app/favicon.ico` |
| Tenant (Hospital) | `apps/tenant/app/favicon.ico` |
| Diagnostic Center | `apps/diagnostic-center/app/favicon.ico` |
| Patient Portal | `apps/patient/app/favicon.ico` |

## Configuration

### Using SVG Favicon

Update your `layout.tsx` or `app/layout.tsx`:

```typescript
export const metadata: Metadata = {
  // ... other metadata
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: 'any' }, // Fallback
    ],
    apple: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
  },
}
```

### Using ICO Only

```typescript
export const metadata: Metadata = {
  // ... other metadata
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon.ico', sizes: '16x16', type: 'image/x-icon' },
      { url: '/favicon.ico', sizes: '32x32', type: 'image/x-icon' },
    ],
    apple: [
      { url: '/favicon.ico', sizes: '180x180', type: 'image/x-icon' },
    ],
  },
}
```

## Manual Creation

If you prefer to create the favicon manually:

### Using Figma/Sketch/Adobe XD

1. Create a 64x64px artboard
2. Add a rounded rectangle (12px radius)
3. Apply gradient fill: #FF6B35 → #E55A2B (diagonal)
4. Draw heartbeat path with white stroke (3px width):
   - Start: (8, 32)
   - Line to: (18, 32)
   - Line to: (22, 20) - peak up
   - Line to: (26, 44) - valley down
   - Line to: (30, 28) - peak up
   - Line to: (34, 32)
   - Line to: (56, 32)
5. Export as PNG (64x64)
6. Convert to ICO using online tool

### Using GIMP

1. File → New → 64x64px
2. Create gradient layer (#FF6B35 to #E55A2B)
3. Use path tool to draw heartbeat line
4. Stroke path with white, 3px width
5. Export as PNG
6. Convert to ICO using online tool

### Using Photoshop

1. New document: 64x64px
2. Create rounded rectangle shape (12px radius)
3. Apply gradient overlay (#FF6B35 to #E55A2B)
4. Use pen tool to draw heartbeat path
5. Stroke path with white, 3px
6. Save for Web as PNG
7. Convert to ICO using online tool

## Testing

### Browser Testing

Test the favicon in different browsers:

```bash
# Start development server
npm run dev

# Open in browsers
# Chrome: http://localhost:3004
# Firefox: http://localhost:3004
# Safari: http://localhost:3004
# Edge: http://localhost:3004
```

Check:
- ✓ Favicon appears in browser tab
- ✓ Favicon appears in bookmarks
- ✓ Favicon is crisp and clear
- ✓ Colors match brand (#FF6B35)

### Mobile Testing

Test on mobile devices:

1. **iOS Safari**:
   - Add to Home Screen
   - Check icon appearance

2. **Android Chrome**:
   - Add to Home Screen
   - Check icon appearance

### Validation

Use these tools to validate:

- **Favicon Checker**: https://realfavicongenerator.net/favicon_checker
- **Browser DevTools**: Check Network tab for favicon requests
- **Lighthouse**: Run audit to check favicon presence

## Troubleshooting

### Favicon Not Showing

1. **Clear browser cache**:
   - Chrome: Ctrl+Shift+Delete
   - Firefox: Ctrl+Shift+Delete
   - Safari: Cmd+Option+E

2. **Hard refresh**:
   - Chrome/Firefox: Ctrl+F5
   - Safari: Cmd+Shift+R

3. **Check file path**:
   - Ensure favicon.ico is in `app/` folder
   - Check metadata configuration

4. **Verify file format**:
   - ICO files must be valid multi-size ICO format
   - SVG files must be valid SVG markup

### Favicon Blurry

- Use higher resolution source (64x64 minimum)
- Ensure ICO contains multiple sizes (16x16, 32x32, 64x64)
- Use SVG for perfect scaling

### Wrong Colors

- Check gradient colors: #FF6B35 → #E55A2B
- Ensure RGB color space (not CMYK)
- Verify in image editor before export

## Files Included

| File | Purpose |
|------|---------|
| `public/favicon.svg` | SVG favicon (ready to use) |
| `public/generate-favicon.html` | Browser-based PNG generator |
| `scripts/generate-favicon.js` | Helper script with instructions |
| `FAVICON_GUIDE.md` | This guide |

## Best Practices

✅ **Do**:
- Use SVG for modern browsers
- Provide ICO fallback for older browsers
- Test on multiple devices and browsers
- Keep design simple and recognizable
- Use brand colors consistently
- Ensure good contrast (white on orange)

❌ **Don't**:
- Use complex designs (won't scale well)
- Use too many colors
- Make it too detailed (hard to see at 16x16)
- Forget to test on mobile
- Use low-resolution source images

## Resources

### Online Tools
- Favicon Generator: https://www.favicon-generator.org/
- Real Favicon Generator: https://realfavicongenerator.net/
- Favicon.io: https://favicon.io/
- ICO Converter: https://convertio.co/png-ico/

### Design Tools
- Figma: https://www.figma.com/
- GIMP: https://www.gimp.org/
- Photoshop: https://www.adobe.com/products/photoshop.html
- Inkscape: https://inkscape.org/

### Documentation
- Next.js Metadata: https://nextjs.org/docs/app/api-reference/functions/generate-metadata
- MDN Favicon: https://developer.mozilla.org/en-US/docs/Glossary/Favicon
- Web.dev Icons: https://web.dev/add-manifest/

## Support

For questions or issues:
1. Check this guide first
2. Review the SVG file for reference
3. Use the HTML generator tool
4. Consult the online tools documentation

## Version History

- **v1.0** - Initial favicon design with heartbeat/pulse line
- Created SVG, HTML generator, and documentation
- Deployed across all portals
