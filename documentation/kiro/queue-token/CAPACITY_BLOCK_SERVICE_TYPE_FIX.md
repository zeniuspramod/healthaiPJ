# Capacity Block Service Type Fix

**Date:** 2026-01-23  
**Priority:** 🔴 CRITICAL  
**Status:** ✅ FIXED

---

## Problem Statement

**Error:** "No active capacity block found for imaging_sonography at 16:00-17:00"

**Root Cause:** Mismatch between capacity block `serviceType` values in database and the values being queried by the API.

---

## Analysis

### Database Schema

**CapacityBlock Table:**
```prisma
model CapacityBlock {
  id               String   @id @default(cuid())
  tenantId         String
  serviceType      String   // Values: "lab", "imaging"
  date             DateTime
  hourBlock        String
  totalCapacity    Int
  availableCapacity Int
  ...
}
```

**Actual Values in Database:**
- `serviceType = "lab"` - For lab services
- `serviceType = "imaging"` - For ALL imaging services (X-ray, Sonography, CT, MRI, etc.)

### API Query

**Before Fix:**
```typescript
// API was querying with specific imaging types
const serviceType = isXray ? 'imaging_xray' : 'imaging_sonography';
const capacityBlockId = await findCapacityBlock(serviceType); // ❌ FAILS!

// Query: WHERE serviceType = 'imaging_sonography'
// Database has: serviceType = 'imaging'
// Result: No match found ❌
```

**After Fix:**
```typescript
// API now queries with generic 'imaging' type
const capacityBlockId = await findCapacityBlock('imaging'); // ✅ WORKS!

// Query: WHERE serviceType = 'imaging'
// Database has: serviceType = 'imaging'
// Result: Match found ✅
```

---

## Fix Applied

### File: `apps/diagnostic-center/app/api/queue/register/route.ts`

**Changes:**
```typescript
// BEFORE - Used specific imaging types for capacity lookup
if (imagingItems.length > 0) {
  const isXray = imagingItems.some(t => t.name.toLowerCase().includes('x-ray'));
  const serviceType = isXray ? 'imaging_xray' : 'imaging_sonography';
  
  const imagingCapacityBlockId = await findCapacityBlock(serviceType); // ❌ FAILS
  
  const imagingAppointment = await UnifiedAppointmentService.createAppointment(
    user.tenantId,
    {
      ...
      serviceType, // imaging_xray or imaging_sonography
      capacityBlockId: imagingCapacityBlockId,
    }
  );
}
```

```typescript
// AFTER - Use generic 'imaging' for capacity lookup
if (imagingItems.length > 0) {
  // Use 'imaging' as serviceType for capacity blocks ✅
  const imagingCapacityBlockId = await findCapacityBlock('imaging');
  
  // Determine specific service type for appointment
  const isXray = imagingItems.some(t => t.name.toLowerCase().includes('x-ray'));
  const appointmentServiceType = isXray ? 'imaging_xray' : 'imaging_sonography';

  const imagingAppointment = await UnifiedAppointmentService.createAppointment(
    user.tenantId,
    {
      ...
      serviceType: appointmentServiceType, // Still use specific type for appointment
      capacityBlockId: imagingCapacityBlockId, // But use generic 'imaging' capacity
    }
  );
}
```

---

## Service Type Mapping

### Capacity Block Service Types (Database)

| Service Type | Description | Used For |
|-------------|-------------|----------|
| `lab` | Laboratory services | All lab tests and packages |
| `imaging` | Imaging services | X-ray, Sonography, CT, MRI, etc. |

### Appointment Service Types (Application)

| Service Type | Description | Capacity Block Used |
|-------------|-------------|---------------------|
| `lab` | Laboratory services | `lab` |
| `imaging_xray` | X-ray imaging | `imaging` |
| `imaging_sonography` | Sonography/Ultrasound | `imaging` |
| `imaging_ct` | CT Scan | `imaging` |
| `imaging_mri` | MRI Scan | `imaging` |

**Key Insight:** 
- Capacity blocks use **generic** service types (`lab`, `imaging`)
- Appointments use **specific** service types (`lab`, `imaging_xray`, `imaging_sonography`)
- The API must map specific → generic when looking up capacity blocks

---

## Why This Design?

### Capacity Management Perspective

**Scenario:** A diagnostic center has:
- 1 X-ray machine
- 1 Sonography machine
- Both share the same waiting area and staff

**Capacity Block Setup:**
```
Date: 2026-01-23
Hour: 16:00-17:00
Service Type: imaging
Total Capacity: 10 patients
```

**Reasoning:**
- The center can handle 10 imaging patients per hour (combined X-ray + Sonography)
- It doesn't matter if it's 5 X-rays + 5 Sonography or 10 X-rays + 0 Sonography
- The capacity is shared across all imaging modalities

