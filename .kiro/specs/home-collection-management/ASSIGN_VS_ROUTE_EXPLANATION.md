# Assign Phlebotomist vs Create Route - Feature Explanation

## Overview

The Home Collection Operations page has two distinct features for managing home collection appointments:

1. **Assign Phlebotomist** - Assigns a phlebotomist to individual appointments
2. **Create Route** - Groups multiple appointments into an optimized route for a phlebotomist

Both features work with selected appointments, but they serve different purposes and have different workflows.

---

## Feature 1: Assign Phlebotomist

### What It Does

Assigns a phlebotomist to one or more selected appointments **individually**, without creating a route. This is useful when you want to assign appointments to a phlebotomist but don't need route optimization yet.

### When to Use

- **Quick Assignment**: When you need to quickly assign appointments to available phlebotomists
- **Individual Appointments**: When appointments are scattered across different areas/times
- **Flexible Scheduling**: When you want phlebotomists to handle appointments in their own order
- **Urgent Assignments**: When you need to assign an appointment immediately without route planning

### What Happens When You Click "Assign Phlebotomist"

1. **Modal Opens**: A dialog appears with:
   - List of selected appointments (patient name, address, time window)
   - Dropdown to select a phlebotomist (shows only active phlebotomists)
   - Confirm button

2. **User Selects Phlebotomist**: Choose from the dropdown

3. **System Updates** (when you click Confirm):
   - Updates `Appointment.homeCollectionSlot.phlebotomistId` with selected phlebotomist
   - Updates `LabOrder.phlebotomistId` with selected phlebotomist
   - Updates `HomeCollectionSlot.phlebotomistId` with selected phlebotomist
   - **Does NOT create a route** - appointments remain independent
   - **Does NOT set routeId** - appointments are not grouped

4. **Notification Sent**:
   - WhatsApp notification sent to phlebotomist with appointment details
   - Includes: Patient name, address, time window, tests to collect

5. **UI Updates**:
   - Phlebotomist column shows the assigned phlebotomist's name
   - Appointments remain in the list but now show assignment

### Example Scenario

**Situation**: You have 3 appointments:

- Appointment A: Pincode 500018, 11:00-13:00
- Appointment B: Pincode 500064, 09:00-11:00
- Appointment C: Pincode 500018, 15:00-17:00

**Action**: Select all 3 and click "Assign Phlebotomist" → Choose "Rajesh Kumar"

**Result**:

- All 3 appointments assigned to Rajesh Kumar
- No route created
- Rajesh can see all 3 in his mobile app
- Rajesh decides the order to visit them
- Each appointment is independent

---

## Feature 2: Create Route

### What It Does

Groups multiple selected appointments into an **optimized route** with a specific sequence, assigned to one phlebotomist. This creates a structured collection plan with navigation and timing.

### When to Use

- **Route Optimization**: When you want to optimize travel between appointments
- **Geographic Grouping**: When appointments are in the same area/pincode
- **Time Efficiency**: When you want to minimize travel time
- **Structured Collection**: When you need a specific sequence for collections
- **Multiple Appointments**: When a phlebotomist has 3+ appointments in the same area

### What Happens When You Click "Create Route"

1. **Modal Opens**: A dialog appears with:
   - List of selected appointments
   - Map/visualization showing appointment locations
   - Phlebotomist selector dropdown
   - Route optimization options
   - Estimated route time calculation

2. **System Validates**:
   - Checks if appointments share the same area code (pincode)
   - Checks if appointments are in compatible time windows
   - Shows warning if appointments are too far apart

3. **Route Optimization**:
   - System suggests optimal sequence based on:
     - Geographic proximity (minimize travel distance)
     - Time windows (earliest to latest)
     - Address clustering
   - Shows estimated travel time between appointments
   - Displays total route duration

4. **User Confirms Route**:
   - Reviews suggested sequence
   - Can manually reorder if needed
   - Selects phlebotomist
   - Clicks "Create Route"

5. **System Creates Route** (when you click Confirm):
   - Generates unique `routeId` (e.g., "ROUTE-20260121-001")
   - Updates ALL selected appointments with:
     - `routeId` - Links them to this route
     - `phlebotomistId` - Assigns the phlebotomist
     - `sequenceNumber` - Order in route (1, 2, 3, etc.)
   - Updates `HomeCollectionSlot.routeStatus` to "planned"
   - Calculates `estimatedStartTime` and `estimatedEndTime`
   - Generates Google Maps navigation URLs for each stop

