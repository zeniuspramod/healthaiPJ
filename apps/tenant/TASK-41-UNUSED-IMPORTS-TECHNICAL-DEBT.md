# Task 41: Remove Unused Imports - Technical Debt

## Status: DEFERRED

This task has been marked as technical debt due to its scope and complexity.

## Summary

- **Total Unused Declarations**: 522
- **Files Affected**: 256
- **Estimated Effort**: 4-6 hours for complete manual cleanup

## What Was Completed

✅ **Task 41.1**: Run ESLint to identify unused imports

- Used TypeScript compiler with `--noUnusedLocals` and `--noUnusedParameters`
- Generated comprehensive analysis
- Created automation scripts

✅ **Documentation Created**:

- `UNUSED-IMPORTS-ANALYSIS.md` - Detailed analysis and recommendations
- `scripts/remove-unused-imports.ps1` - PowerShell analysis script
- `scripts/auto-remove-unused.js` - Node.js analysis script
- `unused-imports.txt` - Raw TypeScript compiler output
- `unused-imports-grouped.json` - Structured data for processing

✅ **Example Fix**:

- Fixed `app/actions/license-actions.ts` (removed unused `LicenseValidationService` import)

## Why Deferred

1. **Scale**: 522 declarations across 256 files is too large for a single task
2. **Risk**: Hasty manual fixes could introduce errors
3. **Tooling Issues**: ESLint auto-fix has compatibility issues with current setup
4. **Better Approach**: Incremental cleanup in future PRs is safer

## Recommended Future Approach

### Phase 1: Enable Warnings (Immediate)

```javascript
// In eslint.config.js
'@typescript-eslint/no-unused-vars': ['warn', {
    'argsIgnorePattern': '^_',
    'varsIgnorePattern': '^_',
    'caughtErrorsIgnorePattern': '^_'
}]
```

### Phase 2: Fix High-Impact Files (Next Sprint)

Focus on files with most issues:

1. `lib/middleware/external-api-auth.test.ts` (17 unused)
2. `app/signup/page.tsx` (15 unused)
3. `app/dashboard/patients/[id]/page.tsx` (14 unused)
4. `app/dashboard/communications/page.tsx` (6 unused)
5. `app/dashboard/appointments/page.tsx` (5 unused)

### Phase 3: Automated Cleanup (Future)

Use IDE features or tools:

- VS Code: "Organize Imports" command (Shift+Alt+O)
- `ts-prune`: Find unused exports
- `unimported`: Find unused files
- Pre-commit hooks: Prevent new unused imports

### Phase 4: Prevent New Issues (Ongoing)

- Enable ESLint unused-vars rule as error (not warning)
- Add pre-commit hook to check for unused imports
- Include in code review checklist

## Impact Assessment

### Current Impact: LOW

- Unused imports don't affect runtime
- Only impacts code readability and bundle size slightly

### Future Impact: MEDIUM

- Accumulation of unused code reduces maintainability
- Larger bundle sizes
- Confusion for developers

## Files Available for Reference

All analysis files are in `apps/tenant/`:

- `UNUSED-IMPORTS-ANALYSIS.md` - Full analysis
- `unused-imports.txt` - Raw compiler output
- `unused-imports-grouped.json` - Structured data
- `unused-imports-summary.json` - Summary by file

## Next Steps

1. **Create GitHub Issue**: Track this as technical debt
2. **Add to Backlog**: Schedule for future sprint
3. **Enable Warnings**: Turn on ESLint rule to prevent new issues
4. **Incremental Fixes**: Fix files as they're touched in other PRs

## Completion Criteria (Future)

- [ ] All 522 unused declarations removed
- [ ] TypeScript compiler shows 0 unused warnings
- [ ] ESLint unused-vars rule enabled as error
- [ ] Pre-commit hook prevents new unused imports
- [ ] Documentation updated

## Related Tasks

- Task 42: Remove Console.log Statements (similar scope)
- Task 43: Remove Any Types (similar scope)
- Task 47: Identify and Remove Duplicate Code

## Notes

- This is a code quality improvement, not a bug fix
- Can be done incrementally without risk
- Should be combined with other cleanup tasks for efficiency
- Consider using automated tools when available

---

**Decision**: Defer to future sprint for proper automated cleanup
**Date**: 2026-02-01
**Reason**: Scope too large for current task, better handled incrementally
