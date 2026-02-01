import { managementDb, ManagementTypes } from "@healthai/database";
import bcrypt from "bcryptjs";
import crypto from "crypto";

export type AuthIdentity = ManagementTypes.AuthIdentity;

export class AuthIdentityService {
  /**
   * Find identity by email
   */
  static async findIdentity(email: string): Promise<AuthIdentity | null> {
    return managementDb.authIdentity.findUnique({
      where: { email },
    });
  }

  /**
   * Find identity by ID
   */
  static async findIdentityById(id: string): Promise<AuthIdentity | null> {
    return managementDb.authIdentity.findUnique({
      where: { id },
    });
  }

  /**
   * Verify password against stored hash
   */
  static async verifyPassword(
    identity: AuthIdentity,
    password: string,
  ): Promise<boolean> {
    if (!identity.passwordHash) {
      return false; // Identity exists but has no password (e.g. SSO only)
    }
    return bcrypt.compare(password, identity.passwordHash);
  }

  /**
   * Create a new Auth Identity (Strict Transaction Component)
   * Enforces platform-wide email uniqueness
   */
  static async createIdentity(data: {
    email: string;
    password?: string;
    userId: string;
    tenantId?: string | null;
    portal: string;
    role: string;
    firstName?: string; // Used for logging/context
    lastName?: string;
  }): Promise<AuthIdentity> {
    const { email, password, userId, tenantId, portal, role } = data;

    // Enforce platform-wide email uniqueness
    const existing = await this.findIdentity(email);
    if (existing) {
      throw new Error(`Email ${email} is already registered on the platform`);
    }

    // Hash password if provided
    let passwordHash = undefined;
    if (password) {
      passwordHash = await bcrypt.hash(password, 12);
    }

    return managementDb.authIdentity.create({
      data: {
        email,
        passwordHash,
        userId,
        tenantId,
        portal,
        role,
        isActive: true,
      },
    });
  }

  /**
   * Update identity fields (e.g. for MFA setup, password reset)
   */
  static async updateIdentity(
    email: string,
    data: Partial<AuthIdentity>,
  ): Promise<AuthIdentity> {
    return managementDb.authIdentity.update({
      where: { email },
      data,
    });
  }

  /**
   * Update password helper (Hashes and updates)
   */
  static async updatePassword(
    email: string,
    passwordPlain: string,
  ): Promise<void> {
    const passwordHash = await bcrypt.hash(passwordPlain, 12);
    await managementDb.authIdentity.update({
      where: { email },
      data: {
        passwordHash,
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Change password with current password verification
   *
   * @param email - User email
   * @param currentPassword - Current password for verification
   * @param newPassword - New password to set
   * @throws Error if identity not found or current password is incorrect
   *
   * Business Logic:
   * - Verifies current password before allowing change
   * - Hashes new password with bcrypt (12 rounds)
   * - Updates password in Management DB
   *
   * Use Case:
   * - User-initiated password change
   * - Requires authentication and current password
   */
  static async changePassword(
    email: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    // Find identity
    const identity = await this.findIdentity(email);
    if (!identity) {
      throw new Error("Identity not found");
    }

    // Verify current password
    const isValid = await this.verifyPassword(identity, currentPassword);
    if (!isValid) {
      throw new Error("Current password is incorrect");
    }

    // Update to new password (uses existing updatePassword method)
    await this.updatePassword(email, newPassword);
  }

  /**
   * Generate a secure random activation token
   */
  static generateActivationToken(): string {
    return crypto.randomBytes(32).toString("hex");
  }

  /**
   * Store a verification token for activation or password reset
   */
  static async storeVerificationToken(
    email: string,
    token: string,
    expiresAt: Date,
    type: "ACTIVATION" | "RESET_PASSWORD" = "ACTIVATION",
    tenantId?: string,
    createdBy?: string,
  ): Promise<void> {
    // Hash the token
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    await managementDb.verificationToken.create({
      data: {
        identifier: email,
        token: tokenHash,
        expires: expiresAt,
        type,
        tenantId,
        createdBy, // Optional
      },
    });
  }

  /**
   * Store MFA secret for a user (temporarily during setup)
   */
  static async storeMfaSecret(
    email: string,
    secret: string,
    enabled: boolean = false,
  ): Promise<void> {
    await managementDb.authIdentity.update({
      where: { email },
      data: {
        mfaSecret: secret,
        mfaEnabled: enabled,
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Get MFA secret for a user
   */
  static async getMfaSecret(email: string): Promise<string | null> {
    const identity = await managementDb.authIdentity.findUnique({
      where: { email },
      select: { mfaSecret: true },
    });
    return identity?.mfaSecret || null;
  }

  /**
   * Enable MFA for a user
   */
  static async enableMfa(email: string): Promise<void> {
    await managementDb.authIdentity.update({
      where: { email },
      data: {
        mfaEnabled: true,
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Disable MFA for a user
   */
  static async disableMfa(email: string): Promise<void> {
    await managementDb.authIdentity.update({
      where: { email },
      data: {
        mfaEnabled: false,
        mfaSecret: null,
        backupCodes: [],
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Store backup codes for a user
   */
  static async storeBackupCodes(email: string, codes: string[]): Promise<void> {
    const hashedCodes = await Promise.all(
      codes.map((code) => bcrypt.hash(code, 12)),
    );

    await managementDb.authIdentity.update({
      where: { email },
      data: {
        backupCodes: hashedCodes,
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Verify and consume a backup code
   */
  static async verifyBackupCode(email: string, code: string): Promise<boolean> {
    const identity = await this.findIdentity(email);
    if (
      !identity ||
      !identity.backupCodes ||
      identity.backupCodes.length === 0
    ) {
      return false;
    }

    for (const hashedCode of identity.backupCodes) {
      if (await bcrypt.compare(code, hashedCode)) {
        // Remove used code
        const newCodes = identity.backupCodes.filter((c) => c !== hashedCode);
        await managementDb.authIdentity.update({
          where: { id: identity.id },
          data: { backupCodes: newCodes },
        });
        return true;
      }
    }

    return false;
  }
}
