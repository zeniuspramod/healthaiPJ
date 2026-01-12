import { cn } from "@healthai/ui/lib/utils" // Assuming standard util, or I can use clsx or simple string concatenation

// Since I don't know if 'cn' exists in this monorepo structure for 'auth-gateway',
// I will just use standard className prop joining for safety.

export function AuthCard({ children, className }: { children: React.ReactNode, className?: string }) {
    return (
        <div className={`w-full max-w-md bg-white/10 backdrop-blur-md border border-white/20 p-8 rounded-2xl shadow-2xl ${className || ''}`}>
            {children}
        </div>
    )
}
