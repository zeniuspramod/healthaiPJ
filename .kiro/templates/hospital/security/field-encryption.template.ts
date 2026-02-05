/**
 * Hospital Portal - Field-Level Encryption Template
 *
 * PURPOSE: Encrypt sensitive fields (Aadhaar, ABHA) at rest
 * Compliant with UIDAI guidelines and DPDP Act 2023
 *
 * PRINCIPLES:
 * - Aadhaar MUST be encrypted at rest (UIDAI mandate)
 * - Use AES-256-GCM for encryption
 * - Key rotation support
 * - Searchable encryption for lookups
 *
 * FILE NAMING: field-encryption.ts
 * LOCATION: packages/services/src/hospital/infrastructure/field-encryption.ts
 */

// ============================================================================
// SECTION 1: ENCRYPTION CONFIGURATION
// ============================================================================

/**
 * Fields that MUST be encrypted at rest
 */
export const ENCRYPTED_FIELDS = [
  'aadhaar',
  'abhaNumber',
  'pan',
  'passport',
  'drivingLicense',
  'bankAccountNumber',
  'ifscCode',
] as const

export type EncryptedField = (typeof ENCRYPTED_FIELDS)[number]

/**
 * Encryption algorithm configuration
 */
const ENCRYPTION_CONFIG = {
  algorithm: 'AES-GCM' as const,
  keyLength: 256,
  ivLength: 12, // 96 bits for GCM
  tagLength: 128, // 128 bits authentication tag
}

// ============================================================================
// SECTION 2: KEY MANAGEMENT
// ============================================================================

/**
 * Key management interface
 * In production, use AWS KMS, Azure Key Vault, or HashiCorp Vault
 */
interface KeyManager {
  getCurrentKeyId(): Promise<string>
  getKey(keyId: string): Promise<CryptoKey>
  rotateKey(): Promise<string>
}

/**
 * Development key manager (DO NOT USE IN PRODUCTION)
 * Replace with proper KMS integration
 */
class DevKeyManager implements KeyManager {
  private keys: Map<string, CryptoKey> = new Map()
  private currentKeyId: string = 'dev-key-v1'

  async getCurrentKeyId(): Promise<string> {
    return this.currentKeyId
  }

  async getKey(keyId: string): Promise<CryptoKey> {
    if (!this.keys.has(keyId)) {
      // In dev, derive key from environment variable
      const masterKey = process.env.ENCRYPTION_MASTER_KEY
      if (!masterKey) {
        throw new Error('ENCRYPTION_MASTER_KEY not set')
      }

      const encoder = new TextEncoder()
      const keyMaterial = await crypto.subtle.importKey(
        'raw',
        encoder.encode(masterKey.padEnd(32, '0').slice(0, 32)),
        'PBKDF2',
        false,
        ['deriveKey']
      )

      const key = await crypto.subtle.deriveKey(
        {
          name: 'PBKDF2',
          salt: encoder.encode(keyId),
          iterations: 100000,
          hash: 'SHA-256',
        },
        keyMaterial,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
      )

      this.keys.set(keyId, key)
    }

    return this.keys.get(keyId)!
  }

  async rotateKey(): Promise<string> {
    const newKeyId = `dev-key-v${Date.now()}`
    this.currentKeyId = newKeyId
    return newKeyId
  }
}

// Use environment-appropriate key manager
const keyManager: KeyManager = new DevKeyManager()

// ============================================================================
// SECTION 3: ENCRYPTION/DECRYPTION FUNCTIONS
// ============================================================================

/**
 * Encrypted value format
 * Stored as: keyId:iv:ciphertext:tag (all base64)
 */
interface EncryptedValue {
  keyId: string
  iv: string
  ciphertext: string
  tag: string
}

/**
 * Encrypt a sensitive field value
 *
 * @param plaintext - The value to encrypt
 * @returns Encrypted value string (keyId:iv:ciphertext)
 */
export async function encryptField(plaintext: string): Promise<string> {
  if (!plaintext) return ''

  const keyId = await keyManager.getCurrentKeyId()
  const key = await keyManager.getKey(keyId)

  // Generate random IV
  const iv = crypto.getRandomValues(new Uint8Array(ENCRYPTION_CONFIG.ivLength))

  // Encrypt
  const encoder = new TextEncoder()
  const ciphertext = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
      tagLength: ENCRYPTION_CONFIG.tagLength,
    },
    key,
    encoder.encode(plaintext)
  )

  // Encode to base64
  const ivBase64 = btoa(String.fromCharCode(...iv))
  const ciphertextBase64 = btoa(
    String.fromCharCode(...new Uint8Array(ciphertext))
  )

  // Return formatted string
  return `${keyId}:${ivBase64}:${ciphertextBase64}`
}

/**
 * Decrypt a sensitive field value
 *
 * @param encrypted - The encrypted value string
 * @returns Decrypted plaintext
 */
export async function decryptField(encrypted: string): Promise<string> {
  if (!encrypted || !encrypted.includes(':')) return encrypted

  const [keyId, ivBase64, ciphertextBase64] = encrypted.split(':')

  if (!keyId || !ivBase64 || !ciphertextBase64) {
    throw new Error('Invalid encrypted value format')
  }

  const key = await keyManager.getKey(keyId)

  // Decode from base64
  const iv = Uint8Array.from(atob(ivBase64), (c) => c.charCodeAt(0))
  const ciphertext = Uint8Array.from(atob(ciphertextBase64), (c) =>
    c.charCodeAt(0)
  )

  // Decrypt
  const plaintext = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv,
      tagLength: ENCRYPTION_CONFIG.tagLength,
    },
    key,
    ciphertext
  )

  const decoder = new TextDecoder()
  return decoder.decode(plaintext)
}

