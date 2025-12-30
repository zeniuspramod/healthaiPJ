import { NextResponse } from 'next/server'
import { ZodError } from 'zod'

/**
 * Standard API response format
 */
export interface ApiResponse<T = any> {
    success: boolean
    data?: T
    error?: {
        message: string
        code?: string
        details?: any
    }
    meta?: {
        page?: number
        limit?: number
        total?: number
    }
}

/**
 * Create a success response
 */
export function successResponse<T>(data: T, meta?: ApiResponse['meta']): NextResponse<ApiResponse<T>> {
    return NextResponse.json({
        success: true,
        data,
        ...(meta && { meta }),
    })
}

/**
 * Create an error response
 */
export function errorResponse(
    message: string,
    status: number = 400,
    code?: string,
    details?: any
): NextResponse<ApiResponse> {
    return NextResponse.json(
        {
            success: false,
            error: {
                message,
                ...(code && { code }),
                ...(details && { details }),
            },
        },
        { status }
    )
}

/**
 * Handle API errors
 */
export function handleApiError(error: unknown): NextResponse<ApiResponse> {
    console.error('API Error:', error)

    // Zod validation errors
    if (error instanceof ZodError) {
        return errorResponse('Validation error', 400, 'VALIDATION_ERROR', (error as any).errors)
    }

    // Prisma errors
    if (error && typeof error === 'object' && 'code' in error) {
        const prismaError = error as { code: string; meta?: any }

        switch (prismaError.code) {
            case 'P2002':
                return errorResponse('A record with this value already exists', 409, 'DUPLICATE_ERROR')
            case 'P2025':
                return errorResponse('Record not found', 404, 'NOT_FOUND')
            case 'P2003':
                return errorResponse('Foreign key constraint failed', 400, 'CONSTRAINT_ERROR')
            default:
                return errorResponse('Database error', 500, prismaError.code)
        }
    }

    // Generic errors
    if (error instanceof Error) {
        return errorResponse(error.message, 500, 'INTERNAL_ERROR')
    }

    return errorResponse('An unexpected error occurred', 500, 'UNKNOWN_ERROR')
}

/**
 * Pagination helper
 */
export interface PaginationParams {
    page?: number
    limit?: number
}

export function getPaginationParams(searchParams: URLSearchParams): Required<PaginationParams> {
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '10')))

    return { page, limit }
}

export function getPaginationMeta(total: number, page: number, limit: number) {
    return {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasMore: page * limit < total,
    }
}

/**
 * Extract tenant ID from request (from session or header)
 */
export function getTenantId(request: Request): string | null {
    // TODO: Extract from session after NextAuth is set up
    // For now, return from header or default
    return request.headers.get('x-tenant-id') || null
}

/**
 * Check if user has required role
 */
export function hasRole(userRole: string, allowedRoles: string[]): boolean {
    return allowedRoles.includes(userRole)
}
