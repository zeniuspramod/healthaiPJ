const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Get all component files
const componentFiles = execSync('powershell -Command "Get-ChildItem -Path apps/tenant/components -Recurse -Filter *.tsx | Select-Object -ExpandProperty FullName"', { encoding: 'utf-8' })
  .split('\n')
  .filter(Boolean)
  .map(f => f.trim().replace(/\\/g, '/'));

const unusedComponents = [];
const usedComponents = [];

console.log(`Checking ${componentFiles.length} component files...\n`);

for (const componentPath of componentFiles) {
  // Skip backup files
  if (componentPath.includes('.backup')) {
    console.log(`⏭️  Skipping backup: ${componentPath}`);
    continue;
  }

  // Extract component name from file
  const fileName = path.basename(componentPath, '.tsx');
  const relativePath = componentPath.replace(/^.*apps[\\/]tenant[\\/]/, '');
  
  // Search for imports of this component in the codebase
  try {
    const searchPattern = fileName.replace(/-/g, '.');
    const result = execSync(
      `powershell -Command "Get-ChildItem -Path apps/tenant -Recurse -Include *.tsx,*.ts -Exclude node_modules | Select-String -Pattern '${fileName}' -SimpleMatch | Select-Object -First 1"`,
      { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] }
    );
    
    if (result.trim()) {
      usedComponents.push(relativePath);
    } else {
      unusedComponents.push(relativePath);
      console.log(`❌ UNUSED: ${relativePath}`);
    }
  } catch (error) {
    // No matches found
    unusedComponents.push(relativePath);
    console.log(`❌ UNUSED: ${relativePath}`);
  }
}

console.log(`\n\n=== SUMMARY ===`);
console.log(`Total components: ${componentFiles.length}`);
console.log(`Used components: ${usedComponents.length}`);
console.log(`Unused components: ${unusedComponents.length}`);

console.log(`\n\n=== UNUSED COMPONENTS ===`);
unusedComponents.forEach(c => console.log(c));

// Write to file
fs.writeFileSync(
  'apps/tenant/unused-components.json',
  JSON.stringify({ unusedComponents, usedComponents }, null, 2)
);

console.log(`\n\nResults saved to apps/tenant/unused-components.json`);
