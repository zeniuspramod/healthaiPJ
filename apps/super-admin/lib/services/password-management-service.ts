import bcrypt from 'bcryptjs'
import crypto from 'crypto'

/**
 * Password Management Service
 * 
 * Provides secure password generation, validation, and hashing utilities
 * for super administrator and tenant administrator password management.
 * 
 * Requirements: 1.3, 2.4, 4.3, 5.2
 */

export interface PasswordGenerationOptions {
  length?: number
  includeUppercase?: boolean
  includeLowercase?: boolean
  includeNumbers?: boolean
  includeSpecialChars?: boolean
  excludeSimilarChars?: boolean
  excludeAmbiguousChars?: boolean
}

export interface PasswordStrengthResult {
  score: number // 0-4 (0 = very weak, 4 = very strong)
  feedback: string[]
  isValid: boolean
  meetsMinimumRequirements: boolean
}

export interface PasswordValidationRules {
  minLength: number
  requireUppercase: boolean
  requireLowercase: boolean
  requireNumbers: boolean
  requireSpecialChars: boolean
  maxLength?: number
}

export class PasswordManagementService {
  private static readonly DEFAULT_LENGTH = 16
  private static readonly MIN_LENGTH = 8
  private static readonly MAX_LENGTH = 128
  private static readonly SALT_ROUNDS = 12

  // Character sets for password generation
  private static readonly UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  private static readonly LOWERCASE = 'abcdefghijklmnopqrstuvwxyz'
  private static readonly NUMBERS = '0123456789'
  private static readonly SPECIAL_CHARS = '!@#$%^&*()_+-=[]{}|;:,.<>?'
  
  // Characters that can be confused (0/O, 1/l/I, etc.)
  private static readonly SIMILAR_CHARS = '0O1lI'
  private static readonly AMBIGUOUS_CHARS = '{}[]()/\\\'"`~,;.<>'

  // Default validation rules for super admin passwords
  private static readonly DEFAULT_VALIDATION_RULES: PasswordValidationRules = {
    minLength: 8,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
    maxLength: 128,
  }

