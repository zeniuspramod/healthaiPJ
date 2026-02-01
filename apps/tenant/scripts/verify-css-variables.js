/**
 * Verification script for CSS custom properties
 * Ensures all required CSS variables are defined in globals.css
 */

const fs = require('fs');
const path = require('path');

const globalsPath = path.join(__dirname, '../app/globals.css');
const cssContent = fs.readFileSync(globalsPath, 'utf-8');

// Required CSS variables for light mode
const requiredLightVars = [
  '--background',
  '--foreground',
  '--card',
  '--card-foreground',
  '--popover',
  '--popover-foreground',
  '--primary',
  '--primary-foreground',
  '--secondary',
  '--secondary-foreground',
  '--muted',
  '--muted-foreground',
  '--accent',
  '--accent-foreground',
  '--destructive',
  '--destructive-foreground',
  '--border',
  '--input',
  '--ring',
  '--radius',
  '--sidebar',
  '--sidebar-foreground',
  '--sidebar-primary',
  '--sidebar-primary-foreground',
  '--sidebar-accent',
  '--sidebar-accent-foreground',
  '--sidebar-border',
  '--sidebar-ring'
];

// Required CSS variables for dark mode (excluding --radius which is only in :root)
const requiredDarkVars = [
  '--background',
  '--foreground',
  '--card',
  '--card-foreground',
  '--popover',
  '--popover-foreground',
  '--primary',
  '--primary-foreground',
  '--secondary',
  '--secondary-foreground',
  '--muted',
  '--muted-foreground',
  '--accent',
  '--accent-foreground',
  '--destructive',
  '--destructive-foreground',
  '--border',
  '--input',
  '--ring',
  '--chart-1',
  '--chart-2',
  '--chart-3',
  '--chart-4',
  '--chart-5',
  '--sidebar',
  '--sidebar-foreground',
  '--sidebar-primary',
  '--sidebar-primary-foreground',
  '--sidebar-accent',
  '--sidebar-accent-foreground',
  '--sidebar-border',
  '--sidebar-ring'
];

// Required z-index rules
const requiredZIndexRules = [
  { selector: '[data-radix-popper-content-wrapper]', value: '9999' },
  { selector: '[data-radix-dialog-overlay]', value: '9998' },
  { selector: '[data-radix-dialog-content]', value: '9999' },
  { selector: '[data-radix-select-viewport]', value: '9999' },
  { selector: '[data-radix-dropdown-menu-content]', value: '9999' }
];

console.log('🔍 Verifying CSS custom properties...\n');

let hasErrors = false;

// Check light mode variables
console.log('✓ Checking light mode variables (:root)');
const rootSection = cssContent.match(/:root\s*{[^}]+}/s);
if (!rootSection) {
  console.error('❌ ERROR: :root section not found');
  hasErrors = true;
} else {
  requiredLightVars.forEach(varName => {
    if (!rootSection[0].includes(varName)) {
      console.error(`❌ ERROR: Missing variable ${varName} in :root`);
      hasErrors = true;
    }
  });
}

// Check dark mode variables
console.log('✓ Checking dark mode variables (.dark)');
const darkSection = cssContent.match(/\.dark\s*{[^}]+}/s);
if (!darkSection) {
  console.error('❌ ERROR: .dark section not found');
  hasErrors = true;
} else {
  requiredDarkVars.forEach(varName => {
    if (!darkSection[0].includes(varName)) {
      console.error(`❌ ERROR: Missing variable ${varName} in .dark`);
      hasErrors = true;
    }
  });
}

// Check z-index rules
console.log('✓ Checking z-index rules');
requiredZIndexRules.forEach(rule => {
  const searchString = `${rule.selector}`;
  const zIndexString = `z-index: ${rule.value}`;
  
  if (!cssContent.includes(searchString) || !cssContent.includes(zIndexString)) {
    console.error(`❌ ERROR: Missing or incorrect z-index for ${rule.selector} (expected ${rule.value})`);
    hasErrors = true;
  }
});

// Check body styles
console.log('✓ Checking body styles');
if (!cssContent.includes('font-size: 16px')) {
  console.error('❌ ERROR: Missing font-size: 16px in body');
  hasErrors = true;
}
if (!cssContent.includes('line-height: 1.6')) {
  console.error('❌ ERROR: Missing line-height: 1.6 in body');
  hasErrors = true;
}

if (hasErrors) {
  console.error('\n❌ CSS verification FAILED');
  process.exit(1);
} else {
  console.log('\n✅ All CSS custom properties verified successfully!');
  console.log('✅ Light mode variables: OK');
  console.log('✅ Dark mode variables: OK');
  console.log('✅ Z-index rules: OK');
  console.log('✅ Body styles: OK');
  process.exit(0);
}