6. **Notification Sent**:
   - WhatsApp notification to phlebotomist with:
     - Route ID
     - Number of appointments
     - Sequence of addresses
     - Navigation links for each stop
     - Estimated completion time

7. **UI Updates**:
   - Appointments now show route ID
   - Phlebotomist column shows assigned name
   - Route status indicator appears
   - Appointments are grouped visually by route

### Example Scenario

**Situation**: You have 5 appointments in Gachibowli area (Pincode 500032):

- Appointment A: 09:00-11:00, Address: Gachibowli Main Road
- Appointment B: 09:00-11:00, Address: Nanakramguda
- Appointment C: 11:00-13:00, Address: Financial District
- Appointment D: 11:00-13:00, Address: Gachibowli Circle
- Appointment E: 11:00-13:00, Address: Wipro Circle

**Action**: Select all 5 and click "Create Route" → Choose "Rajesh Kumar"

**System Optimizes**:

1. Appointment A (Gachibowli Main Road) - Start here
2. Appointment D (Gachibowli Circle) - 2 km away
3. Appointment E (Wipro Circle) - 1.5 km away
4. Appointment B (Nanakramguda) - 3 km away
5. Appointment C (Financial District) - 2 km away

**Result**:

- Route ID: "ROUTE-20260121-001" created
- All 5 appointments linked to this route
- Rajesh sees them in optimized sequence in his app
- Each appointment has navigation link to next stop
- Estimated route time: 2.5 hours (including collection time)
- Route status: "planned"

---

## Key Differences

| Feature             | Assign Phlebotomist                  | Create Route                      |
| ------------------- | ------------------------------------ | --------------------------------- |
| **Purpose**         | Quick assignment                     | Optimized collection plan         |
| **Route ID**        | ❌ Not created                       | ✅ Created and assigned           |
| **Sequence**        | ❌ No specific order                 | ✅ Optimized sequence             |
| **Navigation**      | ❌ No navigation links               | ✅ Google Maps links              |
| **Grouping**        | ❌ Independent appointments          | ✅ Grouped as one route           |
| **Optimization**    | ❌ No optimization                   | ✅ Geographic optimization        |
| **Time Estimation** | ❌ No time calculation               | ✅ Estimated route time           |
| **Best For**        | 1-2 scattered appointments           | 3+ appointments in same area      |
| **Flexibility**     | ✅ High - phlebotomist chooses order | ❌ Lower - follows route sequence |

---

## Workflow Comparison

### Assign Phlebotomist Workflow

```
1. Select appointments (any area, any time)
   ↓
2. Click "Assign Phlebotomist"
   ↓
3. Choose phlebotomist from dropdown
   ↓
4. Click Confirm
   ↓
5. System updates phlebotomistId
   ↓
6. WhatsApp notification sent
   ↓
7. Phlebotomist sees appointments in their app
   ↓
8. Phlebotomist decides order to visit
```

### Create Route Workflow

```
1. Select appointments (preferably same area)
   ↓
2. Click "Create Route"
   ↓
3. System validates area compatibility
   ↓
4. System suggests optimal sequence
   ↓
5. Review/adjust sequence
   ↓
6. Choose phlebotomist
   ↓
7. Click Create Route
   ↓
8. System generates routeId
   ↓
9. System assigns sequence numbers
   ↓
10. System generates navigation links
   ↓
11. WhatsApp notification with route details
   ↓
12. Phlebotomist follows route sequence
```

---

## Database Impact

### Assign Phlebotomist Updates

```sql
-- Updates these fields:
UPDATE Appointment
SET homeCollectionSlot.phlebotomistId = 'selected_phlebotomist_id'
WHERE id IN (selected_appointment_ids);

UPDATE LabOrder
SET phlebotomistId = 'selected_phlebotomist_id'
WHERE appointmentId IN (selected_appointment_ids);

UPDATE HomeCollectionSlot
SET phlebotomistId = 'selected_phlebotomist_id'
WHERE id IN (selected_slot_ids);

-- Does NOT set:
-- - routeId (remains NULL)
-- - sequenceNumber (remains NULL)
-- - routeStatus (remains NULL)
```

### Create Route Updates

