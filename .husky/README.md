# Pre-commit Hooks Configuration

## Current Phase: Phase 1 - Lenient Mode

### What Runs on Every Commit:

1. **Prettier** - Auto-formats code
2. **ESLint** - Shows warnings (max 10 allowed)

### Configuration:

```json
{
  "lint-staged": {
    "*.{ts,tsx}": [
      "prettier --write",
      "eslint --max-warnings 10"
    ]
  }
}
```

### Why Max 10 Warnings?

We have existing technical debt in the codebase. Starting with strict enforcement would:
- ❌ Block all commits
- ❌ Frustrate developers
- ❌ Slow down development

Instead, Phase 1 allows up to 10 warnings, which:
- ✅ Prevents most new violations
- ✅ Doesn't block workflow on existing debt
- ✅ Gives developers time to learn standards
- ✅ Allows gradual cleanup

### Roadmap:

#### Phase 1 (Current): Lenient Mode
- **Max Warnings**: 10
- **Goal**: Prevent new debt, don't block development
- **Duration**: Until major debt is cleaned up

#### Phase 2 (Future): Moderate Mode
- **Max Warnings**: 5
- **Goal**: Tighten standards as debt reduces
- **Trigger**: When 50% of violations are fixed

#### Phase 3 (Future): Strict Mode
- **Max Warnings**: 0
- **Goal**: Zero tolerance for violations
- **Trigger**: When 90% of violations are fixed

### How to Update:

To move to the next phase, edit `package.json`:

```json
{
  "lint-staged": {
    "*.{ts,tsx}": [
      "prettier --write",
      "eslint --max-warnings 0"  // Change this number
    ]
  }
}
```

### Bypassing Hooks (Emergency Only):

If you absolutely must bypass the hooks:

```bash
git commit --no-verify -m "emergency fix"
```

⚠️ **Use sparingly!** This should only be for true emergencies.

### Testing Hooks Locally:

Test what will run on commit:

```bash
npx lint-staged
```

### Troubleshooting:

**Hooks not running?**
```bash
npx husky install
```

**Want to see what changed?**
```bash
git diff --staged
```

**Format all files (not just staged):**
```bash
npm run format
```
