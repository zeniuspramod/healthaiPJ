/**
 * Tests for Offline Banner Component
 * 
 * Verifies offline indicator UI behavior.
 * 
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { OfflineBanner } from '@/components/offline-banner'

// Mock the useOnline hook
vi.mock('@/lib/hooks/use-online', () => ({
    useOnline: vi.fn()
}))

import { useOnline } from '@/lib/hooks/use-online'

describe('OfflineBanner Component', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('should not render when online', () => {
        vi.mocked(useOnline).mockReturnValue({
            isOnline: true,
            isOffline: false
        })

        const { container } = render(<OfflineBanner />)

        expect(container.firstChild).toBeNull()
    })

    it('should render banner when offline', () => {
        vi.mocked(useOnline).mockReturnValue({
            isOnline: false,
            isOffline: true
        })

        render(<OfflineBanner />)

        expect(screen.getByText(/offline/i)).toBeInTheDocument()
    })

    it('should display appropriate offline message', () => {
        vi.mocked(useOnline).mockReturnValue({
            isOnline: false,
            isOffline: true
        })

        render(<OfflineBanner />)

        // Should inform user they're offline
        expect(screen.getByText(/no internet connection/i)).toBeInTheDocument()
    })

    it('should have appropriate styling for visibility', () => {
        vi.mocked(useOnline).mockReturnValue({
            isOnline: false,
            isOffline: true
        })

        const { container } = render(<OfflineBanner />)
        const banner = container.firstChild as HTMLElement

        // Should be visible and prominent
        expect(banner).toHaveClass('fixed')
        expect(banner).toHaveClass('top-0')
    })
})
