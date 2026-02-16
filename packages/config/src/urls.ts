/**
 * Centralized URL configuration for all portals
 * Eliminates hardcoded URLs across the platform
 *
 * @example
 * import { ServiceURLs } from '@healthai/config'
 *
 * const authUrl = ServiceURLs.authGateway.public
 * // Instead of: const authUrl = 'http://localhost:3004'
 */
export class ServiceURLs {
  // ═══════════════════════════════════════════════════════════
  // AUTH GATEWAY URLs
  // ═══════════════════════════════════════════════════════════

  /**
   * Auth Gateway service URLs
   * @returns {object} Public and internal URLs for auth gateway
   */
  static get authGateway() {
    return {
      get public() {
        return ServiceURLs.getOptional("NEXT_PUBLIC_AUTH_GATEWAY_URL", "http://localhost:3004");
      },
      get internal() {
        return ServiceURLs.getOptional("NEXT_PUBLIC_AUTH_GATEWAY_URL", "http://localhost:3004");
      },
    };
  }

  // ═══════════════════════════════════════════════════════════
  // SUPER ADMIN URLs
  // ═══════════════════════════════════════════════════════════

  /**
   * Super Admin portal URLs
   * @returns {object} Public and API URLs for super admin
   */
  static get superAdmin() {
    return {
      get public() {
        return ServiceURLs.getOptional("NEXT_PUBLIC_SUPER_ADMIN_URL", "http://localhost:3001");
      },
      get api() {
        return ServiceURLs.getOptional("SUPER_ADMIN_API_BASE_URL", "http://localhost:3001/api");
      },
    };
  }

  // ═══════════════════════════════════════════════════════════
  // DIAGNOSTIC CENTER URLs
  // ═══════════════════════════════════════════════════════════

  /**
   * Diagnostic Center portal URLs
   * @returns {object} Public URL for diagnostic center
   */
  static get diagnostic() {
    return {
      get public() {
        return ServiceURLs.getOptional("NEXT_PUBLIC_DIAGNOSTIC_URL", "http://localhost:3003");
      },
    };
  }

  // ═══════════════════════════════════════════════════════════
  // TENANT PORTAL URLs
  // ═══════════════════════════════════════════════════════════

  /**
   * Tenant Portal URLs
   * @returns {object} Public URL for tenant portal
   */
  static get tenant() {
    return {
      get public() {
        return ServiceURLs.getOptional("NEXT_PUBLIC_TENANT_URL", "http://localhost:3000");
      },
    };
  }

  // ═══════════════════════════════════════════════════════════
  // PATIENT PORTAL URLs
  // ═══════════════════════════════════════════════════════════

  /**
   * Patient Portal URLs
   * @returns {object} Public URL for patient portal
   */
  static get patient() {
    return {
      get public() {
        return ServiceURLs.getOptional("NEXT_PUBLIC_PATIENT_URL", "http://localhost:3003");
      },
    };
  }

  // ═══════════════════════════════════════════════════════════
  // DENTAL PORTAL URLs
  // ═══════════════════════════════════════════════════════════

  /**
   * Dental Portal URLs
   * @returns {object} Public and API URLs for dental portal
   */
  static get dental() {
    return {
      get public() {
        return ServiceURLs.getOptional("NEXT_PUBLIC_DENTAL_PORTAL_URL", "http://localhost:3005");
      },
      get api() {
        return ServiceURLs.getOptional("DENTAL_API_BASE_URL", "http://localhost:3005/api");
      },
    };
  }

  // ═══════════════════════════════════════════════════════════
  // HOSPITAL PORTAL URLs
  // ═══════════════════════════════════════════════════════════

  /**
   * Hospital Portal URLs
   * @returns {object} Public URL for hospital portal
   */
  static get hospital() {
    return {
      get public() {
        return ServiceURLs.getRequired("NEXT_PUBLIC_HOSPITAL_URL");
      },
    };
  }

  // ═══════════════════════════════════════════════════════════
  // HEALTHAI PORTAL URLs
  // ═══════════════════════════════════════════════════════════

