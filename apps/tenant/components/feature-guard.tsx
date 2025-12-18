"use client";

import { useAuth } from "@/lib/auth-context";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Lock } from "lucide-react";

interface FeatureGuardProps {
    license: string;
    children: React.ReactNode;
    fallback?: React.ReactNode;
    showLock?: boolean;
}

export function FeatureGuard({ license, children, fallback, showLock = false }: FeatureGuardProps) {
    const { hasLicense } = useAuth();
    const hasAccess = hasLicense(license);

    if (hasAccess) {
        return <>{children}</>;
    }

    if (showLock) {
        return (
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <div className="relative inline-flex opacity-50 cursor-not-allowed">
                            {children}
                            <div className="absolute inset-0 flex items-center justify-center bg-background/50">
                                <Lock className="w-4 h-4 text-muted-foreground" />
                            </div>
                        </div>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>Upgrade to unlock this feature</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
        );
    }

    return <>{fallback || null}</>;
}