**Alternative (Not Used):**
```
Date: 2026-01-23
Hour: 16:00-17:00
Service Type: imaging_xray
Total Capacity: 5 patients

Date: 2026-01-23
Hour: 16:00-17:00
Service Type: imaging_sonography
Total Capacity: 5 patients
```

**Problem with Alternative:**
- More complex to manage
- Requires separate capacity blocks for each modality
- Less flexible (can't shift capacity between modalities)

---

## Testing

### Test Case 1: X-ray Registration

**Steps:**
1. Register walk-in patient
2. Select X-ray service
3. Submit registration

**Expected:**
- ✅ Finds capacity block with `serviceType = 'imaging'`
- ✅ Creates appointment with `serviceType = 'imaging_xray'`
- ✅ Decrements `imaging` capacity block
- ✅ Token generated: I001

### Test Case 2: Sonography Registration

**Steps:**
1. Register walk-in patient
2. Select Sonography service
3. Submit registration

**Expected:**
- ✅ Finds capacity block with `serviceType = 'imaging'`
- ✅ Creates appointment with `serviceType = 'imaging_sonography'`
- ✅ Decrements `imaging` capacity block
- ✅ Token generated: I002

### Test Case 3: Mixed Imaging Registration

**Steps:**
1. Register patient 1 with X-ray
2. Register patient 2 with Sonography
3. Register patient 3 with X-ray
4. Check capacity block

**Expected:**
- ✅ All 3 patients use same `imaging` capacity block
- ✅ Capacity decremented by 3
- ✅ Tokens: I001, I002, I003

---

## Database Verification

### Check Capacity Blocks

```sql
-- View imaging capacity blocks
SELECT 
  id,
  "serviceType",
  date,
  "hourBlock",
  "totalCapacity",
  "availableCapacity",
  "scheduledCount",
  "walkinCount"
FROM "CapacityBlock"
WHERE "serviceType" = 'imaging'
  AND date = CURRENT_DATE
ORDER BY "hourBlock";
```

**Expected Output:**
```
serviceType | hourBlock    | totalCapacity | availableCapacity | scheduledCount | walkinCount
------------|--------------|---------------|-------------------|----------------|------------
imaging     | 09:00-10:00  | 10            | 10                | 0              | 0
imaging     | 10:00-11:00  | 10            | 10                | 0              | 0
imaging     | 11:00-12:00  | 10            | 10                | 0              | 0
...
```

### Check Appointments

```sql
-- View imaging appointments
SELECT 
  id,
  "appointmentNumber",
  "serviceType",
  "capacityBlockId",
  "appointmentDate",
  "appointmentTime",
  status
FROM "Appointment"
WHERE "serviceType" IN ('imaging_xray', 'imaging_sonography')
  AND "appointmentDate" = CURRENT_DATE
ORDER BY "appointmentTime";
```

**Expected Output:**
```
appointmentNumber | serviceType         | appointmentTime | status
------------------|---------------------|-----------------|----------
APT-20260123-001  | imaging_xray        | 16:00           | scheduled
APT-20260123-002  | imaging_sonography  | 16:00           | scheduled
APT-20260123-003  | imaging_xray        | 16:00           | scheduled
```

**Verification:**
- All appointments have `capacityBlockId` pointing to same `imaging` capacity block
- Capacity block `availableCapacity` decremented by 3

---

## Future Considerations

### If Separate Capacity Needed

If in the future, the diagnostic center wants separate capacity for X-ray and Sonography:

**Option 1: Create Separate Capacity Blocks**
```typescript
// Create capacity blocks with specific types
await CapacityService.createCapacityBlocks(tenantId, [
  {
    serviceType: 'imaging_xray',
    date: new Date(),
    hourBlock: '16:00-17:00',
    totalCapacity: 5,
  },
  {
    serviceType: 'imaging_sonography',
    date: new Date(),
    hourBlock: '16:00-17:00',
    totalCapacity: 5,
  },
]);
```

**Option 2: Add Equipment-Based Capacity**
```typescript
// Create capacity blocks tied to specific equipment
await CapacityService.createCapacityBlocks(tenantId, [
  {
    serviceType: 'imaging',
    date: new Date(),
    hourBlock: '16:00-17:00',
    totalCapacity: 5,
    equipmentId: 'xray-machine-1', // Specific equipment
  },
  {
    serviceType: 'imaging',
    date: new Date(),
    hourBlock: '16:00-17:00',
    totalCapacity: 5,
    equipmentId: 'sonography-machine-1', // Specific equipment
  },
]);
```

---

## Conclusion

The capacity block service type mismatch has been fixed:

1. ✅ **Capacity Lookup:** Uses generic `'imaging'` type
2. ✅ **Appointment Creation:** Uses specific type (`'imaging_xray'` or `'imaging_sonography'`)
3. ✅ **Capacity Decrement:** Decrements the generic `'imaging'` capacity block

**Result:** Imaging registrations now work correctly!

