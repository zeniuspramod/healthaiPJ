import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/auth-context'
import { LicenseType } from '@healthai/services'
import {
  getActiveLicensesWithMetadataAction,
  forceRefreshLicensesAction,
  getStaleWarningMessageAction,
  LicenseValidationResult
} from '@/app/actions/license-actions'

interface UseLicenseValidationResult {
  hasFeature: boolean
  isLoading: boolean
  error: string | null
  isStale: boolean
  cacheAge?: number
  lastSync?: Date
  warningMessage?: string | null
  refresh: () => Promise<void>
}

/**
 * Hook to validate if the current tenant has access to a specific feature
 */
export function useLicenseValidation(featureKey: string): UseLicenseValidationResult {
  const { user } = useAuth()
  const [hasFeature, setHasFeature] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [validationResult, setValidationResult] = useState<LicenseValidationResult | null>(null)
  const [warningMessage, setWarningMessage] = useState<string | null>(null)

  const checkLicense = async () => {
    if (!user?.tenantId) {
      setError('No tenant ID found in session')
      setIsLoading(false)
      return
    }

    try {
      setIsLoading(true)
      setError(null)

      const result = await getActiveLicensesWithMetadataAction(user.tenantId)
      setValidationResult(result)

      // Also fetch warning message
      const warning = await getStaleWarningMessageAction(user.tenantId)
      setWarningMessage(warning)

      const hasAccess = result.licenses.some(license =>
        license.isActive && (
          license.key === featureKey ||
          license.key.includes(featureKey) ||
          featureKey.includes(license.key) ||
          license.key.toLowerCase().includes(featureKey.toLowerCase()) ||
          featureKey.toLowerCase().includes(license.key.toLowerCase())
        )
      )

      setHasFeature(hasAccess)
    } catch (err) {
      console.error(`License validation failed for feature ${featureKey}:`, err)
      setError(err instanceof Error ? err.message : 'License validation failed')
      setHasFeature(false)
    } finally {
      setIsLoading(false)
    }
  }

  const refresh = async () => {
    if (!user?.tenantId) return

    try {
      await forceRefreshLicensesAction(user.tenantId)
      await checkLicense()
    } catch (err) {
      console.error('Failed to refresh licenses:', err)
    }
  }

  useEffect(() => {
    if (user?.tenantId) {
      checkLicense()
    }
  }, [user?.tenantId, featureKey])

  return {
    hasFeature,
    isLoading,
    error,
    isStale: validationResult?.isStale || false,
    cacheAge: validationResult?.cacheAge,
    lastSync: validationResult?.lastSync,
    warningMessage,
    refresh,
  }
}

/**
 * Hook to get all active licenses for the current tenant
 */
export function useActiveLicenses() {
  const { user } = useAuth()
  const [licenses, setLicenses] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [validationResult, setValidationResult] = useState<LicenseValidationResult | null>(null)
  const [warningMessage, setWarningMessage] = useState<string | null>(null)

  const fetchLicenses = async () => {
    if (!user?.tenantId) {
      setError('No tenant ID found in session')
      setIsLoading(false)
      return
    }

    try {
      setIsLoading(true)
      setError(null)

      const result = await getActiveLicensesWithMetadataAction(user.tenantId)
      setValidationResult(result)
      setLicenses(result.licenses)

      const warning = await getStaleWarningMessageAction(user.tenantId)
      setWarningMessage(warning)
    } catch (err) {
      console.error('Failed to fetch licenses:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch licenses')
      setLicenses([])
    } finally {
      setIsLoading(false)
    }
  }

  const refresh = async () => {
    if (!user?.tenantId) return

    try {
      await forceRefreshLicensesAction(user.tenantId)
      await fetchLicenses()
    } catch (err) {
      console.error('Failed to refresh licenses:', err)
    }
  }

  useEffect(() => {
    if (user?.tenantId) {
      fetchLicenses()
    }
  }, [user?.tenantId])

  return {
    licenses,
    isLoading,
    error,
    isStale: validationResult?.isStale || false,
    cacheAge: validationResult?.cacheAge,
    lastSync: validationResult?.lastSync,
    warningMessage,
    refresh,
  }
}
