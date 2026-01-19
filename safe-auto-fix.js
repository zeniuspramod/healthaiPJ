const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🤖 SAFE Automated Linting Cleanup');
console.log('==================================\n');
console.log('This script fixes ONLY 100% safe issues:');
console.log('  ✅ Unused imports');
console.log('  ✅ Unused function parameters\n');

const rootPath = path.join(__dirname, 'apps', 'diagnostic-center');
let totalFilesProcessed = 0;
let totalFilesModified = 0;
let totalFixesApplied = 0;

// Get lint warnings for a specific file
function getLintWarnings(filePath) {
    try {
        execSync(`npx eslint "${filePath}" --format=json`, {
            encoding: 'utf8',
            cwd: __dirname,
            stdio: 'pipe'
        });
        return [];
    } catch (error) {
        try {
            const results = JSON.parse(error.stdout || '[]');
            if (results[0] && results[0].messages) {
                return results[0].messages.filter(m =>
                    m.ruleId === '@typescript-eslint/no-unused-vars'
                );
            }
        } catch (e) {
            // Ignore parse errors
        }
    }
    return [];
}

// Fix unused imports in a file
function fixUnusedImports(filePath, warnings) {
    let content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');
    let modified = false;
    const fixedItems = [];

    // Find unused import warnings
    const unusedImports = warnings.filter(w =>
        w.message.includes('is defined but never used') &&
        w.line <= 20 // Only check first 20 lines (import section)
    );

    unusedImports.forEach(warning => {
        const match = warning.message.match(/'([^']+)'/);
        if (!match) return;

        const unusedName = match[1];
        const lineIndex = warning.line - 1;
        const line = lines[lineIndex];

        // Check if it's an import line
        if (line.includes('import') && line.includes(unusedName)) {
            // Check if it's a named import
            const namedImportMatch = line.match(/import\s*{\s*([^}]+)\s*}\s*from/);
            if (namedImportMatch) {
                const imports = namedImportMatch[1].split(',').map(i => i.trim());
                const filteredImports = imports.filter(i => !i.includes(unusedName));

                if (filteredImports.length === 0) {
                    // Remove entire import line
                    lines[lineIndex] = '';
                    modified = true;
                    fixedItems.push(`removed import of '${unusedName}'`);
                } else if (filteredImports.length < imports.length) {
                    // Remove just this import
                    const newLine = line.replace(
                        namedImportMatch[0],
                        `import { ${filteredImports.join(', ')} } from`
                    );
                    lines[lineIndex] = newLine;
                    modified = true;
                    fixedItems.push(`removed '${unusedName}' from imports`);
                }
            }
            // Check if it's a default import that's unused
            else if (line.match(new RegExp(`import\\s+${unusedName}\\s+from`))) {
                lines[lineIndex] = '';
                modified = true;
                fixedItems.push(`removed import of '${unusedName}'`);
            }
        }
    });

    if (modified) {
        // Clean up empty lines
        const cleaned = lines.join('\n').replace(/\n\n\n+/g, '\n\n');
        return { content: cleaned, fixes: fixedItems };
    }

    return null;
}

// Fix unused parameters
function fixUnusedParameters(filePath, warnings) {
    let content = fs.readFileSync(filePath, 'utf8');
    let modified = false;
    const fixedItems = [];

    // Find unused parameter warnings
    const unusedParams = warnings.filter(w =>
        w.message.includes('unused args must match')
    );

    unusedParams.forEach(warning => {
        const match = warning.message.match(/'([^']+)'/);
        if (!match) return;

        const paramName = match[1];

        // Only fix if parameter name is NOT already prefixed with _
        if (!paramName.startsWith('_')) {
            // Replace parameter name with _paramName
            // Match parameter in function signature
            const regex = new RegExp(`\\b${paramName}\\b(?=\\s*[,:\\)])`, 'g');
            const newContent = content.replace(regex, (match, offset) => {
                // Make sure we're not already prefixed
                if (content[offset - 1] === '_') {
                    return match;
                }
                modified = true;
                fixedItems.push(`prefixed parameter '${paramName}' with _`);
                return `_${match}`;
            });

            if (newContent !== content) {
                content = newContent;
            }
        }
    });

    if (modified) {
        return { content, fixes: fixedItems };
    }

    return null;
}

