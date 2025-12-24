import { db } from "@/lib/db";
import { unstable_cache } from "next/cache";
import { ManagementClient } from "@healthai/database";

const managementDb = new ManagementClient({
    datasources: {
        db: {
            url: process.env.MANAGEMENT_DATABASE_URL || process.env.DATABASE_URL
        }
    }
});

export type HydratedConfig = {
    localization: {
        currency: string;
        dateFormat: string;
        systemOfMeasurement: string;
        timezone: string;
    };
    modules: string[];
    flags: Record<string, boolean>;
    orgType: string;
    planName: string;
};

export type TenantLocalization = {
    currency: string;
    dateFormat: string;
    systemOfMeasurement: string;
    timezone: string;
};

export class TenantConfigurationService {
    /**
     * Retrieves the localization configuration for a specific tenant.
     * Caches the result to minimize database queries.
     */
    static async getLocalizationConfig(tenantId: string): Promise<TenantLocalization> {
        const config = await this.getHydratedConfig(tenantId);
        return config.localization;
    }

    /**
     * Retrieves the fully hydrated configuration (OrgType + Plan + TenantConfig).
     */
    static async getHydratedConfig(tenantId: string): Promise<HydratedConfig> {
        const getCachedConfig = unstable_cache(
            async (id: string) => {
                // 1. Fetch Tenant with Relations from Management DB
                const tenant = await managementDb.tenant.findUnique({
                    where: { id: id },
                    include: {
                        config: true,
                        subscriptions: {
                            where: { status: 'active' },
                            include: {
                                plan: {
                                    include: { organizationType: true }
                                }
                            }
                        }
                    }
                });

                if (!tenant) throw new Error("Tenant not found");

                // 2. Resolve Active Plan & OrgType
                // If no active subscription, we might fall back to a "Free/Default" state or error
                const activeSub = tenant.subscriptions[0];
                const plan = activeSub?.plan;
                const orgType = plan?.organizationType;

                // 3. Merge Logic
                const defaultModules = (orgType?.defaultModules as string[]) || [];
                const planModules = (plan?.includedModules as string[]) || [];
                // Union of modules (OrgType defaults + Plan extras)
                const mergedModules = Array.from(new Set([...defaultModules, ...planModules]));

                const defaultSettings = (orgType?.defaultSettings as Record<string, boolean>) || {};
                const planFlags = (plan?.featureFlags as Record<string, boolean>) || {};
                // Merge flags (Plan overrides OrgType)
                const mergedFlags = { ...defaultSettings, ...planFlags };

                return {
                    localization: {
                        currency: tenant.config?.currency || "USD",
                        dateFormat: tenant.config?.dateFormat || "MM/DD/YYYY",
                        systemOfMeasurement: tenant.config?.systemOfMeasurement || "metric",
                        timezone: tenant.config?.timezone || "UTC",
                    },
                    modules: mergedModules,
                    flags: mergedFlags,
                    orgType: orgType?.code || "unknown",
                    planName: plan?.name || "No Active Plan"
                };
            },
            [`tenant-hydrated-config-${tenantId}`],
            { tags: [`tenant-config-${tenantId}`], revalidate: 60 } // Cache for 1 minute
        );

        return getCachedConfig(tenantId);
    }

    /**
     * Formats a currency amount based on the tenant's configuration.
     * Helper utility to be used server-side.
     */
    static formatCurrency(amount: number, currency: string, locale: string = 'en-US'): string {
        return new Intl.NumberFormat(locale, {
            style: "currency",
            currency: currency,
        }).format(amount);
    }
}
