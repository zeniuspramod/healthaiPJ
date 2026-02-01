/**
 * Script to automatically remove unused imports and variables
 * Uses TypeScript compiler output to identify and remove unused declarations
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔍 Analyzing unused imports and variables...\n');

// Run TypeScript compiler to get unused declarations
let tscOutput;
try {
    execSync('npx tsc --noEmit --noUnusedLocals --noUnusedParameters', {
        encoding: 'utf-8',
        stdio: 'pipe'
    });
} catch (error) {
    tscOutput = error.stdout + error.stderr;
}

// Parse the output
const unusedPattern = /^([^(]+)\((\d+),(\d+)\): error TS6133: '([^']+)' is declared but/gm;
const matches = [...tscOutput.matchAll(unusedPattern)];

console.log(`Found ${matches.length} unused declarations\n`);

// Group by file
const fileGroups = {};
matches.forEach(match => {
    const [, file, line, col, varName] = match;
    // Only process files in apps/tenant (not packages)
    if (!file.startsWith('app') && !file.startsWith('components') && !file.startsWith('lib')) {
        return;
    }
    
    if (!fileGroups[file]) {
        fileGroups[file] = [];
    }
    
    fileGroups[file].push({
        line: parseInt(line),
        column: parseInt(col),
        variable: varName
    });
});

const filesInTenant = Object.keys(fileGroups);
console.log(`Files in tenant app with unused declarations: ${filesInTenant.length}\n`);

// Sort files by number of issues
const sortedFiles = Object.entries(fileGroups)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 20);

console.log('Top 20 files with most unused declarations:');
sortedFiles.forEach(([file, issues]) => {
    console.log(`  ${file}: ${issues.length} unused`);
});

console.log('\n📝 Summary saved to unused-imports-summary.json');
fs.writeFileSync(
    'unused-imports-summary.json',
    JSON.stringify({ total: filesInTenant.length, files: fileGroups }, null, 2)
);

console.log('\n✅ Analysis complete!');
console.log('\n💡 To fix these automatically, consider using:');
console.log('   - VS Code: "Organize Imports" command');
console.log('   - ESLint with --fix flag (after enabling unused-vars rule)');
console.log('   - Manual review of top files listed above');
