/**
 * Hospital Portal - Field-Level Encryption Service
 *
 * PURPOSE: Encrypt sensitive fields (Aadhaar, ABHA, PAN) at rest
 * Compliant with UIDAI guidelines and DPDP Act 2023
 *
 * PRINCIPLES:
 * - Aadhaar MUST be encrypted at rest (UIDAI mandate)
 * - Use AES-256-GCM for encryption
 * - Tenant-specific keys for multi-tenant isolation
 * - Searchable encryption via blind indexes
 *
 * Requirements: 12.7
 */

import * as crypto from 'crypto'

// ============================================================================
// SECTION 1: ENCRYPTION CONFIGURATION
// ============================================================================

export const ENCRYPTED_FIELDS = [
  'aadhaar',
  'abhaNumber',
  'pan',
  'passport',
  'drivingLicense',
  'bankAccountNumber',
] as const

export type EncryptedFieldType = (typeof ENCRYPTED_FIELDS)[number]

const ENCRYPTION_CONFIG = {
  algorithm: 'aes-256-gcm' as const,
  keyLength: 32,
  ivLength: 12,
  tagLength: 16,
  saltLength: 16,
  iterations: 100000,
}

export interface EncryptedField {
  encrypted: string
  blindIndex: string
  maskedDisplay: string
}

// ============================================================================
// SECTION 2: KEY MANAGEMENT
// ============================================================================

function getMasterKey(): Buffer {
  const masterKey = process.env.HOSPITAL_ENCRYPTION_KEY || process.env.ENCRYPTION_MASTER_KEY

  if (!masterKey) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('HOSPITAL_ENCRYPTION_KEY or ENCRYPTION_MASTER_KEY must be set in production')
    }
    console.warn('[FIELD_ENCRYPTION] Using development fallback key - NOT SECURE FOR PRODUCTION')
    return crypto.scryptSync('dev-fallback-key-not-secure', 'healthai-hospital', ENCRYPTION_CONFIG.keyLength)
  }

  return crypto.scryptSync(masterKey, 'healthai-hospital-fields', ENCRYPTION_CONFIG.keyLength)
}

function deriveTenantKey(tenantId: string): Buffer {
  const masterKey = getMasterKey()
  return crypto.scryptSync(
    masterKey,
    `tenant:${tenantId}`,
    ENCRYPTION_CONFIG.keyLength,
    { N: 16384, r: 8, p: 1 }
  )
}

function getCurrentKeyVersion(): string {
  return process.env.HOSPITAL_ENCRYPTION_KEY_VERSION || 'v1'
}

// ============================================================================
// SECTION 3: CORE ENCRYPTION/DECRYPTION
// ============================================================================

