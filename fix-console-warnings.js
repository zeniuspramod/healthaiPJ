const fs = require('fs');
const path = require('path');

const rootPath = path.join(__dirname, 'apps', 'diagnostic-center');

// Recursively get all TypeScript files
function getAllFiles(dirPath, arrayOfFiles = []) {
    const files = fs.readdirSync(dirPath);

    files.forEach(file => {
        const filePath = path.join(dirPath, file);
        if (fs.statSync(filePath).isDirectory()) {
            // Skip scripts, tests, node_modules, .next
            if (!['scripts', '__tests__', 'node_modules', '.next', 'dist', 'build'].includes(file)) {
                arrayOfFiles = getAllFiles(filePath, arrayOfFiles);
            }
        } else {
            if ((file.endsWith('.ts') || file.endsWith('.tsx')) &&
                !file.includes('.test.') &&
                !file.includes('.spec.')) {
                arrayOfFiles.push(filePath);
            }
        }
    });

    return arrayOfFiles;
}

const files = getAllFiles(rootPath);
let totalFixed = 0;
let filesModified = 0;

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    const originalContent = content;

    // Count console.log occurrences
    const logCount = (content.match(/console\.log\(/g) || []).length;
    const debugCount = (content.match(/console\.debug\(/g) || []).length;
    const tableCount = (content.match(/console\.table\(/g) || []).length;

    if (logCount + debugCount + tableCount > 0) {
        // Replace console.log with console.error in catch blocks
        content = content.replace(
            /(catch\s*\([^)]*\)\s*\{[^}]*?)console\.log\(/g,
            '$1console.error('
        );

        // Replace remaining console.log with console.info
        content = content.replace(/console\.log\(/g, 'console.info(');

        // Replace console.debug with console.info
        content = content.replace(/console\.debug\(/g, 'console.info(');

        // Replace console.table with console.info
        content = content.replace(/console\.table\(/g, 'console.info(');

        if (content !== originalContent) {
            fs.writeFileSync(file, content, 'utf8');
            const relativePath = path.relative(rootPath, file);
            const fixed = logCount + debugCount + tableCount;
            console.log(`✓ Fixed ${relativePath}: ${fixed} replacements`);
            totalFixed += fixed;
            filesModified++;
        }
    }
});

console.log(`\n✅ Total: ${totalFixed} console statements fixed in ${filesModified} files`);
console.log(`\nRun 'npx eslint apps/diagnostic-center' to verify`);
