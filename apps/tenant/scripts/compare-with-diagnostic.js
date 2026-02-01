/**
 * Compare tenant portal globals.css with diagnostic center globals.css
 */

const fs = require('fs');
const path = require('path');

const tenantPath = path.join(__dirname, '../app/globals.css');
const diagnosticPath = path.join(__dirname, '../../diagnostic-center/app/globals.css');

const tenantCss = fs.readFileSync(tenantPath, 'utf-8');
const diagnosticCss = fs.readFileSync(diagnosticPath, 'utf-8');

console.log('🔍 Comparing tenant portal with diagnostic center...\n');

// Extract CSS variables from a section
function extractVariables(css, sectionName) {
  const sectionRegex = sectionName === ':root' 
    ? /:root\s*{([^}]+)}/s
    : /\.dark\s*{([^}]+)}/s;
  
  const match = css.match(sectionRegex);
  if (!match) return {};
  
  const vars = {};
  const varPattern = /--([\w-]+):\s*([^;]+);/g;
  let varMatch;
  
  while ((varMatch = varPattern.exec(match[1])) !== null) {
    vars[varMatch[1]] = varMatch[2].trim();
  }
  
  return vars;
}

// Extract z-index rules
function extractZIndexRules(css) {
  const rules = {};
  const pattern = /\[([^\]]+)\]\s*{[^}]*z-index:\s*(\d+)/g;
  let match;
  
  while ((match = pattern.exec(css)) !== null) {
    rules[match[1]] = match[2];
  }
  
  return rules;
}

let allMatch = true;

// Compare :root variables
console.log('📋 Comparing :root variables...');
const tenantRoot = extractVariables(tenantCss, ':root');
const diagnosticRoot = extractVariables(diagnosticCss, ':root');

const rootKeys = new Set([...Object.keys(tenantRoot), ...Object.keys(diagnosticRoot)]);
let rootMatches = 0;
let rootDifferences = 0;

rootKeys.forEach(key => {
  if (tenantRoot[key] === diagnosticRoot[key]) {
    rootMatches++;
  } else {
    console.log(`  ❌ --${key}:`);
    console.log(`     Tenant:     ${tenantRoot[key] || 'MISSING'}`);
    console.log(`     Diagnostic: ${diagnosticRoot[key] || 'MISSING'}`);
    rootDifferences++;
    allMatch = false;
  }
});

console.log(`  ✅ ${rootMatches} variables match`);
if (rootDifferences > 0) {
  console.log(`  ❌ ${rootDifferences} differences found`);
}

// Compare .dark variables
console.log('\n📋 Comparing .dark variables...');
const tenantDark = extractVariables(tenantCss, '.dark');
const diagnosticDark = extractVariables(diagnosticCss, '.dark');

const darkKeys = new Set([...Object.keys(tenantDark), ...Object.keys(diagnosticDark)]);
let darkMatches = 0;
let darkDifferences = 0;

darkKeys.forEach(key => {
  if (tenantDark[key] === diagnosticDark[key]) {
    darkMatches++;
  } else {
    console.log(`  ❌ --${key}:`);
    console.log(`     Tenant:     ${tenantDark[key] || 'MISSING'}`);
    console.log(`     Diagnostic: ${diagnosticDark[key] || 'MISSING'}`);
    darkDifferences++;
    allMatch = false;
  }
});

console.log(`  ✅ ${darkMatches} variables match`);
if (darkDifferences > 0) {
  console.log(`  ❌ ${darkDifferences} differences found`);
}

// Compare z-index rules
console.log('\n📋 Comparing z-index rules...');
const tenantZIndex = extractZIndexRules(tenantCss);
const diagnosticZIndex = extractZIndexRules(diagnosticCss);

const zIndexKeys = new Set([...Object.keys(tenantZIndex), ...Object.keys(diagnosticZIndex)]);
let zIndexMatches = 0;
let zIndexDifferences = 0;

zIndexKeys.forEach(key => {
  if (tenantZIndex[key] === diagnosticZIndex[key]) {
    zIndexMatches++;
  } else {
    console.log(`  ❌ [${key}]:`);
    console.log(`     Tenant:     ${tenantZIndex[key] || 'MISSING'}`);
    console.log(`     Diagnostic: ${diagnosticZIndex[key] || 'MISSING'}`);
    zIndexDifferences++;
    allMatch = false;
  }
});

console.log(`  ✅ ${zIndexMatches} z-index rules match`);
if (zIndexDifferences > 0) {
  console.log(`  ❌ ${zIndexDifferences} differences found`);
}

// Check body styles
console.log('\n📋 Comparing body styles...');
const bodyStylesMatch = 
  tenantCss.includes('font-size: 16px') === diagnosticCss.includes('font-size: 16px') &&
  tenantCss.includes('line-height: 1.6') === diagnosticCss.includes('line-height: 1.6');

if (bodyStylesMatch) {
  console.log('  ✅ Body styles match (font-size: 16px, line-height: 1.6)');
} else {
  console.log('  ❌ Body styles differ');
  allMatch = false;
}

// Final result
console.log('\n' + '='.repeat(60));
if (allMatch) {
  console.log('✅ SUCCESS: Tenant portal globals.css matches diagnostic center!');
  console.log('✅ All CSS custom properties are identical');
  console.log('✅ All z-index rules are identical');
  console.log('✅ Body styles are identical');
  process.exit(0);
} else {
  console.log('❌ DIFFERENCES FOUND: Tenant portal does not fully match diagnostic center');
  process.exit(1);
}
