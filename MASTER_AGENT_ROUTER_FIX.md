# Master Agent Router Fix

## Issue

The voice webhook was unable to find the master agent for tenant `cmkwid8wm001cvo2zlhqb7v2p`, resulting in the error:

```
[Webhook] No master agent found for tenant: cmkwid8wm001cvo2zlhqb7v2p
```

## Root Cause

The `AgentService.getMasterAgent()` method queries for agents with:

- `agentType: "master"` ❌ (Not used in query)
- `isRouter: true` ✅ (Required in query)
- `isActive: true` ✅ (Required in query)

However, when creating master agents through the API, the `isRouter` field was defaulting to `false` unless explicitly set. This caused a mismatch where:

- The agent had `agentType: "master"`
- But `isRouter: false`

The query in `getMasterAgent()` looks for `isRouter: true`, so it couldn't find the agent.

## Immediate Fix Applied

Ran the script `apps/diagnostic-center/scripts/fix-master-agent-router.ts` to update the existing master agent:

```bash
npx tsx apps/diagnostic-center/scripts/fix-master-agent-router.ts
```

**Result:**

- Agent ID: `cmkzl9sgh0000pn3j52x6ya8m`
- Name: `MasterAgent`
- `isRouter`: `false` → `true` ✅
- `isActive`: `true` ✅
- `agentType`: `master` ✅

## Permanent Fix Applied

Updated `packages/services/src/omni-agent/agent-service.ts` to automatically set `isRouter: true` when creating or updating master agents:

### In `createAgent()` method:

```typescript
// Before:
isRouter: data.isRouter || false,

// After:
// Automatically set isRouter to true for master agents
isRouter: data.isRouter !== undefined ? data.isRouter : data.agentType === 'master',
```

### In `updateAgent()` method:

```typescript
// Added logic to automatically set isRouter when changing agentType to 'master'
if (data.agentType === "master" && data.isRouter === undefined) {
  updateData.isRouter = true;
}
```

## Verification

The master agent is now properly configured and the webhook should be able to find it. The query in `getMasterAgent()` will now successfully match:

```typescript
const agent = await db.agent.findFirst({
  where: {
    tenantId,
    isRouter: true, // ✅ Now true
    isActive: true, // ✅ Already true
  },
  // ... includes
});
```

## Future Prevention

With the permanent fix in place:

- Any new master agents created will automatically have `isRouter: true`
- Any agents updated to `agentType: "master"` will automatically get `isRouter: true`
- This prevents the issue from occurring again

## Testing

To test the webhook:

1. Make a call to the Twilio number associated with this tenant
2. The webhook should now successfully find the master agent
3. The call should connect to the voice stream

## Related Files

- `apps/diagnostic-center/app/api/voice/webhook/route.ts` - Webhook that queries for master agent
- `packages/services/src/omni-agent/agent-service.ts` - Service with getMasterAgent() and create/update logic
- `apps/diagnostic-center/scripts/fix-master-agent-router.ts` - Script to fix existing agents
- `packages/database/prisma/diagnostic/schema.prisma` - Agent model schema
