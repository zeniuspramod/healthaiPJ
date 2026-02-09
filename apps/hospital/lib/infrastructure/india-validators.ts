/**
 * Hospital Portal - India-Specific Validators
 *
 * PURPOSE: Validation utilities for Indian government IDs and formats
 *
 * Requirements: 17.4, 17.5, 10.2, 10.3, 10.4
 */

// ============================================================================
// VALIDATION RESULT TYPE
// ============================================================================

export interface ValidationResult {
  valid: boolean
  error?: string
}

// ============================================================================
// PHONE VALIDATION
// ============================================================================

/**
 * Validate Indian phone number
 * Must be 10 digits starting with 6-9
 *
 * @example
 * validatePhone('9876543210') // { valid: true }
 * validatePhone('1234567890') // { valid: false, error: 'Phone number must start with 6-9' }
 *
 * Requirements: 17.4, 10.2
 */
export function validatePhone(phone: string): ValidationResult {
  const cleaned = phone.replace(/\D/g, '')

  if (cleaned.length !== 10) {
    return { valid: false, error: 'Phone number must be exactly 10 digits' }
  }

  if (!/^[6-9]/.test(cleaned)) {
    return { valid: false, error: 'Phone number must start with 6-9' }
  }

  return { valid: true }
}

/**
 * Check if phone number is valid (simple boolean check)
 */
export function isValidPhone(phone: string): boolean {
  return validatePhone(phone).valid
}

// ============================================================================
// AADHAAR VALIDATION
// ============================================================================

/**
 * Validate Aadhaar number
 * Must be exactly 12 digits
 *
 * @example
 * validateAadhaar('123456789012') // { valid: true }
 * validateAadhaar('12345678901') // { valid: false, error: 'Aadhaar must be exactly 12 digits' }
 *
 * Requirements: 10.3
 */
export function validateAadhaar(aadhaar: string): ValidationResult {
  const cleaned = aadhaar.replace(/\D/g, '')

  if (cleaned.length !== 12) {
    return { valid: false, error: 'Aadhaar must be exactly 12 digits' }
  }

  // Aadhaar cannot start with 0 or 1
  if (/^[01]/.test(cleaned)) {
    return { valid: false, error: 'Aadhaar cannot start with 0 or 1' }
  }

  return { valid: true }
}

/**
 * Check if Aadhaar number is valid (simple boolean check)
 */
export function isValidAadhaar(aadhaar: string): boolean {
  return validateAadhaar(aadhaar).valid
}

// ============================================================================
// ABHA VALIDATION
// ============================================================================

/**
 * Validate ABHA (Ayushman Bharat Health Account) number
 * Must be exactly 14 digits
 *
 * @example
 * validateABHA('12345678901234') // { valid: true }
 * validateABHA('1234567890123') // { valid: false, error: 'ABHA must be exactly 14 digits' }
 *
 * Requirements: 10.4
 */
export function validateABHA(abha: string): ValidationResult {
  const cleaned = abha.replace(/\D/g, '')

  if (cleaned.length !== 14) {
    return { valid: false, error: 'ABHA must be exactly 14 digits' }
  }

  return { valid: true }
}

/**
 * Check if ABHA number is valid (simple boolean check)
 */
export function isValidABHA(abha: string): boolean {
  return validateABHA(abha).valid
}

// ============================================================================
// PINCODE VALIDATION
// ============================================================================

/**
 * Validate Indian pincode
 * Must be exactly 6 digits
 *
 * @example
 * validatePincode('110001') // { valid: true }
 * validatePincode('11000') // { valid: false, error: 'Pincode must be exactly 6 digits' }
 *
 * Requirements: 17.5
 */
export function validatePincode(pincode: string): ValidationResult {
  const cleaned = pincode.replace(/\D/g, '')

  if (cleaned.length !== 6) {
    return { valid: false, error: 'Pincode must be exactly 6 digits' }
  }

  // First digit cannot be 0
  if (cleaned.startsWith('0')) {
    return { valid: false, error: 'Pincode cannot start with 0' }
  }

  return { valid: true }
}

