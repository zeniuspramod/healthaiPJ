"use client";

import { useEffect, useState } from "react";
import { StepProps } from "../tenant-onboarding-wizard";
import {
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui"

const TIMEZONES = [
  { value: 'UTC', label: 'UTC' },
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'America/Phoenix', label: 'Arizona Time (MST)' },
  { value: 'America/Anchorage', label: 'Alaska Time (AKT)' },
  { value: 'Pacific/Honolulu', label: 'Hawaii Time (HST)' },
  { value: 'Europe/London', label: 'London (GMT)' },
  { value: 'Europe/Paris', label: 'Paris (CET)' },
  { value: 'Asia/Dubai', label: 'Dubai (GST)' },
  { value: 'Asia/Kolkata', label: 'India (IST)' },
  { value: 'Asia/Singapore', label: 'Singapore (SGT)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEDT)' },
];

// Country-specific states/provinces
const COUNTRY_STATES: Record<string, string[]> = {
  USA: ['Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming'],
  Canada: ['Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 'Newfoundland and Labrador', 'Northwest Territories', 'Nova Scotia', 'Nunavut', 'Ontario', 'Prince Edward Island', 'Quebec', 'Saskatchewan', 'Yukon'],
  UK: ['England', 'Scotland', 'Wales', 'Northern Ireland'],
  Australia: ['Australian Capital Territory', 'New South Wales', 'Northern Territory', 'Queensland', 'South Australia', 'Tasmania', 'Victoria', 'Western Australia'],
  India: ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'],
};

// Country-specific validation patterns
const COUNTRY_VALIDATION = {
  USA: {
    zipCode: { pattern: /^\d{5}(-\d{4})?$/, placeholder: 'e.g., 10001 or 10001-1234', label: 'ZIP Code' },
    phone: { pattern: /^(\+1\s?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/, placeholder: 'e.g., +1 (555) 123-4567' }
  },
  Canada: {
    zipCode: { pattern: /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/, placeholder: 'e.g., K1A 0B1', label: 'Postal Code' },
    phone: { pattern: /^(\+1\s?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/, placeholder: 'e.g., +1 (555) 123-4567' }
  },
  UK: {
    zipCode: { pattern: /^[A-Z]{1,2}\d{1,2}[A-Z]?\s?\d[A-Z]{2}$/i, placeholder: 'e.g., SW1A 1AA', label: 'Postcode' },
    phone: { pattern: /^(\+44\s?)?(\(0\)\s?)?(\d{4}\s?\d{6}|\d{3}\s?\d{3}\s?\d{4})$/, placeholder: 'e.g., +44 20 7946 0958' }
  },
  Australia: {
    zipCode: { pattern: /^\d{4}$/, placeholder: 'e.g., 2000', label: 'Postcode' },
    phone: { pattern: /^(\+61\s?)?(\(0\)\s?)?\d{1}\s?\d{4}\s?\d{4}$/, placeholder: 'e.g., +61 2 1234 5678' }
  },
  India: {
    zipCode: { pattern: /^\d{6}$/, placeholder: 'e.g., 110001', label: 'PIN Code' },
    phone: { pattern: /^(\+91\s?)?\d{10}$/, placeholder: 'e.g., +91 9876543210' }
  },
  Other: {
    zipCode: { pattern: /^.+$/, placeholder: 'Enter postal code', label: 'Postal Code' },
    phone: { pattern: /^.+$/, placeholder: 'Enter phone number' }
  }
};

interface Tenant {
  id: string;
  name: string;
  type: string;
}

export function BasicDetailsStep({ data, onChange }: StepProps) {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [isLoadingTenants, setIsLoadingTenants] = useState(false);
  const [phoneError, setPhoneError] = useState<string>('');
  const [zipError, setZipError] = useState<string>('');

  useEffect(() => {
    fetchTenants();
  }, []);

  const fetchTenants = async () => {
    setIsLoadingTenants(true);
    try {
      const response = await fetch('/api/tenants?pageSize=100');
      const result = await response.json();
      setTenants(result.tenants || []);
    } catch (error) {
      console.error('Error fetching tenants:', error);
    } finally {
      setIsLoadingTenants(false);
    }
  };

  // Get available states for selected country
  const availableStates = data.country && COUNTRY_STATES[data.country] ? COUNTRY_STATES[data.country] : [];
  const hasStateDropdown = availableStates.length > 0;

  // Get validation rules for selected country
  const countryValidation = COUNTRY_VALIDATION[data.country as keyof typeof COUNTRY_VALIDATION] || COUNTRY_VALIDATION.Other;

  // Handle country change
  const handleCountryChange = (value: string) => {
    onChange({
      country: value,
      state: '', // Reset state when country changes
      zipCode: '', // Reset zip code when country changes
      phone: '' // Reset phone when country changes
    });
    setPhoneError('');
    setZipError('');
  };

  // Validate phone number
  const validatePhone = (phone: string) => {
    if (!phone) {
      setPhoneError('');
      return;
    }
    if (!countryValidation.phone.pattern.test(phone)) {
      setPhoneError(`Invalid phone format for ${data.country}. ${countryValidation.phone.placeholder}`);
    } else {
      setPhoneError('');
    }
  };

  // Validate zip code
  const validateZipCode = (zipCode: string) => {
    if (!zipCode) {
      setZipError('');
      return;
    }
    if (!countryValidation.zipCode.pattern.test(zipCode)) {
      setZipError(`Invalid ${countryValidation.zipCode.label.toLowerCase()} format for ${data.country}. ${countryValidation.zipCode.placeholder}`);
    } else {
      setZipError('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Basic Tenant Information</h3>
        <p className="text-sm text-muted-foreground">
          Enter the fundamental details about the healthcare organization.
        </p>
      </div>

      <div className="grid gap-4">
        {/* Organization Name */}
        <div className="space-y-2">
          <Label htmlFor="name">
            Organization Name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="name"
            value={data.name}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder="e.g., City General Hospital"
          />
        </div>

        {/* Organization Type */}
        <div className="space-y-2">
          <Label htmlFor="type">
            Organization Type <span className="text-destructive">*</span>
          </Label>
          <Select
            value={data.type}
            onValueChange={(value: string) => onChange({ type: value as 'hospital' | 'clinic' | 'practice' | 'diagnostic_center' })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select organization type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hospital">Hospital</SelectItem>
              <SelectItem value="clinic">Clinic</SelectItem>
              <SelectItem value="practice">Practice</SelectItem>
              <SelectItem value="diagnostic_center">Diagnostic Center</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Parent Tenant (Optional) */}
        <div className="space-y-2">
          <Label htmlFor="parentTenant">Parent Organization (Optional)</Label>
          <Select
            value={data.parentTenantId || 'none'}
            onValueChange={(value: string) => onChange({ parentTenantId: value === 'none' ? undefined : value })}
            disabled={isLoadingTenants}
          >
            <SelectTrigger>
              <SelectValue placeholder={isLoadingTenants ? "Loading..." : "Select parent organization (optional)"} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None (Independent Organization)</SelectItem>
              {tenants.map((tenant) => (
                <SelectItem key={tenant.id} value={tenant.id}>
                  {tenant.name} ({tenant.type})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Select a parent organization if this is a subsidiary or branch location
          </p>
        </div>

        {/* Country - Moved to top */}
        <div className="space-y-2">
          <Label htmlFor="country">
            Country <span className="text-destructive">*</span>
          </Label>
          <Select
            value={data.country}
            onValueChange={handleCountryChange}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select country" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="USA">United States</SelectItem>
              <SelectItem value="Canada">Canada</SelectItem>
              <SelectItem value="UK">United Kingdom</SelectItem>
              <SelectItem value="Australia">Australia</SelectItem>
              <SelectItem value="India">India</SelectItem>
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Street Address */}
        <div className="space-y-2">
          <Label htmlFor="street">
            Street Address <span className="text-destructive">*</span>
          </Label>
          <Input
            id="street"
            value={data.street}
            onChange={(e) => onChange({ street: e.target.value })}
            placeholder="e.g., 123 Main Street"
          />
        </div>

        {/* City and State */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="city">
              City <span className="text-destructive">*</span>
            </Label>
            <Input
              id="city"
              value={data.city}
              onChange={(e) => onChange({ city: e.target.value })}
              placeholder="e.g., New York"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="state">
              State/Province <span className="text-destructive">*</span>
            </Label>
            {hasStateDropdown ? (
              <Select
                value={data.state}
                onValueChange={(value: string) => onChange({ state: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select state/province" />
                </SelectTrigger>
                <SelectContent>
                  {availableStates.map((state) => (
                    <SelectItem key={state} value={state}>
                      {state}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                id="state"
                value={data.state}
                onChange={(e) => onChange({ state: e.target.value })}
                placeholder="Enter state/province"
              />
            )}
          </div>
        </div>

        {/* Zip Code */}
        <div className="space-y-2">
          <Label htmlFor="zipCode">
            {countryValidation.zipCode.label} <span className="text-destructive">*</span>
          </Label>
          <Input
            id="zipCode"
            value={data.zipCode}
            onChange={(e) => {
              onChange({ zipCode: e.target.value });
              validateZipCode(e.target.value);
            }}
            onBlur={(e) => validateZipCode(e.target.value)}
            placeholder={countryValidation.zipCode.placeholder}
            className={zipError ? 'border-destructive' : ''}
          />
          {zipError && (
            <p className="text-xs text-destructive">{zipError}</p>
          )}
        </div>

        {/* Phone */}
        <div className="space-y-2">
          <Label htmlFor="phone">
            Phone Number <span className="text-destructive">*</span>
          </Label>
          <Input
            id="phone"
            value={data.phone}
            onChange={(e) => {
              onChange({ phone: e.target.value });
              validatePhone(e.target.value);
            }}
            onBlur={(e) => validatePhone(e.target.value)}
            placeholder={countryValidation.phone.placeholder}
            className={phoneError ? 'border-destructive' : ''}
          />
          {phoneError && (
            <p className="text-xs text-destructive">{phoneError}</p>
          )}
        </div>

        {/* Email */}
        <div className="space-y-2">
          <Label htmlFor="email">
            Email Address <span className="text-destructive">*</span>
          </Label>
          <Input
            id="email"
            type="email"
            value={data.email}
            onChange={(e) => onChange({ email: e.target.value })}
            placeholder="e.g., contact@hospital.com"
          />
        </div>

        {/* Timezone */}
        <div className="space-y-2">
          <Label htmlFor="timezone">Timezone</Label>
          <Select
            value={data.timezone}
            onValueChange={(value: string) => onChange({ timezone: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select timezone" />
            </SelectTrigger>
            <SelectContent>
              {TIMEZONES.map((tz) => (
                <SelectItem key={tz.value} value={tz.value}>
                  {tz.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

    </div>
  );
}
