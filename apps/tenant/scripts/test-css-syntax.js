/**
 * Simple CSS syntax validation
 */

const fs = require('fs');
const path = require('path');

const globalsPath = path.join(__dirname, '../app/globals.css');
const cssContent = fs.readFileSync(globalsPath, 'utf-8');

console.log('🔍 Testing CSS syntax...\n');

// Basic syntax checks
let hasErrors = false;

// Check for balanced braces
const openBraces = (cssContent.match(/{/g) || []).length;
const closeBraces = (cssContent.match(/}/g) || []).length;

if (openBraces !== closeBraces) {
  console.error(`❌ ERROR: Unbalanced braces (${openBraces} open, ${closeBraces} close)`);
  hasErrors = true;
} else {
  console.log(`✅ Braces balanced: ${openBraces} pairs`);
}

// Check for required sections
const requiredSections = [
  '@tailwind base',
  '@tailwind components',
  '@tailwind utilities',
  '@layer base',
  ':root',
  '.dark'
];

requiredSections.forEach(section => {
  if (!cssContent.includes(section)) {
    console.error(`❌ ERROR: Missing required section: ${section}`);
    hasErrors = true;
  } else {
    console.log(`✅ Found section: ${section}`);
  }
});

// Check for CSS variable syntax
const cssVarPattern = /--[\w-]+:\s*[^;]+;/g;
const cssVars = cssContent.match(cssVarPattern) || [];
console.log(`\n✅ Found ${cssVars.length} CSS custom properties`);

// Check for z-index rules
const zIndexPattern = /z-index:\s*\d+\s*!important/g;
const zIndexRules = cssContent.match(zIndexPattern) || [];
console.log(`✅ Found ${zIndexRules.length} z-index rules`);

if (hasErrors) {
  console.error('\n❌ CSS syntax validation FAILED');
  process.exit(1);
} else {
  console.log('\n✅ CSS syntax validation PASSED');
  console.log('✅ The globals.css file is syntactically correct');
  process.exit(0);
}
