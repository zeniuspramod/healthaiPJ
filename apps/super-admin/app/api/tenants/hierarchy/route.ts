import { NextResponse } from "next/server"
import { withSuperAdmin } from "@/lib/super-admin-auth"
import { prisma } from "@/lib/db"

export const GET = withSuperAdmin(async (request: Request) => {
  try {

    const url = new URL(request.url)
    const searchParams = url.searchParams
    const type = searchParams.get("type")
    const specialtyId = searchParams.get("specialtyId")
    
    // Pagination parameters
    const page = parseInt(searchParams.get("page") || "1", 10)
    const pageSize = parseInt(searchParams.get("pageSize") || "25", 10)
    
    // Validate pagination parameters
    const validPage = Math.max(1, page)
    const validPageSize = Math.min(Math.max(1, pageSize), 100) // Cap at 100 items per page

    // Build where clause for filtering
    const where: any = {}
    
    if (type) {
      where.type = type
    }

    if (specialtyId) {
      where.specialties = {
        some: {
          specialtyId: specialtyId,
        },
      }
    }

    // Get total count for pagination
    const totalCount = await prisma.tenant.count({ where })
    const totalPages = Math.ceil(totalCount / validPageSize)
    const skip = (validPage - 1) * validPageSize

    // Get all tenants that match the filter (we need all for hierarchy building)
    // For hierarchical data, we can't easily paginate at the database level
    // So we'll get all matching tenants and paginate the root nodes
    const tenants = await prisma.tenant.findMany({
      where,
      select: {
        id: true,
        name: true,
        type: true,
        parentTenantId: true,
        _count: {
          select: {
            childTenants: true,
          },
        },
      },
      orderBy: {
        name: "asc",
      },
    })

    // Build hierarchy tree
    const buildTree = (parentId: string | null): any[] => {
      return tenants
        .filter((t) => t.parentTenantId === parentId)
        .map((tenant) => ({
          id: tenant.id,
          name: tenant.name,
          type: tenant.type,
          childCount: tenant._count.childTenants,
          children: buildTree(tenant.id),
        }))
    }

    // Get root tenants (those without parents or whose parents are filtered out)
    const rootTenants = buildTree(null)

    // Also include tenants whose parents are filtered out but they match the filter
    const orphanedTenants = tenants
      .filter((t) => {
        if (!t.parentTenantId) return false
        // Check if parent exists in filtered results
        return !tenants.some((parent) => parent.id === t.parentTenantId)
      })
      .map((tenant) => ({
        id: tenant.id,
        name: tenant.name,
        type: tenant.type,
        childCount: tenant._count.childTenants,
        children: buildTree(tenant.id),
      }))

    const allRootNodes = [...rootTenants, ...orphanedTenants]
    
    // Paginate the root nodes
    const paginatedRootNodes = allRootNodes.slice(skip, skip + validPageSize)
    
    // Calculate actual total for root nodes (not all tenants)
    const rootNodeCount = allRootNodes.length
    const actualTotalPages = Math.ceil(rootNodeCount / validPageSize)

    return NextResponse.json({
      items: paginatedRootNodes,
      pagination: {
        page: validPage,
        pageSize: validPageSize,
        total: rootNodeCount,
        totalPages: actualTotalPages,
      },
    })
  } catch (error) {
    console.error("Error fetching tenant hierarchy:", error)
    return NextResponse.json(
      { error: { message: "Failed to fetch tenant hierarchy" } },
      { status: 500 }
    )
  }
})
