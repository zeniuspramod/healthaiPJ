# Imaging History User Name Fix

## Issue

The imaging report history dialog was showing user IDs instead of user names in the "By:" field.

**Example**:

```
Rejected                    25 Jan 16:40
daf
By: cmknx90nv0001hnxox9t5qa1m  ← User ID (wrong!)
```

**Expected**:

```
Rejected                    25 Jan 16:40
daf
By: John Doe  ← User Name (correct!)
```

## Root Cause

The history API route was returning raw history records from the database without transforming the `changedBy` field from user ID to user name.

## Comparison with Lab Results

### Lab Results Approach

- Stores user **name** directly in history: `changedBy: user.name`
- No transformation needed when displaying
- **Issue**: If user name changes, history shows old name

### Imaging Approach (After Fix)

- Stores user **ID** in history: `changedBy: user.id`
- Transforms ID to name when fetching history
- **Benefit**: If user name changes, history shows current name
- **Benefit**: Proper database normalization

## Solution Applied

### File: `apps/diagnostic-center/app/api/imaging-orders/[id]/history/route.ts`

**Before**:

```typescript
// Get history records
const history = await db.imagingOrderHistory.findMany({
  where: { orderId },
  orderBy: { createdAt: "desc" },
});

return NextResponse.json(history, { status: 200 });
```

**After**:

```typescript
// Get history records
const history = await db.imagingOrderHistory.findMany({
  where: { orderId },
  orderBy: { createdAt: "desc" },
});

// Transform history to include user names instead of IDs
const historyWithNames = await Promise.all(
  history.map(async (record) => {
    let changedByName = record.changedBy;

    // Try to get user information from changedBy ID
    if (record.changedBy) {
      try {
        const user = await db.user.findUnique({
          where: { id: record.changedBy },
          select: {
            firstName: true,
            lastName: true,
          },
        });
        if (user) {
          changedByName = `${user.firstName} ${user.lastName}`.trim();
        }
      } catch (error) {
        console.error("Error fetching user for history:", error);
      }
    }

    return {
      ...record,
      changedBy: changedByName,
    };
  }),
);

return NextResponse.json(historyWithNames, { status: 200 });
```

## How It Works

1. **Fetch History**: Get all history records for the order
2. **Transform Each Record**: For each history record:
   - Extract the `changedBy` user ID
   - Look up the user in the database
   - Get `firstName` and `lastName`
   - Concatenate to full name
   - Replace `changedBy` with the full name
3. **Return Transformed Data**: Send history with user names to the client

## Benefits

### Proper Data Normalization

- ✅ Database stores user IDs (foreign key relationship)
- ✅ Maintains referential integrity
- ✅ Follows database best practices

### Dynamic Name Resolution

- ✅ If user changes their name, history shows current name
- ✅ No stale data in history records
- ✅ Always displays up-to-date information

### Consistent with Verification Queue

- ✅ Same approach as "Submitted By" field
- ✅ Both transform user IDs to names at display time
- ✅ Consistent user experience

### Error Handling

- ✅ Falls back to user ID if user not found
- ✅ Logs errors for debugging
- ✅ Doesn't break if user is deleted

## Testing Steps

### Test 1: Verify History Shows Names

1. Go to Results page → Imaging Results tab
2. Click "Review & Sign" on any report
3. Click "History" button
4. **Expected**: "By:" field shows user's full name (e.g., "John Doe")
5. **Expected**: NOT showing user ID (e.g., "cmknx90nv0001hnxox9t5qa1m")

### Test 2: Verify Rejection History

1. Reject a report with reason "Test rejection"
2. Open the same report again
3. Click "History" button
4. **Expected**: Latest entry shows:
   - Status: "Rejected" (in red)
   - Reason: "Test rejection"
   - By: User's full name (e.g., "John Doe")
   - Timestamp: Current date/time

### Test 3: Verify Multiple History Entries

1. Upload a report (creates history entry)
2. Reject the report (creates history entry)
3. Re-upload the report (creates history entry)
4. Verify the report (creates history entry)
5. Click "History" button
6. **Expected**: All entries show user names, not IDs

### Test 4: Verify Deleted User Fallback

1. Create a history entry with a user
2. Delete that user from the database (admin action)
3. View the history
4. **Expected**: Shows user ID as fallback (doesn't crash)

## Database Schema

The `imaging_order_history` table stores:

```sql
CREATE TABLE imaging_order_history (
  id TEXT PRIMARY KEY,
  orderId TEXT NOT NULL,
  status TEXT NOT NULL,
  previousStatus TEXT,
  changedBy TEXT,  -- Stores user ID
  reason TEXT,
  createdAt TIMESTAMP DEFAULT NOW()
);
```

**Note**: `changedBy` stores the user ID, not the name. This is transformed to a name when fetching history.

## API Response Format

### Before Fix

```json
[
  {
    "id": "hist-123",
    "orderId": "order-456",
    "status": "rejected",
    "previousStatus": "draft",
    "changedBy": "cmknx90nv0001hnxox9t5qa1m",  ← User ID
    "reason": "Image quality poor",
    "createdAt": "2026-01-25T16:40:00Z"
  }
]
```

### After Fix

```json
[
  {
    "id": "hist-123",
    "orderId": "order-456",
    "status": "rejected",
    "previousStatus": "draft",
    "changedBy": "John Doe",  ← User Name
    "reason": "Image quality poor",
    "createdAt": "2026-01-25T16:40:00Z"
  }
]
```

## Files Changed

- ✅ `apps/diagnostic-center/app/api/imaging-orders/[id]/history/route.ts`

## Related Fixes

This fix is consistent with:

- ✅ Verification queue "Submitted By" field (also transforms user ID to name)
- ✅ Lab Results history display (shows user names)

## Summary

The history API now transforms user IDs to user names before returning the data, ensuring that the history dialog displays readable user names instead of cryptic user IDs. This provides a better user experience and maintains proper database normalization.
