import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { IntegrationTemplateService } from '@/lib/services/integration-template-service'

async function GET(request: NextRequest, context: any) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category') || undefined
    const isDeprecated = searchParams.get('isDeprecated')
      ? searchParams.get('isDeprecated') === 'true'
      : undefined
    const page = searchParams.get('page') ? parseInt(searchParams.get('page')!, 10) : 1
    const pageSize = searchParams.get('pageSize') ? parseInt(searchParams.get('pageSize')!, 10) : 10

    // Validate pagination parameters
    const validatedPage = Math.max(1, page)
    const validatedPageSize = Math.min(Math.max(1, pageSize), 100) // Cap at 100 items per page

    const result = await IntegrationTemplateService.listTemplates({
      category,
      isDeprecated,
      page: validatedPage,
      pageSize: validatedPageSize,
    })

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching integration templates:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: error.message } },
      { status: 500 }
    )
  }
}

async function POST(request: NextRequest, context: any) {
  try {
    const body = await request.json()
    const adminId = context.session.user.id

    const template = await IntegrationTemplateService.createTemplate(body, adminId)

    return NextResponse.json({ template }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating integration template:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: error.message } },
      { status: 500 }
    )
  }
}

const protectedGET = withSuperAdmin(GET)
const protectedPOST = withSuperAdmin(POST)

export { protectedGET as GET, protectedPOST as POST }
