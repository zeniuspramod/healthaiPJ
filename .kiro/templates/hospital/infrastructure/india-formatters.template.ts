/**
 * Hospital Portal - India-Specific Formatters
 *
 * PURPOSE: Formatting utilities for Indian locale
 * Currency, dates, phone numbers, government IDs
 *
 * FILE NAMING: india-formatters.ts
 * LOCATION: apps/hospital/lib/utils/india-formatters.ts
 */

// ============================================================================
// CURRENCY FORMATTING
// ============================================================================

/**
 * Format amount in Indian Rupees
 * Uses Indian numbering system (lakhs, crores)
 *
 * @example
 * formatCurrency(100000) // "₹1,00,000"
 * formatCurrency(10000000) // "₹1,00,00,000"
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount)
}

/**
 * Format amount without currency symbol
 *
 * @example
 * formatNumber(100000) // "1,00,000"
 */
export function formatNumber(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(amount)
}

/**
 * Format amount in words (Indian system)
 *
 * @example
 * formatAmountInWords(100000) // "One Lakh"
 * formatAmountInWords(10000000) // "One Crore"
 */
export function formatAmountInWords(amount: number): string {
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
  const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']

  if (amount === 0) return 'Zero'

  const crore = Math.floor(amount / 10000000)
  const lakh = Math.floor((amount % 10000000) / 100000)
  const thousand = Math.floor((amount % 100000) / 1000)
  const hundred = Math.floor((amount % 1000) / 100)
  const remainder = amount % 100

  let result = ''

  if (crore > 0) result += `${formatTwoDigits(crore, ones, tens, teens)} Crore `
  if (lakh > 0) result += `${formatTwoDigits(lakh, ones, tens, teens)} Lakh `
  if (thousand > 0) result += `${formatTwoDigits(thousand, ones, tens, teens)} Thousand `
  if (hundred > 0) result += `${ones[hundred]} Hundred `
  if (remainder > 0) result += formatTwoDigits(remainder, ones, tens, teens)

  return result.trim()
}

function formatTwoDigits(
  num: number,
  ones: string[],
  tens: string[],
  teens: string[]
): string {
  if (num < 10) return ones[num]
  if (num < 20) return teens[num - 10]
  return `${tens[Math.floor(num / 10)]} ${ones[num % 10]}`.trim()
}

// ============================================================================
// DATE FORMATTING
// ============================================================================

/**
 * Format date in Indian format (DD/MM/YYYY)
 *
 * @example
 * formatDate(new Date()) // "04/02/2026"
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d)
}

/**
 * Format date with time
 *
 * @example
 * formatDateTime(new Date()) // "04/02/2026, 10:30 AM"
 */
export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d)
}

/**
 * Format date in long format
 *
 * @example
 * formatDateLong(new Date()) // "4 February 2026"
 */
export function formatDateLong(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d)
}

/**
 * Format relative time
 *
 * @example
 * formatRelativeTime(new Date(Date.now() - 3600000)) // "1 hour ago"
 */
export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const rtf = new Intl.RelativeTimeFormat('en-IN', { numeric: 'auto' })
  const diff = d.getTime() - Date.now()
  const diffInSeconds = Math.round(diff / 1000)
  const diffInMinutes = Math.round(diff / 60000)
  const diffInHours = Math.round(diff / 3600000)
  const diffInDays = Math.round(diff / 86400000)

  if (Math.abs(diffInSeconds) < 60) return rtf.format(diffInSeconds, 'second')
  if (Math.abs(diffInMinutes) < 60) return rtf.format(diffInMinutes, 'minute')
  if (Math.abs(diffInHours) < 24) return rtf.format(diffInHours, 'hour')
  return rtf.format(diffInDays, 'day')
}

// ============================================================================
// PHONE FORMATTING
// ============================================================================

/**
 * Format Indian phone number
 *
 * @example
 * formatPhone('9876543210') // "+91 98765 43210"
 */
export function formatPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, '')
  if (cleaned.length === 10) {
    return `+91 ${cleaned.slice(0, 5)} ${cleaned.slice(5)}`
  }
  if (cleaned.length === 12 && cleaned.startsWith('91')) {
    return `+91 ${cleaned.slice(2, 7)} ${cleaned.slice(7)}`
  }
  return phone
}

// ============================================================================
// GOVERNMENT ID FORMATTING
// ============================================================================

/**
 * Format Aadhaar number
 *
 * @example
 * formatAadhaar('123456789012') // "1234 5678 9012"
 */
export function formatAadhaar(aadhaar: string): string {
  const cleaned = aadhaar.replace(/\D/g, '')
  if (cleaned.length === 12) {
    return `${cleaned.slice(0, 4)} ${cleaned.slice(4, 8)} ${cleaned.slice(8)}`
  }
  return aadhaar
}

/**
 * Mask Aadhaar number (show only last 4 digits)
 *
 * @example
 * maskAadhaar('123456789012') // "XXXX XXXX 9012"
 */
export function maskAadhaar(aadhaar: string): string {
  const cleaned = aadhaar.replace(/\D/g, '')
  if (cleaned.length === 12) {
    return `XXXX XXXX ${cleaned.slice(8)}`
  }
  return aadhaar
}

/**
 * Format ABHA number
 *
 * @example
 * formatAbha('12345678901234') // "12-3456-7890-1234"
 */
export function formatAbha(abha: string): string {
  const cleaned = abha.replace(/\D/g, '')
  if (cleaned.length === 14) {
    return `${cleaned.slice(0, 2)}-${cleaned.slice(2, 6)}-${cleaned.slice(6, 10)}-${cleaned.slice(10)}`
  }
  return abha
}

/**
 * Format PAN number
 *
 * @example
 * formatPan('ABCDE1234F') // "ABCDE1234F" (uppercase)
 */
export function formatPan(pan: string): string {
  return pan.toUpperCase()
}

/**
 * Format GST number
 *
 * @example
 * formatGst('22AAAAA0000A1Z5') // "22AAAAA0000A1Z5"
 */
export function formatGst(gst: string): string {
  return gst.toUpperCase()
}

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

/**
 * Validate Indian phone number
 */
export function isValidIndianPhone(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '')
  return /^[6-9]\d{9}$/.test(cleaned)
}

/**
 * Validate Aadhaar number
 */
export function isValidAadhaar(aadhaar: string): boolean {
  const cleaned = aadhaar.replace(/\D/g, '')
  return /^\d{12}$/.test(cleaned)
}

/**
 * Validate ABHA number
 */
export function isValidAbha(abha: string): boolean {
  const cleaned = abha.replace(/\D/g, '')
  return /^\d{14}$/.test(cleaned)
}

/**
 * Validate PAN number
 */
export function isValidPan(pan: string): boolean {
  return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan.toUpperCase())
}

/**
 * Validate GST number
 */
export function isValidGst(gst: string): boolean {
  return /^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}$/.test(gst.toUpperCase())
}

/**
 * Validate Indian pincode
 */
export function isValidPincode(pincode: string): boolean {
  return /^\d{6}$/.test(pincode)
}