/**
 * Check if pincode is valid (simple boolean check)
 */
export function isValidPincode(pincode: string): boolean {
  return validatePincode(pincode).valid
}

// ============================================================================
// PAN VALIDATION
// ============================================================================

/**
 * Validate PAN (Permanent Account Number)
 * Format: AAAAA0000A (5 letters, 4 digits, 1 letter)
 *
 * @example
 * validatePAN('ABCDE1234F') // { valid: true }
 * validatePAN('ABCDE123F') // { valid: false, error: 'Invalid PAN format' }
 *
 * Requirements: 10.2 (general ID validation)
 */
export function validatePAN(pan: string): ValidationResult {
  const cleaned = pan.toUpperCase().trim()

  // PAN format: AAAAA0000A
  const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]$/

  if (!panRegex.test(cleaned)) {
    return { valid: false, error: 'Invalid PAN format. Expected: AAAAA0000A' }
  }

  // Fourth character indicates holder type
  const validHolderTypes = ['A', 'B', 'C', 'F', 'G', 'H', 'L', 'J', 'P', 'T']
  const holderType = cleaned.charAt(3)

  if (!validHolderTypes.includes(holderType)) {
    return { valid: false, error: 'Invalid PAN holder type' }
  }

  return { valid: true }
}

/**
 * Check if PAN is valid (simple boolean check)
 */
export function isValidPAN(pan: string): boolean {
  return validatePAN(pan).valid
}

// ============================================================================
// GST VALIDATION
// ============================================================================

/**
 * Validate GST (Goods and Services Tax) number
 * Format: 22AAAAA0000A1Z5
 * - First 2 digits: State code (01-37)
 * - Next 10 characters: PAN
 * - 13th character: Entity number (1-9 or A-Z)
 * - 14th character: Z (default)
 * - 15th character: Checksum
 *
 * @example
 * validateGST('22AAAAA0000A1Z5') // { valid: true }
 * validateGST('22AAAAA0000A1Z') // { valid: false, error: 'GST must be exactly 15 characters' }
 *
 * Requirements: 10.2 (general ID validation)
 */
export function validateGST(gst: string): ValidationResult {
  const cleaned = gst.toUpperCase().trim()

  if (cleaned.length !== 15) {
    return { valid: false, error: 'GST must be exactly 15 characters' }
  }

  // GST format regex
  const gstRegex = /^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}$/

  if (!gstRegex.test(cleaned)) {
    return { valid: false, error: 'Invalid GST format' }
  }

  // Validate state code (01-37)
  const stateCode = parseInt(cleaned.substring(0, 2), 10)
  if (stateCode < 1 || stateCode > 37) {
    return { valid: false, error: 'Invalid state code in GST' }
  }

  // Extract and validate embedded PAN
  const embeddedPan = cleaned.substring(2, 12)
  const panValidation = validatePAN(embeddedPan)
  if (!panValidation.valid) {
    return { valid: false, error: 'Invalid PAN embedded in GST' }
  }

  return { valid: true }
}

/**
 * Check if GST is valid (simple boolean check)
 */
export function isValidGST(gst: string): boolean {
  return validateGST(gst).valid
}

// ============================================================================
// COMBINED VALIDATION UTILITIES
// ============================================================================

/**
 * Validate any Indian government ID based on type
 */
export function validateGovernmentId(
  type: 'phone' | 'aadhaar' | 'abha' | 'pan' | 'gst' | 'pincode',
  value: string
): ValidationResult {
  switch (type) {
    case 'phone':
      return validatePhone(value)
    case 'aadhaar':
      return validateAadhaar(value)
    case 'abha':
      return validateABHA(value)
    case 'pan':
      return validatePAN(value)
    case 'gst':
      return validateGST(value)
    case 'pincode':
      return validatePincode(value)
    default:
      return { valid: false, error: 'Unknown ID type' }
  }
}