export function encryptValue(plaintext: string, tenantId: string): string {
  if (!plaintext) return ''

  const key = deriveTenantKey(tenantId)
  const iv = crypto.randomBytes(ENCRYPTION_CONFIG.ivLength)
  const keyVersion = getCurrentKeyVersion()

  const cipher = crypto.createCipheriv(ENCRYPTION_CONFIG.algorithm, key, iv)
  
  let encrypted = cipher.update(plaintext, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  
  const tag = cipher.getAuthTag()

  return `${keyVersion}:${iv.toString('hex')}:${encrypted}:${tag.toString('hex')}`
}

export function decryptValue(encrypted: string, tenantId: string): string {
  if (!encrypted || !encrypted.includes(':')) return encrypted

  const parts = encrypted.split(':')
  if (parts.length !== 4) {
    throw new Error('Invalid encrypted value format')
  }

  const [_keyVersion, ivHex, ciphertextHex, tagHex] = parts

  const key = deriveTenantKey(tenantId)
  const iv = Buffer.from(ivHex, 'hex')
  const ciphertext = Buffer.from(ciphertextHex, 'hex')
  const tag = Buffer.from(tagHex, 'hex')

  const decipher = crypto.createDecipheriv(ENCRYPTION_CONFIG.algorithm, key, iv)
  decipher.setAuthTag(tag)

  let decrypted = decipher.update(ciphertext, undefined, 'utf8')
  decrypted += decipher.final('utf8')

  return decrypted
}

// ============================================================================
// SECTION 4: BLIND INDEX GENERATION
// ============================================================================

export function generateBlindIndex(
  plaintext: string,
  tenantId: string,
  fieldType: string
): string {
  if (!plaintext) return ''

  const normalized = plaintext.toLowerCase().replace(/[^a-z0-9]/g, '')

  const key = deriveTenantKey(tenantId)
  const hmac = crypto.createHmac('sha256', key)
  hmac.update(`${fieldType}:${normalized}`)

  return hmac.digest('hex').slice(0, 32)
}

// ============================================================================
// SECTION 5: MASKED DISPLAY GENERATION
// ============================================================================

function maskAadhaar(aadhaar: string): string {
  const cleaned = aadhaar.replace(/\D/g, '')
  if (cleaned.length !== 12) return 'XXXX-XXXX-XXXX'
  return `XXXX-XXXX-${cleaned.slice(-4)}`
}

function maskABHA(abha: string): string {
  const cleaned = abha.replace(/\D/g, '')
  if (cleaned.length !== 14) return 'XX-XXXX-XXXX-XXXX'
  return `XX-XXXX-XXXX-${cleaned.slice(-4)}`
}

function maskPAN(pan: string): string {
  const cleaned = pan.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (cleaned.length !== 10) return 'XXXXXXXXXX'
  return `XXXXX${cleaned.slice(5, 9)}${cleaned.slice(-1)}`
}

// ============================================================================
// SECTION 6: FIELD-SPECIFIC ENCRYPTION FUNCTIONS
// ============================================================================

export function encryptAadhaar(aadhaar: string, tenantId: string): EncryptedField {
  const cleaned = aadhaar.replace(/\D/g, '')
  if (cleaned.length !== 12) {
    throw new Error('Invalid Aadhaar number: must be exactly 12 digits')
  }

  return {
    encrypted: encryptValue(cleaned, tenantId),
    blindIndex: generateBlindIndex(cleaned, tenantId, 'aadhaar'),
    maskedDisplay: maskAadhaar(cleaned),
  }
}

export function decryptAadhaar(encrypted: string, tenantId: string): string {
  const decrypted = decryptValue(encrypted, tenantId)

  if (!/^\d{12}$/.test(decrypted)) {
    throw new Error('Decrypted Aadhaar is invalid')
  }

  return decrypted
}

export function encryptABHA(abha: string, tenantId: string): EncryptedField {
  const cleaned = abha.replace(/\D/g, '')
  if (cleaned.length !== 14) {
    throw new Error('Invalid ABHA number: must be exactly 14 digits')
  }

  return {
    encrypted: encryptValue(cleaned, tenantId),
    blindIndex: generateBlindIndex(cleaned, tenantId, 'abha'),
    maskedDisplay: maskABHA(cleaned),
  }
}

export function decryptABHA(encrypted: string, tenantId: string): string {
  const decrypted = decryptValue(encrypted, tenantId)

  if (!/^\d{14}$/.test(decrypted)) {
    throw new Error('Decrypted ABHA is invalid')
  }

  return decrypted
}

export function encryptPAN(pan: string, tenantId: string): EncryptedField {
  const cleaned = pan.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(cleaned)) {
    throw new Error('Invalid PAN number: must be in format AAAAA0000A')
  }

  return {
    encrypted: encryptValue(cleaned, tenantId),
    blindIndex: generateBlindIndex(cleaned, tenantId, 'pan'),
    maskedDisplay: maskPAN(cleaned),
  }
}

export function decryptPAN(encrypted: string, tenantId: string): string {
  const decrypted = decryptValue(encrypted, tenantId)

  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(decrypted)) {
    throw new Error('Decrypted PAN is invalid')
  }

  return decrypted
}

// ============================================================================
// SECTION 7: KEY ROTATION SUPPORT
// ============================================================================

export function reEncryptField(encrypted: string, tenantId: string): string {
  const plaintext = decryptValue(encrypted, tenantId)
  return encryptValue(plaintext, tenantId)
}

export function needsReEncryption(encrypted: string): boolean {
  if (!encrypted || !encrypted.includes(':')) return false

  const [keyVersion] = encrypted.split(':')
  const currentVersion = getCurrentKeyVersion()

  return keyVersion !== currentVersion
}
