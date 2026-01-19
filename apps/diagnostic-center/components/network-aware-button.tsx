/**
 * Network-Aware Button Component
 * 
 * Button that automatically disables when offline to prevent failed mutations.
 * Shows tooltip explaining why it's disabled.
 * 
 * @example
 * ```tsx
 * <NetworkAwareButton onClick={handleSubmit}>
 *   Save Order
 * </NetworkAwareButton>
 * ```
 */

'use client'

import { Button, ButtonProps } from '@healthai/ui'
import { useOnline } from '@/lib/hooks/use-online'
import { WifiOff } from 'lucide-react'

interface NetworkAwareButtonProps extends ButtonProps {
    /**
     * Whether to show offline indicator icon
     * @default true
     */
    showOfflineIcon?: boolean

    /**
     * Custom offline message
     * @default "This action requires an internet connection"
     */
    offlineMessage?: string
}

export function NetworkAwareButton({
    children,
    disabled,
    showOfflineIcon = true,
    offlineMessage = 'This action requires an internet connection',
    ...props
}: NetworkAwareButtonProps) {
    const { isOffline } = useOnline()

    const isDisabled = disabled || isOffline

    return (
        <div className="relative inline-block">
            <Button
                {...props}
                disabled={isDisabled}
                title={isOffline ? offlineMessage : undefined}
            >
                {isOffline && showOfflineIcon && (
                    <WifiOff className="mr-2 h-4 w-4" />
                )}
                {children}
            </Button>

            {isOffline && (
                <span className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                    {offlineMessage}
                </span>
            )}
        </div>
    )
}
