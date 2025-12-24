import crypto from "crypto"

const ALGORITHM = "aes-256-gcm"
const IV_LENGTH = 16
const TAG_LENGTH = 16
const KEY_LENGTH = 32

/**
 * Get encryption key from environment or generate a secure one
 */
function getEncryptionKey(): Buffer {
    // In shared services, we expect this env var to be present
    const key = process.env.INTEGRATION_ENCRYPTION_KEY

    if (!key) {
        console.warn("INTEGRATION_ENCRYPTION_KEY not set. Using fallback (NOT SECURE FOR PRODUCTION)")
        // Fallback for development only
        return crypto.scryptSync("fallback-key-not-secure", "salt", KEY_LENGTH)
    }

    // Derive key from the environment variable
    return crypto.scryptSync(key, "healthai-integrations", KEY_LENGTH)
}

/**
 * Encrypt sensitive configuration data
 */
export function encryptConfig(data: Record<string, any>): string {
    try {
        const key = getEncryptionKey()
        const iv = crypto.randomBytes(IV_LENGTH)
        const cipher = crypto.createCipheriv(ALGORITHM, key, iv)

        const jsonString = JSON.stringify(data)
        let encrypted = cipher.update(jsonString, "utf8", "hex")
        encrypted += cipher.final("hex")

        const tag = cipher.getAuthTag()

        // Combine iv + encrypted + tag
        const result = iv.toString("hex") + encrypted + tag.toString("hex")
        return result
    } catch (error) {
        console.error("Encryption error:", error)
        throw new Error("Failed to encrypt configuration")
    }
}

/**
 * Decrypt sensitive configuration data
 */
export function decryptConfig(encryptedData: string): Record<string, any> {
    try {
        const key = getEncryptionKey()

        // Extract iv, encrypted data, and tag
        const iv = Buffer.from(encryptedData.slice(0, IV_LENGTH * 2), "hex")
        const tag = Buffer.from(encryptedData.slice(-TAG_LENGTH * 2), "hex")
        const encrypted = encryptedData.slice(IV_LENGTH * 2, -TAG_LENGTH * 2)

        const decipher = crypto.createDecipheriv(ALGORITHM, key, iv)
        decipher.setAuthTag(tag)

        let decrypted = decipher.update(encrypted, "hex", "utf8")
        decrypted += decipher.final("utf8")

        return JSON.parse(decrypted)
    } catch (error) {
        // console.error("Decryption error:", error) 
        // Failing to decrypt might happen if key changed or data is corrupt. 
        // Throwing error is correct.
        throw new Error("Failed to decrypt configuration")
    }
}

/**
 * Mask sensitive values for display (show last 4 characters)
 */
export function maskSensitiveValue(value: string): string {
    if (!value || value.length <= 4) return "****"
    return "****" + value.slice(-4)
}

/**
 * Check if a field should be encrypted (contains sensitive keywords)
 */
export function isSensitiveField(fieldName: string): boolean {
    const sensitiveKeywords = [
        "key",
        "token",
        "secret",
        "password",
        "auth",
        "credential",
        "sid",
    ]

    const lowerFieldName = fieldName.toLowerCase()
    return sensitiveKeywords.some(keyword => lowerFieldName.includes(keyword))
}
