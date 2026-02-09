/**
 * User Resolver Service
 * Resolves user context from email/password for unified login
 */

import {
  managementDb,
  getTenantContext,
  getDiagnosticTenantContext,
  getDentalTenantContext,
  getHospitalTenantContext,
  ManagementTypes,
} from "@healthai/database";
import { AuthIdentityService } from "./auth-identity-service";
import { ServiceURLs } from "@healthai/config";

export interface UserResolution {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  tenantId: string | null;
  tenantName: string | null;
  tenantType: string | null;
  deploymentModel: string | null;
  databaseUrl: string | null;
  targetPortal: string; // 'super_admin' | 'tenant' | 'hospital' | 'patient' | 'diagnostic'
  redirectUrl: string;
  identityId: string;
  // Security fields
  mfaEnabled: boolean;
  mfaMethod: string | null;
  phone: string | null;
}

export class UserResolverService {
  /**
   * Resolve user by email and verify password
   * "Zero Legacy" Implementation: Helper fallback logic REMOVED.
   */
  static async resolveUser(
    email: string,
    password?: string,
  ): Promise<UserResolution | null> {
    console.log(`[UserResolverService] Starting resolveUser for email: ${email}`);
    
    // 1. Find Identity
    const identity = await AuthIdentityService.findIdentity(email);

    if (!identity) {
      console.warn(`[AUTH] Login failed: Identity not found for ${email}`);
      return null;
    }

    console.log(`[UserResolverService] Found identity: portal=${identity.portal}, tenantId=${identity.tenantId}, userId=${identity.userId}`);

    if (!identity.isActive) {
      console.warn(`[AUTH] Login failed: Account disabled for ${email}`);
      throw new Error("Account is disabled");
    }

    // 2. Verify Password (if provided)
    if (password) {
      console.log(`[UserResolverService] Verifying password...`);
      const isValid = await AuthIdentityService.verifyPassword(
        identity,
        password,
      );
      if (!isValid) {
        console.warn(`[AUTH] Login failed: Invalid password for ${email}`);
        return null;
      }
      console.log(`[UserResolverService] Password verified successfully`);
    }

    // 3. Resolve Tenant Context (if applicable)
    let tenantName = null;
    let tenantType = null;
    let deploymentModel = null;
    let databaseUrl = null;

    if (identity.tenantId) {
      const tenant = await managementDb.tenant.findUnique({
        where: { id: identity.tenantId },
      });
      if (tenant) {
        tenantName = tenant.name;
        tenantType = tenant.type;
        deploymentModel = tenant.deploymentModel;
        databaseUrl = tenant.dedicatedDatabaseUrl; // Decrypt if necessary via service
      }
    } else if (identity.portal === "super_admin") {
      tenantName = "Platform Admin";
    }

    // 4. Resolve Profile Data (firstName/lastName) - "Context Aware"
    // We still fetch profile for UI usage, but AUTH is already done.
    const profile = await UserResolverService.getUserDetails(
      identity.userId,
      identity.portal,
      identity.tenantId,
    );

    // 5. Construct Resolution
    const redirectUrl = UserResolverService.buildRedirectUrl(identity.portal);

    return {
      userId: identity.userId,
      email: identity.email,
      firstName: profile.firstName,
      lastName: profile.lastName,
      role: identity.role,
      tenantId: identity.tenantId,
      tenantName,
      tenantType,
      deploymentModel,
      databaseUrl,
      targetPortal: identity.portal,
      redirectUrl,
      identityId: identity.id,
      mfaEnabled: identity.mfaEnabled,
      mfaMethod: identity.mfaMethod,
      phone: identity.phone,
    };
  }

  /**
   * Resolve user context from an existing Identity object (e.g. after MFA)
   */
  static async resolveByIdentity(
    identity: ManagementTypes.AuthIdentity,
  ): Promise<UserResolution | null> {
    // 1. Resolve Tenant Context (if applicable)
    let tenantName = null;
    let tenantType = null;
    let deploymentModel = null;
    let databaseUrl = null;

    if (identity.tenantId) {
      const tenant = await managementDb.tenant.findUnique({
        where: { id: identity.tenantId },
      });
      if (tenant) {
        tenantName = tenant.name;
        tenantType = tenant.type;
        deploymentModel = tenant.deploymentModel;
        databaseUrl = tenant.dedicatedDatabaseUrl;
      }
    } else if (identity.portal === "super_admin") {
      tenantName = "Platform Admin";
    }

    // 2. Resolve Profile Data
    const profile = await UserResolverService.getUserDetails(
      identity.userId,
      identity.portal,
      identity.tenantId,
    );

    // 3. Construct Resolution
    const redirectUrl = UserResolverService.buildRedirectUrl(identity.portal);

    return {
      userId: identity.userId,
      email: identity.email,
      firstName: profile.firstName,
      lastName: profile.lastName,
      role: identity.role,
      tenantId: identity.tenantId,
      tenantName,
      tenantType,
      deploymentModel,
      databaseUrl,
      targetPortal: identity.portal,
      redirectUrl,
      identityId: identity.id,
      mfaEnabled: identity.mfaEnabled,
      mfaMethod: identity.mfaMethod,
      phone: identity.phone,
    };
  }

