const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔧 Safe Auto-Fix: Unused Function Parameters\n');

const rootPath = path.join(__dirname, 'apps', 'diagnostic-center');

// Get all files with unused parameter warnings
function getFilesWithUnusedParams() {
    try {
        const output = execSync(
            'npx eslint apps/diagnostic-center 2>&1',
            { encoding: 'utf8', cwd: __dirname }
        );

        const lines = output.split('\n');
        const files = new Set();

        lines.forEach(line => {
            // Match Windows file paths (C:\path\to\file.ts)
            if (line.match(/^[A-Z]:\\/)) {
                const match = line.match(/^([^:]+\.tsx?):/);
                if (match) {
                    files.add(match[1].trim());
                }
            }
        });

        return Array.from(files);
    } catch (error) {
        // ESLint returns non-zero exit code when there are warnings
        const output = error.stdout || error.stderr || '';
        const lines = output.toString().split('\n');
        const files = new Set();

        lines.forEach(line => {
            // Match Windows file paths (C:\path\to\file.ts)
            if (line.match(/^[A-Z]:\\/)) {
                const match = line.match(/^([^:]+\.tsx?):/);
                if (match) {
                    files.add(match[1].trim());
                }
            }
        });

        return Array.from(files);
    }
}

// Fix unused parameters in a file
function fixUnusedParams(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    const originalContent = content;

    // Get ESLint output for this file
    let eslintOutput;
    try {
        execSync(`npx eslint "${filePath}" --format=json`, {
            encoding: 'utf8',
            cwd: __dirname,
            stdio: 'pipe'
        });
        return { fixed: 0, skipped: true };
    } catch (error) {
        eslintOutput = error.stdout || '[]';
    }

    let results;
    try {
        results = JSON.parse(eslintOutput);
    } catch (e) {
        console.log(`⚠️  Skipped ${path.basename(filePath)} (couldn't parse ESLint output)`);
        return { fixed: 0, skipped: true };
    }

    if (!results[0] || !results[0].messages) {
        return { fixed: 0, skipped: true };
    }

    // Find unused parameter warnings
    const unusedParams = results[0].messages
        .filter(m =>
            m.ruleId === '@typescript-eslint/no-unused-vars' &&
            m.message.includes('unused args must match')
        )
        .map(m => {
            const match = m.message.match(/'([^']+)'/);
            return match ? match[1] : null;
        })
        .filter(Boolean);

    if (unusedParams.length === 0) {
        return { fixed: 0, skipped: true };
    }

    let fixCount = 0;

    // Fix each unused parameter by prefixing with _
    unusedParams.forEach(param => {
        // Match parameter in function signature
        // Patterns: (param, ...) or (param) or (param: Type) or (param: Type, ...)
        const patterns = [
            new RegExp(`\\(([^)]*)\\b${param}\\b([^)]*)\\)`, 'g'),
        ];

        patterns.forEach(pattern => {
            content = content.replace(pattern, (match, before, after) => {
                // Only replace if not already prefixed with _
                if (!before.includes(`_${param}`) && !after.includes(`_${param}`)) {
                    const newMatch = match.replace(
                        new RegExp(`\\b${param}\\b`, 'g'),
                        `_${param}`
                    );
                    if (newMatch !== match) {
                        fixCount++;
                    }
                    return newMatch;
                }
                return match;
            });
        });
    });

    if (content !== originalContent && fixCount > 0) {
        // Write the changes
        fs.writeFileSync(filePath, content, 'utf8');

        // Verify TypeScript still compiles
        try {
            execSync('npx tsc --noEmit --project apps/diagnostic-center/tsconfig.json', {
                stdio: 'pipe',
                cwd: __dirname
            });

            const relativePath = path.relative(rootPath, filePath);
            console.log(`✅ Fixed ${relativePath}: ${fixCount} unused parameters`);
            return { fixed: fixCount, skipped: false };

        } catch (error) {
            // Rollback if TypeScript compilation fails
            fs.writeFileSync(filePath, originalContent, 'utf8');
            console.log(`❌ Skipped ${path.basename(filePath)} (would break TypeScript)`);
            return { fixed: 0, skipped: true };
        }
    }

    return { fixed: 0, skipped: true };
}

// Main execution
const files = getFilesWithUnusedParams();
console.log(`Found ${files.length} files to check\n`);

let totalFixed = 0;
let filesModified = 0;

files.slice(0, 10).forEach(file => {  // Start with first 10 files
    const result = fixUnusedParams(file);
    if (!result.skipped && result.fixed > 0) {
        totalFixed += result.fixed;
        filesModified++;
    }
});

console.log(`\n═══════════════════════════════════════════════════`);
console.log(`RESULTS`);
console.log(`═══════════════════════════════════════════════════`);
console.log(`✅ Files modified: ${filesModified}`);
console.log(`✅ Parameters fixed: ${totalFixed}`);
console.log(`═══════════════════════════════════════════════════\n`);

if (filesModified > 0) {
    console.log('Next steps:');
    console.log('1. Run: node verify-safety.js');
    console.log('2. If passes: git add . && git commit -m "fix: prefix unused parameters with underscore"');
    console.log('3. Run this script again to fix more files\n');
} else {
    console.log('No unused parameters found or all fixes would break TypeScript.\n');
}
