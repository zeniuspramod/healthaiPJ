# Admin Creation Wizard - Specialty Selection in Basic Details

**Feature:** Add specialty dropdown to Basic Details step when "Clinic" is selected  
**Type:** Enhancement  
**Priority:** High  
**Status:** In Progress  
**Created:** 2026-02-02

---

## Overview

Currently, the admin creation wizard has a separate "Specialties" step that shows after Basic Details. However, for better UX and to support the dental portal development, we need to add specialty selection directly in the Basic Details step when the organization type is "Clinic".

This is a small, atomic change that will:

1. Show a specialty multi-select dropdown in Basic Details when "Clinic" is selected
2. Fetch specialties from the existing `/api/specialties` endpoint
3. Allow multiple specialty selection (for future support)
4. Store selected specialties in wizard state

---

## User Stories

### US-1: Show Specialty Dropdown for Clinic Type

**As a** super admin creating a new clinic tenant  
**I want to** see a specialty selection dropdown in the Basic Details step  
**So that** I can select specialties without navigating to a separate step

**Acceptance Criteria:**

- [ ] When organization type is "Clinic", a specialty dropdown appears in Basic Details
- [ ] When organization type is NOT "Clinic", no specialty dropdown is shown
- [ ] The dropdown appears after the organization type field
- [ ] The dropdown is clearly labeled "Specialties (Optional)"

### US-2: Fetch Specialties from API

**As a** super admin  
**I want to** see all available specialties in the dropdown  
**So that** I can select the appropriate ones for the clinic

**Acceptance Criteria:**

- [ ] Specialties are fetched from `/api/specialties` endpoint
- [ ] Loading state is shown while fetching
- [ ] Error state is handled gracefully
- [ ] Empty state shows helpful message if no specialties exist

### US-3: Multi-Select Specialties

**As a** super admin  
**I want to** select multiple specialties  
**So that** I can configure clinics that offer multiple services

**Acceptance Criteria:**

- [ ] Multiple specialties can be selected
- [ ] Selected specialties are visually indicated
- [ ] Selected specialties can be deselected
- [ ] Selected specialty IDs are stored in `data.specialtyIds` array

### US-4: Dental Specialty Selection

**As a** super admin creating a dental clinic  
**I want to** select "Dental" specialty in Basic Details  
**So that** the system provisions the correct dental database schema

**Acceptance Criteria:**

- [ ] "Dental" specialty is available in the dropdown
- [ ] Selecting "Dental" stores the specialty ID in wizard state
- [ ] The specialty selection persists through wizard navigation
- [ ] The Review step shows selected specialties

---

## Technical Requirements

### TR-1: Component Updates

**File:** `apps/super-admin/components/super-admin/wizard-steps/basic-details-step.tsx`

**Changes:**

1. Add state for specialties list
2. Add state for loading/error
3. Fetch specialties when component mounts
4. Add conditional rendering for specialty dropdown (only when `data.type === 'clinic'`)
5. Implement multi-select UI using checkboxes (same pattern as SpecialtiesStep)

### TR-2: API Integration

**Endpoint:** `GET /api/specialties`

**Response Format:**

```typescript
[
  {
    id: string;
    name: string;
    description?: string;
  }
]
```

### TR-3: Data Structure

**Wizard State:**

```typescript
interface TenantFormData {
  // ... existing fields
  specialtyIds?: string[]; // Array of specialty IDs
}
```

### TR-4: UI Pattern

Use the same checkbox-based multi-select pattern as `SpecialtiesStep`:

- Grid layout (2 columns)
- Checkbox + Label for each specialty
- Border + hover effect
- Show count of selected specialties

---

## Design Specifications

### Layout

```
┌─────────────────────────────────────────────────────────┐
│ Organization Profile                                     │
│ Enter the business identity and primary contact info    │
├─────────────────────────────────────────────────────────┤
│                                                          │
│ Organization Name *                                      │
│ [Input: e.g., City General Hospital]                    │
│                                                          │
│ Organization Type *        Parent Organization           │
│ [Select: Clinic ▼]        [Select: None ▼]             │
│                                                          │
│ ┌─────────────────────────────────────────────────────┐ │
│ │ Specialties (Optional)                              │ │
│ │ Select the medical specialties offered             │ │
│ ├─────────────────────────────────────────────────────┤ │
│ │ ┌──────────────────┐  ┌──────────────────┐        │ │
│ │ │ ☑ Dental         │  │ ☐ Cardiology     │        │ │
│ │ │ Oral health care │  │ Heart care       │        │ │
│ │ └──────────────────┘  └──────────────────┘        │ │
│ │ ┌──────────────────┐  ┌──────────────────┐        │ │
│ │ │ ☐ Pediatrics     │  │ ☐ Orthopedics    │        │ │
│ │ │ Child care       │  │ Bone & joint     │        │ │
│ │ └──────────────────┘  └──────────────────┘        │ │
│ │                                                     │ │
│ │ 1 specialty selected                                │ │
│ └─────────────────────────────────────────────────────┘ │
│                                                          │
│ Primary Contact Information                              │
│ [... rest of form ...]                                  │
└─────────────────────────────────────────────────────────┘
```

### Conditional Rendering Logic

