"use client";

import useSWR from "swr";
import { fetcher } from "@/lib/utils";

export interface TenantConfig {
    currency: string;
    dateFormat: string;
    systemOfMeasurement: string;
    timezone: string;
}

export function useTenantConfig() {
    const { data, error, isLoading } = useSWR<TenantConfig>(
        "/api/tenant/config",
        fetcher,
        {
            revalidateOnFocus: false,
            dedupingInterval: 60000, // 1 minute
        }
    );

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
