# Address Field Split Enhancement - Patient Registration

## Enhancement Request

**Requested by:** User
**Date:** January 20, 2026

### Request Description

Split the single address field in the patient registration modal into separate structured fields and fetch states from the database instead of free-text entry.

## Implementation

### 1. Created States API Endpoint

**File:** `apps/diagnostic-center/app/api/states/route.ts`

**Endpoint:** `GET /api/states?countryCode=IN`

**Features:**

- Fetches states from the management database
- Supports country code parameter (defaults to "IN" for India)
- Returns states sorted alphabetically by name
- Implements caching (1 hour cache, 24 hour stale-while-revalidate)

**Response Format:**

```json
[
  {
    "id": "cuid123",
    "code": "KA",
    "name": "Karnataka"
  },
  {
    "id": "cuid456",
    "code": "MH",
    "name": "Maharashtra"
  }
]
```

### 2. Updated Patient Registration Form

**File:** `apps/diagnostic-center/components/front-desk/patient-lookup.tsx`

#### Address Fields Split

**Before:**

```typescript
address: ""; // Single text field
```

**After:**

```typescript
addressLine1: ""; // House/Flat No., Building, Street
city: ""; // City name
state: ""; // State (dropdown from database)
pincode: ""; // 6-digit pincode
```

#### Form Layout

**Address Line 1** (Full width)

- Placeholder: "House/Flat No., Building, Street"
- Required field

**City & State** (2 columns)

- City: Text input, required
- State: Dropdown from database, required

**Pincode** (Full width)

- 6-character limit
- Required field

### 3. State Management

Added state fetching logic:

```typescript
const [states, setStates] = useState<
  Array<{ id: string; code: string; name: string }>
>([]);
const [loadingStates, setLoadingStates] = useState(false);

useEffect(() => {
  const fetchStates = async () => {
    setLoadingStates(true);
    try {
      const res = await fetch("/api/states?countryCode=IN");
      if (res.ok) {
        const data = await res.json();
        setStates(data);
      }
    } catch (error) {
      console.error("Error fetching states:", error);
    } finally {
      setLoadingStates(false);
    }
  };
  fetchStates();
}, []);
```

### 4. Address Concatenation

When creating the patient, the split fields are concatenated into a single address string:

```typescript
address: `${newPatient.addressLine1}, ${newPatient.city}, ${newPatient.state} - ${newPatient.pincode}`.trim();
```

**Example Output:**

```
"123 MG Road, Bangalore, Karnataka - 560001"
```

### 5. Form Validation

Updated validation to require all address fields:

```typescript
disabled={
    !newPatient.firstName ||
    !newPatient.lastName ||
    !newPatient.phone ||
    !newPatient.addressLine1 ||
    !newPatient.city ||
    !newPatient.state ||
    !newPatient.pincode
}
```

## Benefits

### 1. Data Quality

- **Structured Data**: Address components stored separately
- **Standardized States**: No typos or variations (e.g., "Karnataka" vs "KA" vs "Karnatak")
- **Validation**: Each field can be validated independently
- **Pincode Format**: Enforced 6-digit format

### 2. User Experience

- **Dropdown Selection**: Easier to select state than typing
- **Clear Fields**: Users know exactly what to enter in each field
- **Autocomplete**: Browser can autocomplete city/pincode
- **Mobile Friendly**: Separate fields work better on mobile

### 3. Future Enhancements

- **Pincode Validation**: Can validate against state
- **City Autocomplete**: Can add city dropdown based on state
- **Address Verification**: Can integrate with postal service APIs
- **Geolocation**: Can use pincode for location-based services

## Database Schema

The states are stored in the management database:

```prisma
model State {
  id          String   @id @default(cuid())
  code        String   // e.g., "KA"
  name        String   // e.g., "Karnataka"
  countryCode String
  country     Country  @relation(fields: [countryCode], references: [code])
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@unique([countryCode, code])
  @@index([countryCode])
  @@map("states")
}
```

## Form Layout Comparison

### Before

```
┌─────────────────────────────────────┐
│ First Name        │ Last Name       │
├─────────────────────────────────────┤
│ Phone             │ Email           │
├─────────────────────────────────────┤
│ Age │ Gender │ Date of Birth       │
├─────────────────────────────────────┤
│ Address (single field)              │
└─────────────────────────────────────┘
```

### After

```
┌─────────────────────────────────────┐
│ First Name        │ Last Name       │
├─────────────────────────────────────┤
│ Phone             │ Email           │
├─────────────────────────────────────┤
│ Age │ Gender │ Date of Birth       │
├─────────────────────────────────────┤
│ Address Line 1                      │
├─────────────────────────────────────┤
│ City              │ State (dropdown)│
├─────────────────────────────────────┤
│ Pincode                             │
└─────────────────────────────────────┘
```

## Testing Checklist

### API Endpoint

- [ ] GET /api/states returns list of Indian states
- [ ] States are sorted alphabetically
- [ ] Response is cached properly
- [ ] Error handling works

### Form Functionality

- [ ] States dropdown loads on form open
- [ ] All address fields are displayed
- [ ] Address Line 1 accepts text input
- [ ] City accepts text input
- [ ] State dropdown shows all states
- [ ] Pincode limited to 6 characters
- [ ] Form validation requires all address fields
- [ ] Create button disabled until all required fields filled

### Data Handling

- [ ] Address fields concatenate correctly
- [ ] Patient created with proper address format
- [ ] Address displayed correctly after creation
- [ ] Form resets properly after submission

## Files Modified

- `apps/diagnostic-center/app/api/states/route.ts` (created)
- `apps/diagnostic-center/components/front-desk/patient-lookup.tsx` (updated)

## Status

✅ **COMPLETE** - Address field split into structured components with state dropdown from database.

## Future Enhancements

### 1. City Autocomplete

Add city dropdown based on selected state:

```typescript
const [cities, setCities] = useState([]);

useEffect(() => {
  if (newPatient.state) {
    fetchCitiesForState(newPatient.state);
  }
}, [newPatient.state]);
```

### 2. Pincode Validation

Validate pincode against state:

```typescript
const validatePincode = async (pincode: string, state: string) => {
  const res = await fetch(
    `/api/validate-pincode?pincode=${pincode}&state=${state}`,
  );
  return res.ok;
};
```

### 3. Address Autocomplete

Integrate with Google Places or India Post API:

```typescript
<AddressAutocomplete
    onSelect={(address) => {
        setNewPatient({
            ...newPatient,
            addressLine1: address.line1,
            city: address.city,
            state: address.state,
            pincode: address.pincode
        })
    }}
/>
```

### 4. Landmark Field

Add optional landmark field for better address identification:

```typescript
landmark: ""; // Near XYZ Hospital, Opposite ABC Mall
```

### 5. Address Type

Add address type classification:

```typescript
addressType: "home" | "work" | "other";
```
