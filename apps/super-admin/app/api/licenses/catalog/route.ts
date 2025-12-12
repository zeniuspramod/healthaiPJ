import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { LicenseService } from '@/lib/services/license-service'
import { prisma } from '@/lib/db'

// GET /api/super-admin/licenses/catalog - Get license catalog
export const GET = withSuperAdmin(async (request: Request) => {
    try {
        const licenseTypes = await prisma.licenseType.findMany({
            where: {
                isActive: true,
            },
            orderBy: [
                { category: 'asc' },
                { name: 'asc' },
            ],
        })
        return NextResponse.json({ licenseTypes })
    } catch (error) {
        console.error('Error fetching license catalog:', error)
        return NextResponse.json(
            { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch license catalog' } },
            { status: 500 }
        )
    }
})

// POST /api/super-admin/licenses/catalog - Create new license type
export const POST = withSuperAdmin(async (request: Request, context: any) => {
    try {
        const body = await request.json()

        // Validate required fields
        const requiredFields = ['key', 'name', 'category']
        for (const field of requiredFields) {
            if (!body[field]) {
                return NextResponse.json(
                    { error: { code: 'VALIDATION_ERROR', message: `Missing required field: ${field}`, field } },
                    { status: 400 }
                )
            }
        }

        const licenseType = await prisma.licenseType.create({
            data: {
                key: body.key,
                name: body.name,
                description: body.description,
                category: body.category,
                hasQuantity: body.hasQuantity || false,
                isActive: true,
            },
        })

        return NextResponse.json(licenseType, { status: 201 })
    } catch (error) {
        console.error('Error creating license type:', error)
        const message = error instanceof Error ? error.message : 'Failed to create license type'
        return NextResponse.json({ error: { code: 'CREATION_ERROR', message } }, { status: 400 })
    }
})