  /**
   * Check if a tenant is a hospital
   */
  private static async isHospital(tenantId: string): Promise<boolean> {
    const tenant = await managementDb.tenant.findUnique({
      where: { id: tenantId },
      select: { type: true },
    });
    return tenant?.type === "hospital";
  }

  /**
   * Check if a tenant is a dental clinic
   */
  private static async isDentalClinic(tenantId: string): Promise<boolean> {
    const tenant = await managementDb.tenant.findUnique({
      where: { id: tenantId },
      include: {
        specialties: {
          include: {
            specialty: true,
          },
        },
      },
    });

    if (!tenant || tenant.type !== "clinic") {
      return false;
    }

    return tenant.specialties.some((ts) => ts.specialty.name === "Dental");
  }

  /**
   * Get user details by ID for session enrichment
   */
  static async getUserDetails(
    userId: string,
    portal: string,
    tenantId: string | null,
  ): Promise<{
    firstName: string;
    lastName: string;
    tenantName: string | null;
  }> {
    // Default result
    const result = {
      firstName: "",
      lastName: "",
      tenantName: null as string | null,
    };

    try {
      // 1. Super Admin
      if (portal === "super_admin") {
        const superAdmin = await managementDb.superAdmin.findUnique({
          where: { id: userId },
          select: { firstName: true, lastName: true },
        });
        if (superAdmin) {
          result.firstName = superAdmin.firstName;
          result.lastName = superAdmin.lastName;
        }
        return result;
      }

      // 2. Tenant Context (if applicable)
      if (tenantId) {
        const tenant = await managementDb.tenant.findUnique({
          where: { id: tenantId },
          select: { name: true },
        });
        if (tenant) {
          result.tenantName = tenant.name;
        }
      }

      // 3. Application/Diagnostic/Dental/Hospital User - ✅ OPTIMIZED: Use connection pooling
      if (tenantId) {
        // ✅ Use existing pooled connection instead of creating new client
        let context: any;

        if (portal === "diagnostic" || portal === "diagnostic_center") {
          context = await getDiagnosticTenantContext(tenantId);
        } else if (portal === "hospital" || await this.isHospital(tenantId)) {
          console.log(
            `[UserResolverService] Fetching user details from HOSPITAL database for tenant: ${tenantId}`,
          );
          context = await getHospitalTenantContext(tenantId);
        } else if (await this.isDentalClinic(tenantId)) {
          console.log(
            `[UserResolverService] Fetching user details from DENTAL database for tenant: ${tenantId}`,
          );
          context = await getDentalTenantContext(tenantId);
        } else {
          context = await getTenantContext(tenantId);
        }

        console.log(`[UserResolverService] Got database context, querying user with id: ${userId}`);
        
        const user = await context.db.user.findUnique({
          where: { id: userId },
          select: { firstName: true, lastName: true },
        });

        console.log(`[UserResolverService] User query result:`, user);

        if (user) {
          result.firstName = user.firstName;
          result.lastName = user.lastName;
        } else {
          console.warn(`[UserResolverService] User not found in database for userId: ${userId}`);
        }

        // ✅ No disconnect needed - connection pool handles it
      }

      return result;
    } catch (error) {
      console.error(
        "[UserResolverService] Error fetching user details:",
        error,
      );
      console.error("[UserResolverService] Error stack:", (error as Error).stack);
      return result;
    }
  }

  /**
   * Build redirect URL based on target portal
   */
  private static buildRedirectUrl(portal: string): string {
    // ✅ Use ServiceURLs from config - access lazily to avoid missing env var errors
    let baseUrl: string;
    
    switch (portal) {
      case 'super_admin':
        baseUrl = ServiceURLs.superAdmin.public;
        break;
      case 'tenant':
        baseUrl = ServiceURLs.tenant.public;
        break;
      case 'hospital':
        // Hospital portal URL - fallback to tenant if not configured
        try {
          baseUrl = ServiceURLs.hospital.public;
        } catch {
          console.warn('[UserResolverService] NEXT_PUBLIC_HOSPITAL_URL not configured, falling back to tenant URL');
          baseUrl = ServiceURLs.tenant.public;
        }
        break;
      case 'patient':
        baseUrl = ServiceURLs.patient.public;
        break;
      case 'diagnostic':
      case 'diagnostic_center':
        baseUrl = ServiceURLs.diagnostic.public;
        break;
      default:
        baseUrl = ServiceURLs.tenant.public;
    }

    return `${baseUrl}/api/auth/callback`;
  }
}