```typescript
// Show specialty section only when organization type is "clinic"
{data.type === 'clinic' && (
  <div className="p-4 border rounded-lg bg-gray-50 space-y-4">
    <div>
      <h4 className="font-medium text-sm text-[#1E3A5F]">
        Specialties (Optional)
      </h4>
      <p className="text-xs text-muted-foreground mt-1">
        Select the medical specialties and services offered by this clinic
      </p>
    </div>

    {/* Loading state */}
    {isLoadingSpecialties && (
      <div className="flex items-center justify-center py-4">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    )}

    {/* Specialty grid */}
    {!isLoadingSpecialties && specialties.length > 0 && (
      <div className="grid grid-cols-2 gap-3">
        {specialties.map((specialty) => (
          <div key={specialty.id} className="flex items-start space-x-2 p-3 border rounded hover:bg-accent/50">
            <Checkbox
              id={`specialty-${specialty.id}`}
              checked={data.specialtyIds?.includes(specialty.id)}
              onCheckedChange={() => toggleSpecialty(specialty.id)}
            />
            <div className="flex-1">
              <Label htmlFor={`specialty-${specialty.id}`} className="text-sm cursor-pointer">
                {specialty.name}
              </Label>
              {specialty.description && (
                <p className="text-xs text-muted-foreground">{specialty.description}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    )}

    {/* Selected count */}
    {data.specialtyIds && data.specialtyIds.length > 0 && (
      <p className="text-xs text-muted-foreground">
        {data.specialtyIds.length} {data.specialtyIds.length === 1 ? 'specialty' : 'specialties'} selected
      </p>
    )}
  </div>
)}
```

---

## Implementation Plan

### Phase 1: Add State and API Integration (15 min)

1. Add `specialties` state to BasicDetailsStep
2. Add `isLoadingSpecialties` state
3. Add `fetchSpecialties()` function
4. Call `fetchSpecialties()` when `data.type === 'clinic'`

### Phase 2: Add UI Components (15 min)

1. Add conditional rendering for specialty section
2. Add loading state UI
3. Add specialty grid with checkboxes
4. Add selected count display

### Phase 3: Add Toggle Logic (10 min)

1. Add `toggleSpecialty()` function
2. Update `data.specialtyIds` array on checkbox change
3. Ensure state persists through wizard navigation

### Phase 4: Testing (10 min)

1. Test with "Clinic" organization type
2. Test with other organization types (should not show)
3. Test specialty selection/deselection
4. Test state persistence
5. Test loading and error states

**Total Estimated Time:** 50 minutes

---

## Testing Checklist

### Functional Tests

- [ ] Specialty section appears when "Clinic" is selected
- [ ] Specialty section hides when other types are selected
- [ ] Specialties load from API correctly
- [ ] Loading state displays during fetch
- [ ] Multiple specialties can be selected
- [ ] Selected specialties can be deselected
- [ ] Selected count updates correctly
- [ ] State persists when navigating back/forward in wizard
- [ ] Review step shows selected specialties

### Edge Cases

- [ ] No specialties available (empty state)
- [ ] API error (error state)
- [ ] Switching from Clinic to another type clears specialties
- [ ] Switching back to Clinic restores previous selections

### Browser Compatibility

- [ ] Chrome
- [ ] Firefox
- [ ] Safari
- [ ] Edge

---

## Dependencies

### Existing Components

- ✅ `@healthai/ui` - Checkbox, Label components
- ✅ `/api/specialties` - API endpoint
- ✅ `SpecialtiesStep` - Reference implementation

### No New Dependencies Required

All required components and APIs already exist.

---

## Risks and Mitigations

### Risk 1: Duplicate Specialty Selection

**Risk:** User might select specialties in both Basic Details and Specialties step  
**Mitigation:** The Specialties step already handles this - it shows previously selected specialties

### Risk 2: API Performance

**Risk:** Fetching specialties might slow down Basic Details step  
**Mitigation:** Only fetch when "Clinic" is selected, not on initial load

### Risk 3: State Synchronization

**Risk:** Specialty selections might not sync between Basic Details and Specialties step  
**Mitigation:** Both steps use the same `data.specialtyIds` array in wizard state

---

## Success Criteria

1. ✅ Specialty dropdown appears in Basic Details for Clinic type
2. ✅ Specialties load from API correctly
3. ✅ Multiple specialties can be selected
4. ✅ "Dental" specialty can be selected for dental clinics
5. ✅ State persists through wizard navigation
6. ✅ No breaking changes to existing wizard flow
7. ✅ Code follows existing patterns (same as SpecialtiesStep)

---

## Related Documents

- `.kiro/context/current-phase.md` - Current development phase
- `.kiro/specs/tenant-specialty-selection/requirements.md` - Original specialty selection feature
- `apps/super-admin/components/super-admin/wizard-steps/specialties-step.tsx` - Reference implementation

---

## Notes

- This is a **small atomic change** as requested by the user
- Pattern already exists in `SpecialtiesStep` - we're just reusing it
- No changes to API or backend required
- Supports future dental portal development by allowing specialty selection early in wizard

---

**Status:** Ready for Implementation  
**Estimated Effort:** 50 minutes  
**Complexity:** Low (reusing existing patterns)
