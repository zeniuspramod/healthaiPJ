'use client'

import { useEffect, useState } from 'react'
import { StepProps } from '../tenant-onboarding-wizard'
import {
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Checkbox,
} from '@healthai/ui'
import { Loader2 } from 'lucide-react'

// For simplicity, we keep the keys as they were but map from ISO code
const ORG_TYPES_STATIC = [
  { id: 'hospital', name: 'Hospital' },
  { id: 'clinic', name: 'Clinic' },
  { id: 'practice', name: 'Practice' },
  { id: 'diagnostic_center', name: 'Diagnostic Center' },
]

// Country-specific states/provinces
// Mapping ISO-2/Names to State Lists
// For simplicity, we keep the keys as they were but map from ISO code
const COUNTRY_STATES: Record<string, string[]> = {
  US: [
    'Alabama',
    'Alaska',
    'Arizona',
    'Arkansas',
    'California',
    'Colorado',
    'Connecticut',
    'Delaware',
    'Florida',
    'Georgia',
    'Hawaii',
    'Idaho',
    'Illinois',
    'Indiana',
    'Iowa',
    'Kansas',
    'Kentucky',
    'Louisiana',
    'Maine',
    'Maryland',
    'Massachusetts',
    'Michigan',
    'Minnesota',
    'Mississippi',
    'Missouri',
    'Montana',
    'Nebraska',
    'Nevada',
    'New Hampshire',
    'New Jersey',
    'New Mexico',
    'New York',
    'North Carolina',
    'North Dakota',
    'Ohio',
    'Oklahoma',
    'Oregon',
    'Pennsylvania',
    'Rhode Island',
    'South Carolina',
    'South Dakota',
    'Tennessee',
    'Texas',
    'Utah',
    'Vermont',
    'Virginia',
    'Washington',
    'West Virginia',
    'Wisconsin',
    'Wyoming',
  ],
  CA: [
    'Alberta',
    'British Columbia',
    'Manitoba',
    'New Brunswick',
    'Newfoundland and Labrador',
    'Northwest Territories',
    'Nova Scotia',
    'Nunavut',
    'Ontario',
    'Prince Edward Island',
    'Quebec',
    'Saskatchewan',
    'Yukon',
  ],
  UK: ['England', 'Scotland', 'Wales', 'Northern Ireland'], // Note: UK ISO is usually GB
  GB: ['England', 'Scotland', 'Wales', 'Northern Ireland'],
  AU: [
    'Australian Capital Territory',
    'New South Wales',
    'Northern Territory',
    'Queensland',
    'South Australia',
    'Tasmania',
    'Victoria',
    'Western Australia',
  ],
  IN: [
    'Andhra Pradesh',
    'Arunachal Pradesh',
    'Assam',
    'Bihar',
    'Chhattisgarh',
    'Goa',
    'Gujarat',
    'Haryana',
    'Himachal Pradesh',
    'Jharkhand',
    'Karnataka',
    'Kerala',
    'Madhya Pradesh',
    'Maharashtra',
    'Manipur',
    'Meghalaya',
    'Mizoram',
    'Nagaland',
    'Odisha',
    'Punjab',
    'Rajasthan',
    'Sikkim',
    'Tamil Nadu',
    'Telangana',
    'Tripura',
    'Uttar Pradesh',
    'Uttarakhand',
    'West Bengal',
  ],
}

