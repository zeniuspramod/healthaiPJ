/**
 * MRN (Medical Record Number) Generation Utility
 * 
 * Generates unique Medical Record Numbers with tenant-specific prefixes
 * Format: {TENANT_PREFIX}-{SEQUENCE_NUMBER}
 * Example: HSP-000001, CLN-000001
 */

import prisma from '@/lib/db'

/**
 * Generate tenant-specific prefix from tenant name
 * Takes first 3 consonants from tenant name, uppercase
 * Falls back to first 3 characters if not enough consonants
 */
function generateTenantPrefix(tenantName: string): string {
  const consonants = tenantName.toUpperCase().replace(/[AEIOU\s\-_]/g, '')
  
  if (consonants.length >= 3) {
    return consonants.substring(0, 3)
  }
  
  // Fallback: use first 3 alphanumeric characters
  const alphanumeric = tenantName.toUpperCase().replace(/[^A-Z0-9]/g, '')
  return alphanumeric.substring(0, 3).padEnd(3, 'X')
}

/**
 * Generate next MRN for a tenant
 * 
 * @param tenantId - The tenant ID
 * @param tenantName - The tenant name (used for prefix generation)
 * @returns Promise<string> - The generated MRN
 * 
 * @example
 * const mrn = await generateMRN('tenant123', 'City Hospital')
 * // Returns: "CTY-000001"
 */
export async function generateMRN(tenantId: string, tenantName: string): Promise<string> {
  const prefix = generateTenantPrefix(tenantName)
  
  // Find the last patient for this tenant to get the next sequence number
  const lastPatient = await prisma.patient.findFirst({
    where: { 
      tenantId,
      mrn: {
        startsWith: prefix
      }
    },
    orderBy: { createdAt: 'desc' },
    select: { mrn: true }
  })
  
  let sequenceNumber = 1
  
  if (lastPatient?.mrn) {
    // Extract sequence number from MRN (format: PREFIX-NNNNNN)
    const parts = lastPatient.mrn.split('-')
    if (parts.length === 2) {
      const lastSequence = parseInt(parts[1], 10)
      if (!isNaN(lastSequence)) {
        sequenceNumber = lastSequence + 1
      }
    }
  }
  
  // Format: PREFIX-NNNNNN (6 digits, zero-padded)
  const mrn = `${prefix}-${sequenceNumber.toString().padStart(6, '0')}`
  
  return mrn
}

/**
 * Validate MRN format
 * 
 * @param mrn - The MRN to validate
 * @returns boolean - True if valid format
 */
export function isValidMRNFormat(mrn: string): boolean {
  // Format: 3 uppercase letters/numbers, hyphen, 6 digits
  const mrnRegex = /^[A-Z0-9]{3}-\d{6}$/
  return mrnRegex.test(mrn)
}

/**
 * Check if MRN is unique across the system
 * 
 * @param mrn - The MRN to check
 * @returns Promise<boolean> - True if unique
 */
export async function isMRNUnique(mrn: string): Promise<boolean> {
  const existingPatient = await prisma.patient.findUnique({
    where: { mrn },
    select: { id: true }
  })
  
  return !existingPatient
}
