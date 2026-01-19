const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🤖 Automated Safe Linting Cleanup\n');
console.log('This will fix linting warnings in batches with safety checks.\n');

const rootPath = path.join(__dirname, 'apps', 'diagnostic-center');

// Get all TypeScript/TSX files
function getAllTsFiles(dir, fileList = []) {
    const files = fs.readdirSync(dir);

    files.forEach(file => {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);

        if (stat.isDirectory()) {
            // Skip these directories
            if (['node_modules', '.next', 'dist', 'build', 'scripts', '__tests__'].includes(file)) {
                return;
            }
            getAllTsFiles(filePath, fileList);
        } else if (file.endsWith('.ts') || file.endsWith('.tsx')) {
            // Skip test files
            if (!file.includes('.test.') && !file.includes('.spec.')) {
                fileList.push(filePath);
            }
        }
    });

    return fileList;
}

// Fix unused imports in a file
function fixUnusedImports(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    const originalContent = content;
    const lines = content.split('\n');
    let modified = false;

    // Pattern to match import statements
    const importRegex = /^import\s+(?:{([^}]+)}|(\w+))\s+from\s+['"]([^'"]+)['"]/;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const match = line.match(importRegex);

        if (match) {
            const namedImports = match[1];
            const defaultImport = match[2];
            const modulePath = match[3];

            if (namedImports) {
                // Check each named import
                const imports = namedImports.split(',').map(imp => imp.trim());
                const usedImports = imports.filter(imp => {
                    const importName = imp.split(' as ')[0].trim();
                    // Check if import is used in the file (simple check)
                    const restOfFile = lines.slice(i + 1).join('\n');
                    return restOfFile.includes(importName);
                });

                if (usedImports.length === 0) {
                    // Remove entire import line
                    lines[i] = '';
                    modified = true;
                } else if (usedImports.length < imports.length) {
                    // Keep only used imports
                    lines[i] = `import { ${usedImports.join(', ')} } from '${modulePath}'`;
                    modified = true;
                }
            }
        }
    }

    if (modified) {
        content = lines.join('\n');
        // Remove consecutive empty lines
        content = content.replace(/\n\n\n+/g, '\n\n');
        return content;
    }

    return null;
}

// Fix unused parameters by prefixing with _
function fixUnusedParameters(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    const originalContent = content;
    let modified = false;

    // Common patterns for unused parameters
    const patterns = [
        // Function parameters: function name(param)
        /\bfunction\s+\w+\s*\(([^)]+)\)/g,
        // Arrow functions: (param) =>
        /\(([^)]+)\)\s*=>/g,
        // Method definitions: methodName(param)
        /\b\w+\s*\(([^)]+)\)\s*{/g,
    ];

    // This is a simplified approach - just prefix common unused param names
    const commonUnusedParams = ['req', 'request', 'res', 'response', 'next', 'event', 'e'];

    commonUnusedParams.forEach(param => {
        // Only replace if it's a parameter (followed by : or , or ))
        const regex = new RegExp(`\\b${param}\\b(?=\\s*[,:\\)])`, 'g');
        const newContent = content.replace(regex, (match, offset) => {
            // Check if already prefixed
            if (content[offset - 1] === '_') {
                return match;
            }
            // Check if it's actually used in the function body
            // This is a simple heuristic - if the param appears more than once, it's probably used
            const occurrences = (content.match(new RegExp(`\\b${param}\\b`, 'g')) || []).length;
            if (occurrences === 1) {
                modified = true;
                return `_${match}`;
            }
            return match;
        });

        if (newContent !== content) {
            content = newContent;
        }
    });

    if (modified) {
        return content;
    }

    return null;
}

// Process a single file
function processFile(filePath) {
    const originalContent = fs.readFileSync(filePath, 'utf8');
    let content = originalContent;
    let changes = [];

    // Try fixing unused imports
    const withoutUnusedImports = fixUnusedImports(filePath);
    if (withoutUnusedImports) {
        content = withoutUnusedImports;
        changes.push('removed unused imports');
    }

    // Try fixing unused parameters
    if (content) {
        fs.writeFileSync(filePath, content, 'utf8');
    }

    const withoutUnusedParams = fixUnusedParameters(filePath);
    if (withoutUnusedParams) {
        content = withoutUnusedParams;
        changes.push('prefixed unused parameters');
    }

    if (changes.length > 0) {
        // Write changes
        fs.writeFileSync(filePath, content, 'utf8');

        // Verify TypeScript still compiles
        try {
            execSync('npx tsc --noEmit --project apps/diagnostic-center/tsconfig.json', {
                stdio: 'pipe',
                cwd: __dirname
            });

            const relativePath = path.relative(rootPath, filePath);
            console.log(`✅ ${relativePath}: ${changes.join(', ')}`);
            return { success: true, changes: changes.length };
        } catch (error) {
            // Rollback
            fs.writeFileSync(filePath, originalContent, 'utf8');
            console.log(`⚠️  Skipped ${path.basename(filePath)} (would break TypeScript)`);
            return { success: false, changes: 0 };
        }
    }

    return { success: false, changes: 0 };
}

// Main execution
console.log('📁 Scanning for TypeScript files...\n');
const allFiles = getAllTsFiles(rootPath);
console.log(`Found ${allFiles.length} files to process\n`);

let totalFixed = 0;
let filesModified = 0;
let batchSize = 10;

console.log(`Processing in batches of ${batchSize}...\n`);

for (let i = 0; i < Math.min(allFiles.length, 50); i++) {  // Process first 50 files
    const file = allFiles[i];
    const result = processFile(file);

    if (result.success) {
        filesModified++;
        totalFixed += result.changes;
    }

    // Every 10 files, show progress
    if ((i + 1) % batchSize === 0) {
        console.log(`\n--- Processed ${i + 1}/${Math.min(allFiles.length, 50)} files ---\n`);
    }
}

console.log('\n═══════════════════════════════════════════════════');
console.log('BATCH RESULTS');
console.log('═══════════════════════════════════════════════════');
console.log(`✅ Files modified: ${filesModified}`);
console.log(`✅ Total fixes applied: ${totalFixed}`);
console.log('═══════════════════════════════════════════════════\n');

if (filesModified > 0) {
    console.log('✅ Changes applied successfully!');
    console.log('\nNext steps:');
    console.log('1. Review changes: git diff');
    console.log('2. Commit: git add . && git commit -m "fix: automated linting cleanup batch"');
    console.log('3. Run this script again to process more files\n');
} else {
    console.log('ℹ️  No safe fixes found in this batch.\n');
}