// Country-specific validation patterns (Keys updated to ISO-2)
const COUNTRY_VALIDATION = {
  US: {
    zipCode: {
      pattern: /^\d{5}(-\d{4})?$/,
      placeholder: 'e.g., 10001 or 10001-1234',
      label: 'ZIP Code',
    },
    phone: {
      pattern: /^(\+1\s?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/,
      placeholder: 'e.g., +1 (555) 123-4567',
    },
  },
  CA: {
    zipCode: {
      pattern: /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/,
      placeholder: 'e.g., K1A 0B1',
      label: 'Postal Code',
    },
    phone: {
      pattern: /^(\+1\s?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/,
      placeholder: 'e.g., +1 (555) 123-4567',
    },
  },
  GB: {
    zipCode: {
      pattern: /^[A-Z]{1,2}\d{1,2}[A-Z]?\s?\d[A-Z]{2}$/i,
      placeholder: 'e.g., SW1A 1AA',
      label: 'Postcode',
    },
    phone: {
      pattern: /^(\+44\s?)?(\(0\)\s?)?(\d{4}\s?\d{6}|\d{3}\s?\d{3}\s?\d{4})$/,
      placeholder: 'e.g., +44 20 7946 0958',
    },
  },
  AU: {
    zipCode: { pattern: /^\d{4}$/, placeholder: 'e.g., 2000', label: 'Postcode' },
    phone: {
      pattern: /^(\+61\s?)?(\(0\)\s?)?\d{1}\s?\d{4}\s?\d{4}$/,
      placeholder: 'e.g., +61 2 1234 5678',
    },
  },
  IN: {
    zipCode: { pattern: /^\d{6}$/, placeholder: 'e.g., 110001', label: 'PIN Code' },
    phone: { pattern: /^(\+91\s?)?\d{10}$/, placeholder: 'e.g., +91 9876543210' },
  },
  Other: {
    zipCode: { pattern: /^.+$/, placeholder: 'Enter postal code', label: 'Postal Code' },
    phone: { pattern: /^.+$/, placeholder: 'Enter phone number' },
  },
}

interface Tenant {
  id: string
  name: string
  type: string
}

interface OrganizationType {
  id: string
  code: string
  name: string
}

interface Timezone {
  id: string
  identifier: string
  label: string
}

interface Country {
  code: string
  name: string
}

interface Specialty {
  id: string
  name: string
  description?: string
}

export function BasicDetailsStep({ data, onChange }: StepProps) {
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [orgTypes, setOrgTypes] = useState<OrganizationType[]>([])
  const [timezones, setTimezones] = useState<Timezone[]>([])
  const [countries, setCountries] = useState<Country[]>([])
  const [specialties, setSpecialties] = useState<Specialty[]>([])
  const [isLoadingTenants, setIsLoadingTenants] = useState(false)
  const [isLoadingMasterData, setIsLoadingMasterData] = useState(false)
  const [isLoadingSpecialties, setIsLoadingSpecialties] = useState(false)
  const [phoneError, setPhoneError] = useState<string>('')
  const [zipError, setZipError] = useState<string>('')

  useEffect(() => {
    fetchTenants()
    fetchMasterData()
  }, [])

  // Fetch specialties when organization type changes to "clinic"
  useEffect(() => {
    if (data.type === 'clinic') {
      fetchSpecialties()
    }
  }, [data.type])

  const fetchMasterData = async () => {
    setIsLoadingMasterData(true)
    try {
      const [orgTypesRes, timezonesRes, countriesRes] = await Promise.all([
        fetch('/api/master/organization-types'),
        fetch('/api/master/timezones'),
        fetch('/api/master/geography/countries'),
      ])

      if (orgTypesRes.ok) {
        setOrgTypes(await orgTypesRes.json())
      }
      if (timezonesRes.ok) {
        setTimezones(await timezonesRes.json())
      }
      if (countriesRes.ok) {
        const data = await countriesRes.json()
        if (Array.isArray(data)) {
          setCountries(data)
        } else {
          setCountries(data.countries || [])
        }
      }
    } catch (error) {
      console.error('Error fetching master data:', error)
    } finally {
      setIsLoadingMasterData(false)
    }
  }

  const fetchTenants = async () => {
    setIsLoadingTenants(true)
    try {
      const response = await fetch('/api/tenants?pageSize=100')
      const result = await response.json()
      setTenants(result.tenants || [])
    } catch (error) {
      console.error('Error fetching tenants:', error)
    } finally {
      setIsLoadingTenants(false)
    }
  }

  const fetchSpecialties = async () => {
    setIsLoadingSpecialties(true)
    try {
      const response = await fetch('/api/specialties')
      const result = await response.json()
      // API returns array directly, not wrapped in object
      setSpecialties(Array.isArray(result) ? result : [])
    } catch (error) {
      console.error('Error fetching specialties:', error)
    } finally {
      setIsLoadingSpecialties(false)
    }
  }

  const toggleSpecialty = (specialtyId: string) => {
    const currentIds = data.specialtyIds || []
    const newIds = currentIds.includes(specialtyId)
      ? currentIds.filter((id) => id !== specialtyId)
      : [...currentIds, specialtyId]

    onChange({ specialtyIds: newIds })
  }

  // Get available states for selected country
  const availableStates =
    data.country && COUNTRY_STATES[data.country] ? COUNTRY_STATES[data.country] : []
  const hasStateDropdown = availableStates.length > 0

  // Get validation rules for selected country
  const countryValidation =
    COUNTRY_VALIDATION[data.country as keyof typeof COUNTRY_VALIDATION] || COUNTRY_VALIDATION.Other

  // Handle country change
  const handleCountryChange = (value: string) => {
    onChange({
      country: value,
      state: '', // Reset state when country changes
      zipCode: '', // Reset zip code when country changes
      phone: '', // Reset phone when country changes
    })
    setPhoneError('')
    setZipError('')
  }

  // Validate phone number
  const validatePhone = (phone: string) => {
    if (!phone) {
      setPhoneError('')
      return
    }
    if (!countryValidation.phone.pattern.test(phone)) {
      setPhoneError(`Invalid phone format. ${countryValidation.phone.placeholder}`)
    } else {
      setPhoneError('')
    }
  }

  // Validate zip code
  const validateZipCode = (zipCode: string) => {
    if (!zipCode) {
      setZipError('')
      return
    }
    if (!countryValidation.zipCode.pattern.test(zipCode)) {
      setZipError(
        `Invalid ${countryValidation.zipCode.label.toLowerCase()} format. ${countryValidation.zipCode.placeholder}`
      )
    } else {
      setZipError('')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2 text-[#1E3A5F]">Organization Profile</h3>
        <p className="text-sm text-muted-foreground">
          Enter the business identity and primary contact information.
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

        {/* Organization Type & Parent */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="type">
              Organization Type <span className="text-destructive">*</span>
            </Label>
            <Select
              value={data.organizationTypeId || ''}
              onValueChange={(value: string) => {
                const selected = orgTypes.find((t) => t.id === value)
                if (selected) {
                  onChange({
                    organizationTypeId: value,
                    type: selected.code as any,
                  })
                }
              }}
              disabled={isLoadingMasterData}
            >
              <SelectTrigger>
                <SelectValue placeholder={isLoadingMasterData ? 'Loading...' : 'Select type'} />
              </SelectTrigger>
              <SelectContent>
                {orgTypes.map((type) => (
                  <SelectItem key={type.id} value={type.id}>
                    {type.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="parentTenant">Parent Organization (Optional)</Label>
            <Select
              value={data.parentTenantId || 'none'}
              onValueChange={(value: string) =>
                onChange({ parentTenantId: value === 'none' ? undefined : value })
              }
              disabled={isLoadingTenants}
            >
              <SelectTrigger>
                <SelectValue placeholder={isLoadingTenants ? 'Loading...' : 'None'} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None (Independent)</SelectItem>
                {tenants.map((tenant) => (
                  <SelectItem key={tenant.id} value={tenant.id}>
                    {tenant.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Specialties Section - Only for Clinic type */}
        {data.type === 'clinic' && (
          <div className="p-4 border rounded-lg bg-gray-50 space-y-4">
            <div>
              <h4 className="font-medium text-sm text-[#1E3A5F]">Specialties (Optional)</h4>
              <p className="text-xs text-muted-foreground mt-1">
                Select the medical specialties and services offered by this clinic
              </p>
            </div>

            {/* Loading state */}
            {isLoadingSpecialties && (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            )}

            {/* Empty state */}
            {!isLoadingSpecialties && specialties.length === 0 && (
              <div className="text-center py-4 text-muted-foreground">
                <p className="text-sm">No specialties available.</p>
                <p className="text-xs mt-1">
                  Please create specialties from the Specialties management page first.
                </p>
              </div>
            )}

            {/* Specialty grid */}
            {!isLoadingSpecialties && specialties.length > 0 && (
              <div className="grid grid-cols-2 gap-3">
                {specialties.map((specialty) => (
                  <div
                    key={specialty.id}
                    className="flex items-start space-x-2 p-3 border rounded hover:bg-accent/50 transition-colors cursor-pointer"
                    onClick={() => toggleSpecialty(specialty.id)}
                  >
                    <Checkbox
                      id={`specialty-${specialty.id}`}
                      checked={data.specialtyIds?.includes(specialty.id)}
                      onCheckedChange={() => toggleSpecialty(specialty.id)}
                    />
                    <div className="flex-1">
                      <Label
                        htmlFor={`specialty-${specialty.id}`}
                        className="text-sm cursor-pointer font-medium"
                      >
                        {specialty.name}
                      </Label>
                      {specialty.description && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {specialty.description}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Selected count */}
            {data.specialtyIds && data.specialtyIds.length > 0 && (
              <p className="text-xs text-muted-foreground">
                {data.specialtyIds.length}{' '}
                {data.specialtyIds.length === 1 ? 'specialty' : 'specialties'} selected
              </p>
            )}
          </div>
        )}

        {/* Primary Contact Section */}
        <div className="p-4 border rounded-lg bg-gray-50 space-y-4">
          <h4 className="font-medium text-sm text-[#1E3A5F]">Primary Contact Information</h4>

          <div className="space-y-2">
            <Label htmlFor="contactName">
              Contact Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="contactName"
              value={data.primaryContact?.name || ''}
              onChange={(e) =>
                onChange({
                  primaryContact: { ...data.primaryContact, name: e.target.value },
                })
              }
              placeholder="Full Name"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="email">
                Email Address <span className="text-destructive">*</span>
              </Label>
              <Input
                id="email"
                type="email"
                value={data.primaryContact?.email || ''}
                onChange={(e) =>
                  onChange({
                    email: e.target.value,
                    primaryContact: { ...data.primaryContact, email: e.target.value },
                  })
                }
                placeholder="contact@hospital.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">
                Phone Number <span className="text-destructive">*</span>
              </Label>
              <Input
                id="phone"
                value={data.primaryContact?.phone || ''}
                onChange={(e) => {
                  onChange({
                    phone: e.target.value,
                    primaryContact: { ...data.primaryContact, phone: e.target.value },
                  })
                  validatePhone(e.target.value)
                }}
                onBlur={(e) => validatePhone(e.target.value)}
                placeholder={countryValidation.phone.placeholder}
                className={phoneError ? 'border-destructive' : ''}
              />
              {phoneError && <p className="text-xs text-destructive">{phoneError}</p>}
            </div>
          </div>
        </div>

        {/* Address & Location */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="country">
              Country <span className="text-destructive">*</span>
            </Label>
            <Select
              value={data.country}
              onValueChange={handleCountryChange}
              disabled={isLoadingMasterData}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select country" />
              </SelectTrigger>
              <SelectContent>
                {countries.length > 0 ? (
                  countries.map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      {c.name}
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem value="Other">Other</SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="timezone">
              Timezone <span className="text-destructive">*</span>
            </Label>
            <Select
              value={data.timezone}
              onValueChange={(value: string) => onChange({ timezone: value })}
              disabled={isLoadingMasterData}
            >
              <SelectTrigger>
                <SelectValue placeholder={isLoadingMasterData ? 'Loading...' : 'Select timezone'} />
              </SelectTrigger>
              <SelectContent>
                {timezones.map((tz) => (
                  <SelectItem key={tz.id} value={tz.identifier}>
                    {tz.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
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
        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="city">
              City <span className="text-destructive">*</span>
            </Label>
            <Input
              id="city"
              value={data.city}
              onChange={(e) => onChange({ city: e.target.value })}
              placeholder="City"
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
                  <SelectValue placeholder="State" />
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
                placeholder="State"
              />
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="zipCode">
              {countryValidation.zipCode.label} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="zipCode"
              value={data.zipCode}
              onChange={(e) => {
                onChange({ zipCode: e.target.value })
                validateZipCode(e.target.value)
              }}
              onBlur={(e) => validateZipCode(e.target.value)}
              placeholder={countryValidation.zipCode.placeholder}
              className={zipError ? 'border-destructive' : ''}
            />
            {zipError && <p className="text-xs text-destructive">{zipError}</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
