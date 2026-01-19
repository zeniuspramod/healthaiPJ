const { execSync } = require('child_process');
const path = require('path');

console.log('🔍 Running safety checks for diagnostic-center...\n');

const checks = [
    {
        name: 'TypeScript Compilation',
        command: 'npx tsc --noEmit --project apps/diagnostic-center/tsconfig.json',
        critical: true,
        description: 'Ensures no type errors'
    },
    {
        name: 'ESLint (Errors Only)',
        command: 'npx eslint apps/diagnostic-center --quiet',
        critical: true,
        description: 'Checks for critical linting errors'
    },
    {
        name: 'Next.js Build',
        command: 'cd apps/diagnostic-center && npm run build',
        critical: true,
        description: 'Verifies production build works'
    }
];

let allPassed = true;
const results = [];

for (const check of checks) {
    const startTime = Date.now();
    try {
        console.log(`⏳ ${check.name}...`);
        console.log(`   ${check.description}`);

        execSync(check.command, {
            stdio: 'pipe',
            cwd: path.join(__dirname),
            encoding: 'utf8'
        });

        const duration = ((Date.now() - startTime) / 1000).toFixed(1);
        console.log(`✅ ${check.name} passed (${duration}s)\n`);
        results.push({ name: check.name, status: 'PASS', duration });

    } catch (error) {
        const duration = ((Date.now() - startTime) / 1000).toFixed(1);
        console.error(`❌ ${check.name} failed (${duration}s)`);

        if (error.stdout) {
            console.error('Output:', error.stdout.toString().slice(0, 500));
        }
        if (error.stderr) {
            console.error('Error:', error.stderr.toString().slice(0, 500));
        }
        console.error('');

        results.push({ name: check.name, status: 'FAIL', duration });

        if (check.critical) {
            allPassed = false;
            break;
        }
    }
}

console.log('═══════════════════════════════════════════════════');
console.log('SAFETY CHECK RESULTS');
console.log('═══════════════════════════════════════════════════');

results.forEach(result => {
    const icon = result.status === 'PASS' ? '✅' : '❌';
    console.log(`${icon} ${result.name}: ${result.status} (${result.duration}s)`);
});

console.log('═══════════════════════════════════════════════════\n');

if (allPassed) {
    console.log('✅ ALL SAFETY CHECKS PASSED!');
    console.log('   Safe to commit your changes.\n');
    console.log('   Next steps:');
    console.log('   1. git add .');
    console.log('   2. git commit -m "fix: [your description]"');
    console.log('   3. Continue with next file\n');
    process.exit(0);
} else {
    console.log('❌ SAFETY CHECKS FAILED!');
    console.log('   DO NOT COMMIT - Fix the issues first.\n');
    console.log('   To rollback changes:');
    console.log('   git checkout -- apps/diagnostic-center\n');
    process.exit(1);
}
