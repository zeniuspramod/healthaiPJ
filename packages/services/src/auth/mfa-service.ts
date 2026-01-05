import { authenticator } from 'otplib'
import QRCode from 'qrcode'

export class MfaService {
    /**
     * Generate a new TOTP secret for a user
     */
    static generateSecret(email: string): string {
        return authenticator.generateSecret()
    }

    /**
     * Generate a QR Code Data URL for the user to scan
     * @param email User's email (serves as account name)
     * @param secret The Generated Secret
     * @param issuer The App Name (e.g. "HealthAI Platform")
     */
    static async generateQrCode(email: string, secret: string, issuer: string = 'HealthAI Platform'): Promise<string> {
        const otpauth = authenticator.keyuri(email, issuer, secret)
        return QRCode.toDataURL(otpauth)
    }

    /**
     * Verify a time-based token against the secret
     */
    static verifyToken(token: string, secret: string): boolean {
        try {
            return authenticator.check(token, secret)
        } catch (err) {
            return false
        }
    }

    /**
     * Generate a set of backup codes
     * In a real implementation, these should be hashed before storage.
     */
    static generateBackupCodes(count: number = 10): string[] {
        const codes: string[] = []
        for (let i = 0; i < count; i++) {
            // Generate random 10-char hex string
            const code = Math.random().toString(36).substring(2, 12).toUpperCase()
            codes.push(code)
        }
        return codes
    }
}