```sql
-- Generates unique routeId
INSERT INTO Route VALUES ('ROUTE-20260121-001', ...);

-- Updates these fields:
UPDATE Appointment
SET
  homeCollectionSlot.phlebotomistId = 'selected_phlebotomist_id',
  homeCollectionSlot.routeId = 'ROUTE-20260121-001',
  sequenceNumber = 1, 2, 3, etc. (based on optimization)
WHERE id IN (selected_appointment_ids);

UPDATE LabOrder
SET
  phlebotomistId = 'selected_phlebotomist_id',
  routeId = 'ROUTE-20260121-001'
WHERE appointmentId IN (selected_appointment_ids);

UPDATE HomeCollectionSlot
SET
  phlebotomistId = 'selected_phlebotomist_id',
  routeId = 'ROUTE-20260121-001',
  routeStatus = 'planned',
  estimatedStartTime = calculated_start,
  estimatedEndTime = calculated_end
WHERE id IN (selected_slot_ids);
```

---

## Phlebotomist Mobile App View

### After Assign Phlebotomist

```
My Appointments (Jan 21, 2026)

📍 Appointment 1
   Patient: Rajesh Kumar
   Address: Gachibowli Main Road
   Time: 09:00-11:00
   Tests: CBC, Blood Sugar
   [Navigate] [Start Collection]

📍 Appointment 2
   Patient: Priya Sharma
   Address: Financial District
   Time: 11:00-13:00
   Tests: Lipid Profile
   [Navigate] [Start Collection]

📍 Appointment 3
   Patient: Amit Patel
   Address: Nanakramguda
   Time: 09:00-11:00
   Tests: Thyroid Panel
   [Navigate] [Start Collection]

Note: Visit in any order you prefer
```

### After Create Route

```
My Route: ROUTE-20260121-001
Status: Planned
Estimated Time: 2.5 hours
Progress: 0/5 completed

🚗 Route Sequence:

1️⃣ Rajesh Kumar ✓ Next Stop
   Address: Gachibowli Main Road
   Time: 09:00-11:00
   Tests: CBC, Blood Sugar
   [Navigate to Stop 1] [Start Collection]

2️⃣ Suresh Reddy
   Address: Gachibowli Circle (2 km from Stop 1)
   Time: 09:00-11:00
   Tests: Liver Function
   [Navigate to Stop 2]

3️⃣ Lakshmi Devi
   Address: Wipro Circle (1.5 km from Stop 2)
   Time: 11:00-13:00
   Tests: Kidney Function
   [Navigate to Stop 3]

4️⃣ Priya Sharma
   Address: Nanakramguda (3 km from Stop 3)
   Time: 11:00-13:00
   Tests: Lipid Profile
   [Navigate to Stop 4]

5️⃣ Amit Patel
   Address: Financial District (2 km from Stop 4)
   Time: 11:00-13:00
   Tests: Thyroid Panel
   [Navigate to Stop 5]

[View Full Route Map] [Mark Route Complete]

Note: Follow the sequence for optimal efficiency
```

---

## Recommendations

### Use "Assign Phlebotomist" When:

✅ You have 1-2 appointments to assign
✅ Appointments are in different areas
✅ Time windows don't overlap well
✅ You need quick assignment without planning
✅ Phlebotomist will handle their own routing
✅ Appointments are urgent/ad-hoc

### Use "Create Route" When:

✅ You have 3+ appointments in the same area
✅ Appointments share the same pincode or nearby pincodes
✅ Time windows are compatible (same or consecutive)
✅ You want to optimize travel time
✅ You want structured collection workflow
✅ You're planning daily routes in advance

---

## Common Questions

**Q: Can I create a route with just 1 appointment?**
A: Technically yes, but it's not recommended. Use "Assign Phlebotomist" for single appointments.

**Q: Can I add appointments to an existing route later?**
A: Yes, you can modify routes by adding/removing appointments (future feature).

**Q: What if I assign a phlebotomist first, then create a route?**
A: The route creation will override the individual assignment and group them into the route.

**Q: Can appointments in different pincodes be in the same route?**
A: Yes, but the system will warn you if they're too far apart. Best practice is to keep routes within the same area.

**Q: Can I reassign a route to a different phlebotomist?**
A: Yes, you can reassign the entire route to another phlebotomist.

**Q: What happens if a phlebotomist doesn't follow the route sequence?**
A: They can still complete collections, but it may take longer. The system tracks actual vs. planned sequence.

---

## Summary

- **Assign Phlebotomist** = Simple assignment, no route planning
- **Create Route** = Optimized route with sequence and navigation

Choose based on your needs:

- Quick & flexible → Assign Phlebotomist
- Optimized & structured → Create Route
