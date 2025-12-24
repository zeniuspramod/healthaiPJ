import { db } from "@/lib/db";
import { unstable_cache } from "next/cache";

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
        const getCachedConfig = unstable_cache(
            async (id: string) => {
                const config = await db.tenantConfig.findUnique({
                    where: { tenantId: id },
                    select: {
                        currency: true,
                        dateFormat: true,
                        systemOfMeasurement: true,
                        timezone: true,
                    },
                });

                if (!config) {
                    // Default fallback if config doesn't exist
                    return {
                        currency: "USD",
                        dateFormat: "MM/DD/YYYY",
                        systemOfMeasurement: "metric",
                        timezone: "UTC",
                    };
                }

                return config;
            },
            [`tenant-localization-${tenantId}`],
            { tags: [`tenant-config-${tenantId}`], revalidate: 3600 } // Cache for 1 hour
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