// ============================================================================
// SECTION 4: SEARCHABLE ENCRYPTION (BLIND INDEX)
// ============================================================================

/**
 * Generate a blind index for searchable encryption
 * Allows searching encrypted fields without decrypting
 *
 * @param plaintext - The value to index
 * @param salt - Tenant-specific salt
 * @returns Blind index hash
 */
export async function generateBlindIndex(
  plaintext: string,
  salt: string
): Promise<string> {
  if (!plaintext) return ''

  const encoder = new TextEncoder()
  const data = encoder.encode(`${salt}:${plaintext.toLowerCase()}`)

  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))

  // Return first 16 bytes as hex (sufficient for uniqueness)
  return hashArray
    .slice(0, 16)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

// ============================================================================
// SECTION 5: FIELD ENCRYPTION HELPERS
// ============================================================================

/**
 * Encrypt sensitive fields in an object
 *
 * @param data - Object with potentially sensitive fields
 * @param tenantSalt - Tenant-specific salt for blind indexes
 * @returns Object with encrypted fields and blind indexes
 */
export async function encryptSensitiveFields<T extends Record<string, unknown>>(
  data: T,
  tenantSalt: string
): Promise<T & { blindIndexes?: Record<string, string> }> {
  const result = { ...data } as T & { blindIndexes?: Record<string, string> }
  const blindIndexes: Record<string, string> = {}

  for (const field of ENCRYPTED_FIELDS) {
    if (field in data && typeof data[field] === 'string') {
      const plaintext = data[field] as string

      // Encrypt the field
      ;(result as any)[field] = await encryptField(plaintext)

      // Generate blind index for searching
      blindIndexes[`${field}Index`] = await generateBlindIndex(
        plaintext,
        tenantSalt
      )
    }
  }

  if (Object.keys(blindIndexes).length > 0) {
    result.blindIndexes = blindIndexes
  }

  return result
}

/**
 * Decrypt sensitive fields in an object
 *
 * @param data - Object with encrypted fields
 * @returns Object with decrypted fields
 */
export async function decryptSensitiveFields<T extends Record<string, unknown>>(
  data: T
): Promise<T> {
  const result = { ...data }

  for (const field of ENCRYPTED_FIELDS) {
    if (field in data && typeof data[field] === 'string') {
      const encrypted = data[field] as string
      if (encrypted.includes(':')) {
        ;(result as any)[field] = await decryptField(encrypted)
      }
    }
  }

  return result
}

// ============================================================================
// SECTION 6: AADHAAR-SPECIFIC ENCRYPTION (UIDAI COMPLIANT)
// ============================================================================

/**
 * Encrypt Aadhaar number per UIDAI guidelines
 * - Must be encrypted at rest
 * - Must not be stored in logs
 * - Must be masked in UI (show only last 4 digits)
 */
export async function encryptAadhaar(aadhaar: string): Promise<{
  encrypted: string
  blindIndex: string
  maskedDisplay: string
}> {
  // Validate Aadhaar format
  const cleaned = aadhaar.replace(/\D/g, '')
  if (cleaned.length !== 12) {
    throw new Error('Invalid Aadhaar number')
  }

  return {
    encrypted: await encryptField(cleaned),
    blindIndex: await generateBlindIndex(cleaned, 'aadhaar'),
    maskedDisplay: `XXXX-XXXX-${cleaned.slice(-4)}`,
  }
}

/**
 * Decrypt and validate Aadhaar
 */
export async function decryptAadhaar(encrypted: string): Promise<string> {
  const decrypted = await decryptField(encrypted)

  // Validate format after decryption
  if (!/^\d{12}$/.test(decrypted)) {
    throw new Error('Decrypted Aadhaar is invalid')
  }

  return decrypted
}

// ============================================================================
// SECTION 7: KEY ROTATION SUPPORT
// ============================================================================

/**
 * Re-encrypt a field with the current key
 * Used during key rotation
 */
export async function reEncryptField(encrypted: string): Promise<string> {
  const plaintext = await decryptField(encrypted)
  return encryptField(plaintext)
}

/**
 * Check if a field needs re-encryption (old key)
 */
export async function needsReEncryption(encrypted: string): Promise<boolean> {
  if (!encrypted || !encrypted.includes(':')) return false

  const [keyId] = encrypted.split(':')
  const currentKeyId = await keyManager.getCurrentKeyId()

  return keyId !== currentKeyId
}

// ============================================================================
// TEMPLATE USAGE CHECKLIST
// ============================================================================
/*
[ ] Set ENCRYPTION_MASTER_KEY in environment
[ ] Replace DevKeyManager with production KMS (AWS KMS, Azure Key Vault)
[ ] Add blindIndex columns to database schema for searchable fields
[ ] Use encryptSensitiveFields before saving to database
[ ] Use decryptSensitiveFields after reading from database
[ ] Implement key rotation schedule (quarterly recommended)
[ ] Never log decrypted sensitive values
[ ] Store maskedDisplay for UI, not decrypted values
*/