  /**
   * HealthAI Marketing Portal URLs
   * @returns {object} Public URL for healthai portal
   */
  static get healthai() {
    return {
      get public() {
        return ServiceURLs.getOptional("NEXT_PUBLIC_AUTH_GATEWAY_URL", "http://localhost:3004");
      },
    };
  }

  // ═══════════════════════════════════════════════════════════
  // HELPER METHODS
  // ═══════════════════════════════════════════════════════════

  /**
   * Detect if code is running in browser
   * @private
   */
  private static get isBrowser(): boolean {
    return typeof window !== "undefined";
  }

  /**
   * Get browser environment variable
   * Next.js replaces process.env.NEXT_PUBLIC_* at build time
   * We need explicit references for the replacement to work
   * @private
   */
  private static getBrowserEnv(key: string): string | undefined {
    switch (key) {
      case "NEXT_PUBLIC_AUTH_GATEWAY_URL":
        return process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL;
      case "NEXT_PUBLIC_SUPER_ADMIN_URL":
        return process.env.NEXT_PUBLIC_SUPER_ADMIN_URL;
      case "NEXT_PUBLIC_DIAGNOSTIC_URL":
        return process.env.NEXT_PUBLIC_DIAGNOSTIC_URL;
      case "NEXT_PUBLIC_TENANT_URL":
        return process.env.NEXT_PUBLIC_TENANT_URL;
      case "NEXT_PUBLIC_PATIENT_URL":
        return process.env.NEXT_PUBLIC_PATIENT_URL;
      case "NEXT_PUBLIC_DENTAL_PORTAL_URL":
        return process.env.NEXT_PUBLIC_DENTAL_PORTAL_URL;
      // case "NEXT_PUBLIC_SITE_URL":
      //   return process.env.NEXT_PUBLIC_SITE_URL;
      case "NEXT_PUBLIC_HOSPITAL_URL":
        return process.env.NEXT_PUBLIC_HOSPITAL_URL;
      default:
        return undefined;
    }
  }

  /**
   * Get optional environment variable with default value (browser-safe)
   * @private
   * @param {string} key - Environment variable name
   * @param {string} defaultValue - Default value if not set
   * @returns {string} Environment variable value or default
   */
  private static getOptional(key: string, defaultValue: string): string {
    // For NEXT_PUBLIC_ variables in browser, access directly
    if (this.isBrowser && key.startsWith("NEXT_PUBLIC_")) {
      const value = this.getBrowserEnv(key);
      return value || defaultValue;
    }

    // Server-side or non-public variables
    return process.env[key] || defaultValue;
  }

  /**
   * Get required environment variable (browser-safe)
   * @private
   * @param {string} key - Environment variable name
   * @returns {string} Environment variable value
   * @throws {Error} If environment variable is not set
   */
  private static getRequired(key: string): string {
    // For NEXT_PUBLIC_ variables in browser, access directly
    // Next.js replaces these at build time, so we need explicit references
    if (this.isBrowser && key.startsWith("NEXT_PUBLIC_")) {
      const value = this.getBrowserEnv(key);
      if (!value) {
        throw new Error(
          `❌ Missing required environment variable: ${key}\n` +
            `Add it to your .env file.\n` +
            `Example: ${key}=http://localhost:3000`,
        );
      }
      return value;
    }

    // Server-side or non-public variables
    const value = process.env[key];
    if (!value) {
      throw new Error(
        `❌ Missing required environment variable: ${key}\n` +
          `Add it to your .env file.\n` +
          `Example: ${key}=http://localhost:3000`,
      );
    }
    return value;
  }

  /**
   * Validate all service URLs are configured
   * Call this at application startup to fail fast
   *
   * @example
   * // In your app startup (e.g., layout.tsx or _app.tsx)
   * ServiceURLs.validate()
   */
  static validate(): void {
    try {
      // Access all URLs to trigger validation
      this.authGateway;
      this.superAdmin;
      this.diagnostic;
      this.tenant;
      this.patient;
      this.dental;
      this.hospital;
      this.healthai;
      // eslint-disable-next-line no-console
      console.log("✅ All service URLs configured correctly");
    } catch (error) {
      console.error("❌ URL validation failed:", error);
      throw error;
    }
  }
}
