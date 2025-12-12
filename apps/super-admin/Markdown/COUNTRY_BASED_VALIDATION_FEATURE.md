# Country-Based State Selection and Validation Feature

## Overview
Enhanced the tenant onboarding wizard with intelligent country-based form behavior, including dynamic state selection and country-specific validation for phone numbers and postal codes.

## Features Implemented

### 1. Country-First Selection
- **Country field moved to top** of the address section
- Users must select country before filling other address fields
- Country selection triggers automatic updates to dependent fields

### 2. Dynamic State/Province Selection

#### Countries with Dropdown Lists:
- **USA**: All 50 states
- **Canada**: All 13 provinces and territories
- **UK**: England, Scotland, Wales, Northern Ireland
- **Australia**: All 8 states and territories
- **India**: All 28 states and 8 union territories

#### Other Countries:
- Free-text input for state/province

### 3. Country-Specific Validation

#### United States (USA)
- **ZIP Code**: 5 digits or 5+4 format (e.g., 10001 or 10001-1234)
- **Phone**: US format with optional +1 (e.g., +1 (555) 123-4567)

#### Canada
- **Postal Code**: Canadian format (e.g., K1A 0B1)
- **Phone**: North American format with optional +1

#### United Kingdom (UK)
- **Postcode**: UK postcode format (e.g., SW1A 1AA)
- **Phone**: UK format with optional +44 (e.g., +44 20 7946 0958)

#### Australia
- **Postcode**: 4-digit format (e.g., 2000)
- **Phone**: Australian format with optional +61 (e.g., +61 2 1234 5678)

#### India
- **PIN Code**: 6-digit format (e.g., 110001)
- **Phone**: 10-digit format with optional +91 (e.g., +91 9876543210)

#### Other Countries
- **Postal Code**: Any format accepted
- **Phone**: Any format accepted

### 4. Real-Time Validation
- **Inline validation** as user types
- **Error messages** display below fields with specific format requirements
- **Visual feedback** with red border on invalid fields
- **Blur validation** confirms format when user leaves field

### 5. Smart Field Reset
When country changes:
- State field is cleared
- ZIP/Postal code is cleared
- Phone number is cleared
- Validation errors are reset

## User Experience Flow

1. **Select Country** → Determines validation rules and state options
2. **Enter Address** → Street, City
3. **Select/Enter State** → Dropdown if available, text input otherwise
4. **Enter Postal Code** → Validated against country format
5. **Enter Phone** → Validated against country format
6. **Real-time Feedback** → Immediate validation with helpful error messages

## Technical Implementation

### File Modified
`components/super-admin/wizard-steps/basic-details-step.tsx`

### Key Components

1. **COUNTRY_STATES**: Mapping of countries to their states/provinces
2. **COUNTRY_VALIDATION**: Regex patterns and placeholders for each country
3. **Dynamic State Rendering**: Conditional dropdown vs text input
4. **Validation Functions**: `validatePhone()` and `validateZipCode()`
5. **Error State Management**: Real-time error display

### Validation Patterns
- Uses regex patterns specific to each country's format
- Provides helpful placeholder text
- Shows format examples in error messages

## Benefits

1. **Improved Data Quality**: Country-specific validation ensures correct formats
2. **Better UX**: Dynamic state dropdowns prevent typos
3. **Reduced Errors**: Real-time validation catches issues immediately
4. **International Support**: Handles multiple country formats correctly
5. **User Guidance**: Clear placeholders and error messages help users

## Future Enhancements (Optional)

1. Add more countries with state lists
2. Implement phone number formatting as user types
3. Add postal code lookup/autocomplete
4. Support multiple phone number formats per country
5. Add country flag icons to country dropdown

## Testing Checklist

- [x] Country selection updates state dropdown
- [x] State dropdown shows correct states for each country
- [x] ZIP/Postal code validation works for each country
- [x] Phone validation works for each country
- [x] Error messages display correctly
- [x] Fields reset when country changes
- [x] Form submission validates all fields

## Date
December 9, 2025
