import crypto from 'crypto'

/**
 * Database Encryption Service
 * 
 * Provides encryption and decryption for sensitive database configuration data
 * using AES-256-GCM encryption with unique initialization vectors.
 * 
 * Requirements: 1.4, 14.1, 14.2
 */

export interface DatabaseConfig {
    host: string
    port: number
    database: string
    username: string
    password: string
    ssl?: boolean
    connectionTimeout?: number
}

export interface EncryptedData {
    encrypted: string
    iv: string
    authTag: string
}

export class DatabaseEncryptionService {
    private static readonly ALGORITHM = 'aes-256-gcm'
    private static readonly IV_LENGTH = 16
    private static readonly AUTH_TAG_LENGTH = 16
    private static readonly KEY_LENGTH = 32

    /**
     * Get the encryption key from environment variables
     * The key should be a base64-encoded 256-bit (32-byte) key
     */
    private static getEncryptionKey(): Buffer {
        const keyString = process.env.DATABASE_ENCRYPTION_KEY

        if (!keyString) {
            throw new Error(
                'DATABASE_ENCRYPTION_KEY environment variable is not set. ' +
                'Please set it to a base64-encoded 256-bit key.'
            )
        }

        try {
            const key = Buffer.from(keyString, 'base64')

            if (key.length !== this.KEY_LENGTH) {
                throw new Error(
                    'Encryption key must be 32 bytes (256 bits). ' +
                    `Current key is ${key.length} bytes.`
                )
            }

            return key
        } catch (error) {
            throw new Error(
                'Invalid DATABASE_ENCRYPTION_KEY format. ' +
                'Key must be a valid base64-encoded string.'
            )
        }
    }

    /**
     * Generate a cryptographically secure random initialization vector
     */
    private static generateIV(): Buffer {
        return crypto.randomBytes(this.IV_LENGTH)
    }

    /**
     * Encrypt a connection string using AES-256-GCM
     * 
     * @param connectionString - The plaintext connection string to encrypt
     * @returns Encrypted data with IV and authentication tag
     */
    static encrypt(connectionString: string): EncryptedData {
        if (!connectionString) {
            throw new Error('Connection string cannot be empty')
        }

        const key = this.getEncryptionKey()
        const iv = this.generateIV()

        // Create cipher with AES-256-GCM
        const cipher = crypto.createCipheriv(this.ALGORITHM, key, iv)

        // Encrypt the connection string
        let encrypted = cipher.update(connectionString, 'utf8', 'base64')
        encrypted += cipher.final('base64')

        // Get the authentication tag
        const authTag = cipher.getAuthTag()

        return {
            encrypted,
            iv: iv.toString('base64'),
            authTag: authTag.toString('base64'),
        }
    }

    /**
     * Decrypt an encrypted connection string
     * 
     * @param encryptedData - The encrypted data with IV and auth tag
     * @returns The decrypted plaintext connection string
     */
    static decrypt(encryptedData: EncryptedData): string {
        if (!encryptedData.encrypted || !encryptedData.iv || !encryptedData.authTag) {
            throw new Error('Invalid encrypted data: missing required fields')
        }

        const key = this.getEncryptionKey()
        const iv = Buffer.from(encryptedData.iv, 'base64')
        const authTag = Buffer.from(encryptedData.authTag, 'base64')

        // Create decipher with AES-256-GCM
        const decipher = crypto.createDecipheriv(this.ALGORITHM, key, iv)
        decipher.setAuthTag(authTag)

        // Decrypt the connection string
        let decrypted = decipher.update(encryptedData.encrypted, 'base64', 'utf8')
        decrypted += decipher.final('utf8')

        return decrypted
    }

    /**
     * Encrypt database configuration object
     * 
     * @param config - Database configuration object
     * @returns Encrypted connection string data
     */
    static encryptConfig(config: DatabaseConfig): EncryptedData {
        const connectionString = this.buildConnectionString(config)
        return this.encrypt(connectionString)
    }

    /**
     * Decrypt database configuration
     * 
     * @param encryptedData - Encrypted connection string data
     * @returns Database configuration object
     */
    static decryptConfig(encryptedData: EncryptedData): DatabaseConfig {
        const connectionString = this.decrypt(encryptedData)
        return this.parseConnectionString(connectionString)
    }

    /**
     * Build a PostgreSQL connection string from config object
     * 
     * @param config - Database configuration
     * @returns PostgreSQL connection string
     */
    static buildConnectionString(config: DatabaseConfig): string {
        const {
            host,
            port,
            database,
            username,
            password,
            ssl = true,
            connectionTimeout = 10000,
        } = config

        // Encode password to handle special characters
        const encodedPassword = encodeURIComponent(password)

        // Build connection string
        let connectionString = `postgresql://${username}:${encodedPassword}@${host}:${port}/${database}`

        // Add query parameters
        const params: string[] = []
        if (ssl) {
            params.push('sslmode=require')
        }
        if (connectionTimeout) {
            params.push(`connect_timeout=${Math.floor(connectionTimeout / 1000)}`)
        }

        if (params.length > 0) {
            connectionString += '?' + params.join('&')
        }

        return connectionString
    }

    /**
     * Parse a PostgreSQL connection string into config object
     * 
     * @param connectionString - PostgreSQL connection string
     * @returns Database configuration object
     */
    static parseConnectionString(connectionString: string): DatabaseConfig {
        try {
            // Parse the connection string
            const url = new URL(connectionString)

            // Extract components
            const host = url.hostname
            const port = parseInt(url.port) || 5432
            const database = url.pathname.slice(1) // Remove leading slash
            const username = url.username
            const password = decodeURIComponent(url.password)

            // Parse query parameters
            const ssl = url.searchParams.get('sslmode') === 'require'
            const timeoutStr = url.searchParams.get('connect_timeout')
            const connectionTimeout = timeoutStr ? parseInt(timeoutStr) * 1000 : 10000

            return {
                host,
                port,
                database,
                username,
                password,
                ssl,
                connectionTimeout,
            }
        } catch (error) {
            throw new Error(
                `Failed to parse connection string: ${error instanceof Error ? error.message : 'Unknown error'}`
            )
        }
    }

    /**
     * Serialize encrypted data to a single string for database storage
     * 
     * @param encryptedData - Encrypted data object
     * @returns Serialized string
     */
    static serialize(encryptedData: EncryptedData): string {
        return JSON.stringify(encryptedData)
    }

    /**
     * Deserialize encrypted data from database storage
     * 
     * @param serialized - Serialized encrypted data string
     * @returns Encrypted data object
     */
    static deserialize(serialized: string): EncryptedData {
        try {
            const data = JSON.parse(serialized)

            if (!data.encrypted || !data.iv || !data.authTag) {
                throw new Error('Invalid serialized data format')
            }

            return data as EncryptedData
        } catch (error) {
            throw new Error(
                `Failed to deserialize encrypted data: ${error instanceof Error ? error.message : 'Unknown error'}`
            )
        }
    }

    /**
     * Generate a new encryption key (for setup/rotation)
     * This should be run once and the result stored securely
     * 
     * @returns Base64-encoded 256-bit encryption key
     */
    static generateEncryptionKey(): string {
        const key = crypto.randomBytes(this.KEY_LENGTH)
        return key.toString('base64')
    }

    /**
     * Validate that the encryption key is properly configured
     * 
     * @returns True if key is valid, throws error otherwise
     */
    static validateEncryptionKey(): boolean {
        try {
            this.getEncryptionKey()
            return true
        } catch (error) {
            throw error
        }
    }
}
