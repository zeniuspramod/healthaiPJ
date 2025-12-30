"use client";

import useSWR from "swr";
import { fetcher } from "@/lib/utils";

export interface TenantConfig {
    // Tenant Info
    tenantName: string;
    // Localization (Flattened)
    currency: string;
    dateFormat: string;
    systemOfMeasurement: string;
    timezone: string;
    // New Fields
    modules: string[];
    flags: Record<string, boolean>;
    orgType: string;
    planName: string;
}

// Raw response from API
interface HydratedApiResponse {
    tenantName: string;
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
}

export function useTenantConfig() {
    const { data: rawData, error, isLoading } = useSWR<HydratedApiResponse>(
        "/api/tenant/config",
        fetcher,
        {
            revalidateOnFocus: false,
            dedupingInterval: 60000,
        }
    );

    // Flatten the response for backward compatibility
    const data: TenantConfig | undefined = rawData ? {
        tenantName: rawData.tenantName,
        ...rawData.localization,
        modules: rawData.modules,
        flags: rawData.flags,
        orgType: rawData.orgType,
        planName: rawData.planName
    } : undefined;

    const formatCurrency = (amount: number) => {
        if (!data) return `${amount}`; // Fallback while loading

        // Simple locale mapping, could be enhanced
        const locale = data.currency === 'USD' ? 'en-US' :
            data.currency === 'GBP' ? 'en-GB' :
                data.currency === 'EUR' ? 'de-DE' :
                    data.currency === 'INR' ? 'en-IN' : 'en-US';

        return new Intl.NumberFormat(locale, {
            style: "currency",
            currency: data.currency,
        }).format(amount);
    };

    const formatDate = (date: Date | string) => {
        if (!date) return "";
        const d = new Date(date);
        // Use Intl.DateTimeFormat based on config preference if possible, 
        // or just standard toLocaleDateString with timezone
        return d.toLocaleDateString(undefined, {
            timeZone: data?.timezone || 'UTC',
        });
    };

    return {
        config: data,
        isLoading,
        isError: error,
        formatCurrency,
        formatDate,
    };
}
