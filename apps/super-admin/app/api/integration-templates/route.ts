import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { IntegrationTemplateService } from '@/lib/services/integration-template-service'

/**
 * GET /api/super-admin/integration-templates
 * List all integration templates with pagination and filtering
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getCurrentUser()

    if (!session || session.user.role !== 'super_admin') {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Super admin access required' } },
        { status: 403 }
      )
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams
    const filters = {
      search: searchParams.get('search') || undefined,
      category: searchParams.get('category') || undefined,
      isDeprecated: searchParams.get('isDeprecated') === 'true' ? true : searchParams.get('isDeprecated') === 'false' ? false : undefined,
      isPopular: searchParams.get('isPopular') === 'true' ? true : searchParams.get('isPopular') === 'false' ? false : undefined,
      page: parseInt(searchParams.get('page') || '1'),
      pageSize: parseInt(searchParams.get('pageSize') || '20'),
    }

    const result = await IntegrationTemplateService.listTemplates(filters)

    return NextResponse.json({
      templates: result.templates,
      total: result.pagination.total,
      pagination: result.pagination
    })
  } catch (error) {
    console.error('Error listing integration templates:', error)
    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Failed to list integration templates',
        },
      },
      { status: 500 }
    )
  }
}

/**
 * POST /api/super-admin/integration-templates
 * Create a new integration template
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getCurrentUser()

    if (!session || session.user.role !== 'super_admin') {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Super admin access required' } },
        { status: 403 }
      )
    }

    const body = await request.json()

    // Validate required fields
    if (!body.name || !body.provider || !body.category || !body.description) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required fields: name, provider, category, and description are required',
          },
        },
        { status: 400 }
      )
    }

    if (!body.configFields || !Array.isArray(body.configFields)) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'configFields must be an array',
          },
        },
        { status: 400 }
      )
    }

    const template = await IntegrationTemplateService.createTemplate(
      {
        name: body.name,
        provider: body.provider,
        category: body.category,
        description: body.description,
        configSchema: body.configFields, // Use configFields from request body
        isPopular: body.isPopular,
        documentation: body.documentation,
      },
      session.user.id
    )

    return NextResponse.json(template, { status: 201 })
  } catch (error) {
    console.error('Error creating integration template:', error)

    if (error instanceof Error && error.message.includes('already exists')) {
      return NextResponse.json(
        {
          error: {
            code: 'CONFLICT',
            message: error.message,
          },
        },
        { status: 409 }
      )
    }

    return NextResponse.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Failed to create integration template',
        },
      },
      { status: 500 }
    )
  }
}