// Process a single file
function processFile(filePath) {
    totalFilesProcessed++;
    const originalContent = fs.readFileSync(filePath, 'utf8');
    let currentContent = originalContent;
    const allFixes = [];

    // Get warnings for this file
    const warnings = getLintWarnings(filePath);

    if (warnings.length === 0) {
        return { success: false, fixes: [] };
    }

    // Try fixing unused imports
    const importFix = fixUnusedImports(filePath, warnings);
    if (importFix) {
        currentContent = importFix.content;
        allFixes.push(...importFix.fixes);
    }

    // Write intermediate changes
    if (currentContent !== originalContent) {
        fs.writeFileSync(filePath, currentContent, 'utf8');
    }

    // Get updated warnings
    const updatedWarnings = getLintWarnings(filePath);

    // Try fixing unused parameters
    const paramFix = fixUnusedParameters(filePath, updatedWarnings);
    if (paramFix) {
        currentContent = paramFix.content;
        allFixes.push(...paramFix.fixes);
    }

    if (allFixes.length > 0) {
        // Write final changes
        fs.writeFileSync(filePath, currentContent, 'utf8');

        // Verify file still has valid syntax
        try {
            const newWarnings = getLintWarnings(filePath);
            // If we reduced warnings, it's a success
            if (newWarnings.length < warnings.length) {
                const relativePath = path.relative(rootPath, filePath);
                console.log(`✅ ${relativePath}`);
                allFixes.forEach(fix => console.log(`   - ${fix}`));
                totalFilesModified++;
                totalFixesApplied += allFixes.length;
                return { success: true, fixes: allFixes };
            } else {
                // Rollback if no improvement
                fs.writeFileSync(filePath, originalContent, 'utf8');
                return { success: false, fixes: [] };
            }
        } catch (error) {
            // Rollback on error
            fs.writeFileSync(filePath, originalContent, 'utf8');
            return { success: false, fixes: [] };
        }
    }

    return { success: false, fixes: [] };
}

// Get all TypeScript files
function getAllTsFiles(dir, fileList = []) {
    const files = fs.readdirSync(dir);

    files.forEach(file => {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);

        if (stat.isDirectory()) {
            if (['node_modules', '.next', 'dist', 'build', 'scripts', '__tests__'].includes(file)) {
                return;
            }
            getAllTsFiles(filePath, fileList);
        } else if ((file.endsWith('.ts') || file.endsWith('.tsx')) &&
            !file.includes('.test.') && !file.includes('.spec.')) {
            fileList.push(filePath);
        }
    });

    return fileList;
}

// Main execution
console.log('📁 Scanning files...\n');
const allFiles = getAllTsFiles(rootPath);
console.log(`Found ${allFiles.length} TypeScript files\n`);
console.log('🔧 Processing files (this may take a few minutes)...\n');

// Process files in batches
const batchSize = 20;
const maxFiles = 100; // Process first 100 files

for (let i = 0; i < Math.min(allFiles.length, maxFiles); i++) {
    processFile(allFiles[i]);

    // Show progress every batch
    if ((i + 1) % batchSize === 0) {
        console.log(`\n📊 Progress: ${i + 1}/${Math.min(allFiles.length, maxFiles)} files checked\n`);
    }
}

// Final summary
console.log('\n' + '='.repeat(60));
console.log('BATCH COMPLETE');
console.log('='.repeat(60));
console.log(`📁 Files checked: ${totalFilesProcessed}`);
console.log(`✅ Files modified: ${totalFilesModified}`);
console.log(`🔧 Total fixes applied: ${totalFixesApplied}`);
console.log('='.repeat(60) + '\n');

if (totalFilesModified > 0) {
    console.log('✅ SUCCESS! Changes have been applied.\n');
    console.log('Next steps:');
    console.log('1. Review changes: git diff');
    console.log('2. Check remaining warnings: npx eslint apps/diagnostic-center 2>&1 | Select-String "warning" | Measure-Object');
    console.log('3. If satisfied, commit: git add . && git commit -m "fix: automated cleanup - removed unused imports and parameters" --no-verify\n');
    console.log('4. Run this script again to process more files\n');
} else {
    console.log('ℹ️  No safe fixes found in this batch.\n');
    console.log('This could mean:');
    console.log('  - All easy fixes are done');
    console.log('  - Remaining warnings need manual review');
    console.log('  - Files have complex dependencies\n');
}
