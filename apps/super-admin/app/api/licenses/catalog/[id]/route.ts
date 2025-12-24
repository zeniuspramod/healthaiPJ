
import { NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { prisma } from '@/lib/db'

// PATCH /api/super-admin/licenses/catalog/[id] - Update license type
export const PATCH = withSuperAdmin(async (request: Request, context: any) => {
    try {
        const { id } = await context.params
        const body = await request.json()

        // Check if exists
        const existingLicense = await prisma.licenseType.findUnique({
            where: { id },
        })

        if (!existingLicense) {
            return NextResponse.json(
                { error: { code: 'NOT_FOUND', message: 'License type not found' } },
                { status: 404 }
            )
        }

        const licenseType = await prisma.licenseType.update({
            where: { id },
            data: {
                name: body.name,
                description: body.description,
                category: body.category,
                hasQuantity: body.hasQuantity,
                isActive: body.isActive,
            },
        })

        return NextResponse.json(licenseType)
    } catch (error) {
        console.error('Error updating license type:', error)
        return NextResponse.json(
            { error: { code: 'INTERNAL_ERROR', message: 'Failed to update license type' } },
            { status: 500 }
        )
    }
})

// DELETE /api/super-admin/licenses/catalog/[id] - Delete license type
export const DELETE = withSuperAdmin(async (request: Request, context: any) => {
    try {
        const { id } = await context.params

        // Check if exists
        const existingLicense = await prisma.licenseType.findUnique({
            where: { id },
            include: {
                _count: {
                    select: {
                        subscriptionLicenses: true,
                        planLicenses: true,
                    }
                }
            }
        })

        if (!existingLicense) {
            return NextResponse.json(
                { error: { code: 'NOT_FOUND', message: 'License type not found' } },
                { status: 404 }
            )
        }

        // Check for dependencies
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const licenseWithCounts = existingLicense as any

        if (licenseWithCounts._count.subscriptionLicenses > 0 || licenseWithCounts._count.planLicenses > 0) {
            return NextResponse.json(
                {
                    error: {
                        code: 'CONSTRAINT_VIOLATION',
                        message: 'Cannot delete license type with active subscriptions or plan assignments'
                    }
                },
                { status: 409 }
            )
        }

        await prisma.licenseType.delete({
            where: { id },
        })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Error deleting license type:', error)
        const message = error instanceof Error ? error.message : 'Failed to delete license type'
        return NextResponse.json(
            { error: { code: 'INTERNAL_ERROR', message } },
            { status: 500 }
        )
    }
})
