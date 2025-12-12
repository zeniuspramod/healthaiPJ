import { NextResponse } from 'next/server'
import { SubdomainService } from '@/lib/services/subdomain-service'

/**
 * GET /api/subdomains/check
 * Check subdomain availability and get suggestions if taken
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const subdomain = searchParams.get('subdomain')

    if (!subdomain) {
      return NextResponse.json(
        { 
          error: 'Subdomain parameter is required',
          available: false 
        },
        { status: 400 }
      )
    }

    // Validate subdomain format first
    const validation = SubdomainService.validateSubdomainFormat(subdomain)
    if (!validation.valid) {
      return NextResponse.json({
        available: false,
        errors: validation.errors,
        suggestions: []
      })
    }

    // Check availability
    const result = await SubdomainService.checkSubdomainAvailability(subdomain)
    
    return NextResponse.json({
      available: result.available,
      subdomain: subdomain.toLowerCase(),
      suggestions: result.suggestions || [],
      errors: []
    })
  } catch (error) {
    console.error('Error checking subdomain availability:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        available: false,
        suggestions: []
      },
      { status: 500 }
    )
  }
}