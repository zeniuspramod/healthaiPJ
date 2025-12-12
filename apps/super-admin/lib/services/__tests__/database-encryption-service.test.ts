import { describe, it, expect, beforeAll } from 'vitest'
import { DatabaseEncryptionService, DatabaseConfig } from '../database-encryption-service'

describe('DatabaseEncryptionService', () => {
  beforeAll(() => {
    // Ensure encryption key is set for tests
    if (!process.env.DATABASE_ENCRYPTION_KEY) {
      process.env.DATABASE_ENCRYPTION_KEY = DatabaseEncryptionService.generateEncryptionKey()
    }
  })

  describe('encrypt and decrypt', () => {
    it('should encrypt and decrypt a connection string', () => {
      const connectionString = 'postgresql://user:password@localhost:5432/testdb'
      
      const encrypted = DatabaseEncryptionService.encrypt(connectionString)
      
      expect(encrypted.encrypted).toBeDefined()
      expect(encrypted.iv).toBeDefined()
      expect(encrypted.authTag).toBeDefined()
      
      const decrypted = DatabaseEncryptionService.decrypt(encrypted)
      
      expect(decrypted).toBe(connectionString)
    })

    it('should produce different encrypted values for the same input', () => {
      const connectionString = 'postgresql://user:password@localhost:5432/testdb'
      
      const encrypted1 = DatabaseEncryptionService.encrypt(connectionString)
      const encrypted2 = DatabaseEncryptionService.encrypt(connectionString)
      
      // Different IVs should produce different encrypted values
      expect(encrypted1.iv).not.toBe(encrypted2.iv)
      expect(encrypted1.encrypted).not.toBe(encrypted2.encrypted)
      
      // But both should decrypt to the same value
      expect(DatabaseEncryptionService.decrypt(encrypted1)).toBe(connectionString)
      expect(DatabaseEncryptionService.decrypt(encrypted2)).toBe(connectionString)
    })

    it('should throw error for empty connection string', () => {
      expect(() => DatabaseEncryptionService.encrypt('')).toThrow('Connection string cannot be empty')
    })

    it('should throw error for invalid encrypted data', () => {
      const invalidData = {
        encrypted: 'invalid',
        iv: '',
        authTag: '',
      }
      
      expect(() => DatabaseEncryptionService.decrypt(invalidData)).toThrow()
    })
  })

  describe('encryptConfig and decryptConfig', () => {
    it('should encrypt and decrypt database config', () => {
      const config: DatabaseConfig = {
        host: 'localhost',
        port: 5432,
        database: 'testdb',
        username: 'testuser',
        password: 'testpass123!@#',
        ssl: true,
        connectionTimeout: 10000,
      }
      
      const encrypted = DatabaseEncryptionService.encryptConfig(config)
      const decrypted = DatabaseEncryptionService.decryptConfig(encrypted)
      
      expect(decrypted).toEqual(config)
    })

    it('should handle special characters in password', () => {
      const config: DatabaseConfig = {
        host: 'localhost',
        port: 5432,
        database: 'testdb',
        username: 'testuser',
        password: 'p@ssw0rd!#$%^&*()',
        ssl: true,
      }
      
      const encrypted = DatabaseEncryptionService.encryptConfig(config)
      const decrypted = DatabaseEncryptionService.decryptConfig(encrypted)
      
      expect(decrypted.password).toBe(config.password)
    })
  })

  describe('buildConnectionString and parseConnectionString', () => {
    it('should build and parse connection string', () => {
      const config: DatabaseConfig = {
        host: 'db.example.com',
        port: 5432,
        database: 'mydb',
        username: 'admin',
        password: 'secret123',
        ssl: true,
        connectionTimeout: 15000,
      }
      
      const connectionString = DatabaseEncryptionService.buildConnectionString(config)
      const parsed = DatabaseEncryptionService.parseConnectionString(connectionString)
      
      expect(parsed).toEqual(config)
    })

    it('should handle passwords with special characters', () => {
      const config: DatabaseConfig = {
        host: 'localhost',
        port: 5432,
        database: 'testdb',
        username: 'user',
        password: 'p@ss:w/rd#123',
        ssl: false,
      }
      
      const connectionString = DatabaseEncryptionService.buildConnectionString(config)
      const parsed = DatabaseEncryptionService.parseConnectionString(connectionString)
      
      expect(parsed.password).toBe(config.password)
    })
  })

  describe('serialize and deserialize', () => {
    it('should serialize and deserialize encrypted data', () => {
      const connectionString = 'postgresql://user:password@localhost:5432/testdb'
      const encrypted = DatabaseEncryptionService.encrypt(connectionString)
      
      const serialized = DatabaseEncryptionService.serialize(encrypted)
      expect(typeof serialized).toBe('string')
      
      const deserialized = DatabaseEncryptionService.deserialize(serialized)
      expect(deserialized).toEqual(encrypted)
      
      const decrypted = DatabaseEncryptionService.decrypt(deserialized)
      expect(decrypted).toBe(connectionString)
    })

    it('should throw error for invalid serialized data', () => {
      expect(() => DatabaseEncryptionService.deserialize('invalid json')).toThrow()
      expect(() => DatabaseEncryptionService.deserialize('{}')).toThrow('Invalid serialized data format')
    })
  })

  describe('generateEncryptionKey', () => {
    it('should generate a valid base64 key', () => {
      const key = DatabaseEncryptionService.generateEncryptionKey()
      
      expect(typeof key).toBe('string')
      expect(key.length).toBeGreaterThan(0)
      
      // Should be valid base64
      const buffer = Buffer.from(key, 'base64')
      expect(buffer.length).toBe(32) // 256 bits
    })

    it('should generate unique keys', () => {
      const key1 = DatabaseEncryptionService.generateEncryptionKey()
      const key2 = DatabaseEncryptionService.generateEncryptionKey()
      
      expect(key1).not.toBe(key2)
    })
  })

  describe('validateEncryptionKey', () => {
    it('should validate a properly configured key', () => {
      expect(DatabaseEncryptionService.validateEncryptionKey()).toBe(true)
    })

    it('should throw error if key is not set', () => {
      const originalKey = process.env.DATABASE_ENCRYPTION_KEY
      delete process.env.DATABASE_ENCRYPTION_KEY
      
      expect(() => DatabaseEncryptionService.validateEncryptionKey()).toThrow(
        'DATABASE_ENCRYPTION_KEY environment variable is not set'
      )
      
      // Restore key
      process.env.DATABASE_ENCRYPTION_KEY = originalKey
    })
  })
})