  /**
   * Generate a cryptographically secure password
   * 
   * @param options - Password generation options
   * @returns Generated password string
   */
  static generateSecurePassword(options: PasswordGenerationOptions = {}): string {
    const {
      length = this.DEFAULT_LENGTH,
      includeUppercase = true,
      includeLowercase = true,
      includeNumbers = true,
      includeSpecialChars = true,
      excludeSimilarChars = false,
      excludeAmbiguousChars = false,
    } = options

    // Validate length
    if (length < this.MIN_LENGTH || length > this.MAX_LENGTH) {
      throw new Error(`Password length must be between ${this.MIN_LENGTH} and ${this.MAX_LENGTH} characters`)
    }

    // Build character set
    let charset = ''
    const requiredChars: string[] = []

    if (includeUppercase) {
      let upperChars = this.UPPERCASE
      if (excludeSimilarChars) {
        upperChars = upperChars.replace(/[O]/g, '')
      }
      charset += upperChars
      requiredChars.push(this.getRandomChar(upperChars))
    }

    if (includeLowercase) {
      let lowerChars = this.LOWERCASE
      if (excludeSimilarChars) {
        lowerChars = lowerChars.replace(/[l]/g, '')
      }
      charset += lowerChars
      requiredChars.push(this.getRandomChar(lowerChars))
    }

    if (includeNumbers) {
      let numberChars = this.NUMBERS
      if (excludeSimilarChars) {
        numberChars = numberChars.replace(/[01]/g, '')
      }
      charset += numberChars
      requiredChars.push(this.getRandomChar(numberChars))
    }

    if (includeSpecialChars) {
      let specialChars = this.SPECIAL_CHARS
      if (excludeAmbiguousChars) {
        specialChars = specialChars.replace(/[{}[\]()/\\'"`,;.<>]/g, '')
      }
      charset += specialChars
      requiredChars.push(this.getRandomChar(specialChars))
    }

    if (charset.length === 0) {
      throw new Error('At least one character type must be included')
    }

    // Generate password ensuring at least one character from each required type
    const password: string[] = []
    
    // Add required characters first
    requiredChars.forEach(char => password.push(char))

    // Fill remaining length with random characters from charset
    for (let i = requiredChars.length; i < length; i++) {
      password.push(this.getRandomChar(charset))
    }

    // Shuffle the password array to randomize positions
    for (let i = password.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[password[i], password[j]] = [password[j], password[i]]
    }

    return password.join('')
  }

  /**
   * Get a cryptographically secure random character from a charset
   * 
   * @param charset - Character set to choose from
   * @returns Random character
   */
  private static getRandomChar(charset: string): string {
    const randomBytes = crypto.randomBytes(1)
    const randomIndex = randomBytes[0] % charset.length
    return charset[randomIndex]
  }

  /**
   * Validate password strength and compliance with rules
   * 
   * @param password - Password to validate
   * @param rules - Validation rules (optional, uses defaults)
   * @returns Password strength result
   */
  static validatePasswordStrength(
    password: string,
    rules: PasswordValidationRules = this.DEFAULT_VALIDATION_RULES
  ): PasswordStrengthResult {
    const feedback: string[] = []
    let score = 0
    let meetsMinimumRequirements = true

    // Check length
    if (password.length < rules.minLength) {
      feedback.push(`Password must be at least ${rules.minLength} characters long`)
      meetsMinimumRequirements = false
    } else if (password.length >= rules.minLength) {
      score += 1
    }

    if (rules.maxLength && password.length > rules.maxLength) {
      feedback.push(`Password must not exceed ${rules.maxLength} characters`)
      meetsMinimumRequirements = false
    }

    // Check character requirements
    if (rules.requireUppercase && !/[A-Z]/.test(password)) {
      feedback.push('Password must contain at least one uppercase letter')
      meetsMinimumRequirements = false
    } else if (/[A-Z]/.test(password)) {
      score += 1
    }

    if (rules.requireLowercase && !/[a-z]/.test(password)) {
      feedback.push('Password must contain at least one lowercase letter')
      meetsMinimumRequirements = false
    } else if (/[a-z]/.test(password)) {
      score += 1
    }

    if (rules.requireNumbers && !/[0-9]/.test(password)) {
      feedback.push('Password must contain at least one number')
      meetsMinimumRequirements = false
    } else if (/[0-9]/.test(password)) {
      score += 1
    }

    if (rules.requireSpecialChars && !/[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(password)) {
      feedback.push('Password must contain at least one special character')
      meetsMinimumRequirements = false
    } else if (/[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(password)) {
      score += 1
    }

    // Additional strength checks
    if (password.length >= 12) {
      score += 1
    }

    if (password.length >= 16) {
      score += 1
    }

    // Check for common patterns
    if (/(.)\1{2,}/.test(password)) {
      feedback.push('Avoid repeating characters')
      score = Math.max(0, score - 1)
    }

    if (/123|abc|qwe|password|admin/i.test(password)) {
      feedback.push('Avoid common patterns and words')
      score = Math.max(0, score - 2)
    }

    // Normalize score to 0-4 range
    score = Math.min(4, Math.max(0, score))

    // Determine if password is valid
    const isValid = meetsMinimumRequirements && score >= 2

    // Add positive feedback for strong passwords
    if (meetsMinimumRequirements && feedback.length === 0) {
      if (score >= 4) {
        feedback.push('Very strong password')
      } else if (score >= 3) {
        feedback.push('Strong password')
      } else if (score >= 2) {
        feedback.push('Good password')
      }
    }

    return {
      score,
      feedback,
      isValid,
      meetsMinimumRequirements,
    }
  }

  /**
   * Hash a password using bcrypt
   * 
   * @param password - Plain text password
   * @returns Hashed password
   */
  static async hashPassword(password: string): Promise<string> {
    if (!password) {
      throw new Error('Password cannot be empty')
    }

    if (password.length > this.MAX_LENGTH) {
      throw new Error(`Password cannot exceed ${this.MAX_LENGTH} characters`)
    }

    try {
      return await bcrypt.hash(password, this.SALT_ROUNDS)
    } catch (error) {
      throw new Error(`Failed to hash password: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Verify a password against its hash
   * 
   * @param password - Plain text password
   * @param hash - Hashed password
   * @returns True if password matches hash
   */
  static async verifyPassword(password: string, hash: string): Promise<boolean> {
    if (!password || !hash) {
      return false
    }

    try {
      return await bcrypt.compare(password, hash)
    } catch (error) {
      // Log error but don't expose details
      console.error('Password verification error:', error)
      return false
    }
  }

  /**
   * Generate a secure password with default settings for super admins
   * 
   * @returns Generated password
   */
  static generateSuperAdminPassword(): string {
    return this.generateSecurePassword({
      length: 16,
      includeUppercase: true,
      includeLowercase: true,
      includeNumbers: true,
      includeSpecialChars: true,
      excludeSimilarChars: true,
      excludeAmbiguousChars: true,
    })
  }

  /**
   * Generate a secure password with default settings for tenant admins
   * 
   * @returns Generated password
   */
  static generateTenantAdminPassword(): string {
    return this.generateSecurePassword({
      length: 14,
      includeUppercase: true,
      includeLowercase: true,
      includeNumbers: true,
      includeSpecialChars: true,
      excludeSimilarChars: true,
      excludeAmbiguousChars: true,
    })
  }

  /**
   * Validate if a password meets super admin requirements
   * 
   * @param password - Password to validate
   * @returns Validation result
   */
  static validateSuperAdminPassword(password: string): PasswordStrengthResult {
    return this.validatePasswordStrength(password, this.DEFAULT_VALIDATION_RULES)
  }

  /**
   * Validate if a password meets tenant admin requirements
   * 
   * @param password - Password to validate
   * @returns Validation result
   */
  static validateTenantAdminPassword(password: string): PasswordStrengthResult {
    return this.validatePasswordStrength(password, {
      minLength: 8,
      requireUppercase: true,
      requireLowercase: true,
      requireNumbers: true,
      requireSpecialChars: false, // More lenient for tenant admins
      maxLength: 128,
    })
  }

  /**
   * Generate multiple password options for user selection
   * 
   * @param count - Number of passwords to generate
   * @param options - Generation options
   * @returns Array of generated passwords
   */
  static generatePasswordOptions(
    count: number = 3,
    options: PasswordGenerationOptions = {}
  ): string[] {
    if (count < 1 || count > 10) {
      throw new Error('Password count must be between 1 and 10')
    }

    const passwords: string[] = []
    for (let i = 0; i < count; i++) {
      passwords.push(this.generateSecurePassword(options))
    }

    return passwords
  }
}