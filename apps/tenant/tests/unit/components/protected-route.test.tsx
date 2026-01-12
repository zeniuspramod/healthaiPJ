/**
 * Unit tests for Protected Route Component
 * 
 * Tests authentication and authorization functionality
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { ProtectedRoute } from '../../../components/protected-route'
import { validateSession } from '@healthai/services'

// Mock the platform services
vi.mock('@healthai/services', () => ({
  validateSession: vi.fn(),
}))

// Mock Next.js router
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
  redirect: vi.fn(),
}))

// Mock the auth context
vi.mock('../../../lib/auth-context', () => ({
  useAuth: vi.fn(),
}))

describe('ProtectedRoute', () => {
  const mockValidateSession = vi.mocked(validateSession)
  const mockUseAuth = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    
    // Setup default auth context mock
    const authContext = require('../../../lib/auth-context')
    authContext.useAuth = mockUseAuth
  })

  it('should render children when user is authenticated', async () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 'user-1',
        email: 'user@example.com',
        role: 'doctor',
        tenantId: 'tenant-1',
      },
      isLoading: false,
    })

    render(
      <ProtectedRoute>
        <div>Protected Content</div>
      </ProtectedRoute>
    )

    await waitFor(() => {
      expect(screen.getByText('Protected Content')).toBeInTheDocument()
    })
  })

  it('should show loading state while authentication is being checked', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      isLoading: true,
    })

    render(
      <ProtectedRoute>
        <div>Protected Content</div>
      </ProtectedRoute>
    )

    expect(screen.getByText('Loading...')).toBeInTheDocument()
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument()
  })

  it('should redirect to login when user is not authenticated', async () => {
    mockUseAuth.mockReturnValue({
      user: null,
      isLoading: false,
    })

    const { redirect } = require('next/navigation')

    render(
      <ProtectedRoute>
        <div>Protected Content</div>
      </ProtectedRoute>
    )

    await waitFor(() => {
      expect(redirect).toHaveBeenCalledWith('/login')
    })
  })

  it('should check required role when specified', async () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 'user-1',
        email: 'user@example.com',
        role: 'nurse',
        tenantId: 'tenant-1',
      },
      isLoading: false,
    })

    render(
      <ProtectedRoute requiredRole="doctor">
        <div>Doctor Only Content</div>
      </ProtectedRoute>
    )

    await waitFor(() => {
      expect(screen.getByText('Access Denied')).toBeInTheDocument()
      expect(screen.queryByText('Doctor Only Content')).not.toBeInTheDocument()
    })
  })

  it('should allow access when user has required role', async () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 'user-1',
        email: 'user@example.com',
        role: 'doctor',
        tenantId: 'tenant-1',
      },
      isLoading: false,
    })

    render(
      <ProtectedRoute requiredRole="doctor">
        <div>Doctor Only Content</div>
      </ProtectedRoute>
    )

    await waitFor(() => {
      expect(screen.getByText('Doctor Only Content')).toBeInTheDocument()
    })
  })

  it('should check multiple required roles', async () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 'user-1',
        email: 'user@example.com',
        role: 'nurse',
        tenantId: 'tenant-1',
      },
      isLoading: false,
    })

    render(
      <ProtectedRoute requiredRoles={['doctor', 'nurse']}>
        <div>Medical Staff Content</div>
      </ProtectedRoute>
    )

    await waitFor(() => {
      expect(screen.getByText('Medical Staff Content')).toBeInTheDocument()
    })
  })

  it('should deny access when user does not have any required roles', async () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 'user-1',
        email: 'user@example.com',
        role: 'receptionist',
        tenantId: 'tenant-1',
      },
      isLoading: false,
    })

    render(
      <ProtectedRoute requiredRoles={['doctor', 'nurse']}>
        <div>Medical Staff Content</div>
      </ProtectedRoute>
    )

    await waitFor(() => {
      expect(screen.getByText('Access Denied')).toBeInTheDocument()
      expect(screen.queryByText('Medical Staff Content')).not.toBeInTheDocument()
    })
  })

  it('should validate session when validateSession prop is true', async () => {
    mockValidateSession.mockResolvedValue({
      user: {
        id: 'user-1',
        email: 'user@example.com',
        role: 'doctor',
        tenantId: 'tenant-1',
      },
      tenantId: 'tenant-1',
    })

    mockUseAuth.mockReturnValue({
      user: null,
      isLoading: false,
    })

    render(
      <ProtectedRoute validateSession={true}>
        <div>Session Validated Content</div>
      </ProtectedRoute>
    )

    await waitFor(() => {
      expect(mockValidateSession).toHaveBeenCalled()
    })
  })

  it('should handle session validation errors gracefully', async () => {
    mockValidateSession.mockRejectedValue(new Error('Session validation failed'))

    mockUseAuth.mockReturnValue({
      user: null,
      isLoading: false,
    })

    const { redirect } = require('next/navigation')

    render(
      <ProtectedRoute validateSession={true}>
        <div>Session Validated Content</div>
      </ProtectedRoute>
    )

    await waitFor(() => {
      expect(redirect).toHaveBeenCalledWith('/login')
    })
  })

  it('should render custom loading component when provided', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      isLoading: true,
    })

    const CustomLoader = () => <div>Custom Loading...</div>

    render(
      <ProtectedRoute loadingComponent={<CustomLoader />}>
        <div>Protected Content</div>
      </ProtectedRoute>
    )

    expect(screen.getByText('Custom Loading...')).toBeInTheDocument()
  })

  it('should render custom unauthorized component when provided', async () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 'user-1',
        email: 'user@example.com',
        role: 'receptionist',
        tenantId: 'tenant-1',
      },
      isLoading: false,
    })

    const CustomUnauthorized = () => <div>Custom Access Denied</div>

    render(
      <ProtectedRoute 
        requiredRole="doctor" 
        unauthorizedComponent={<CustomUnauthorized />}
      >
        <div>Doctor Only Content</div>
      </ProtectedRoute>
    )

    await waitFor(() => {
      expect(screen.getByText('Custom Access Denied')).toBeInTheDocument()
    })
  })
})