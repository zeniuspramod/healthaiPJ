import { NextRequest } from "next/server"
import { getDbClient } from "@/lib/db-client"
import { successResponse, errorResponse, handleApiError } from "@/lib/api-utils"
import { auth } from "@/auth"

/**
 * GET /api/test-db
 * Test database connection and basic queries
 */
export async function GET(request: NextRequest) {
  try {
    console.log("🧪 Testing database connection...")
    
    const session = await auth()
    if (!session?.user) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED")
    }

    console.log("✅ Session validated, tenantId:", session.user.tenantId)

    // Get tenant-aware database client
    const db = await getDbClient()
    console.log("✅ Got tenant-aware database client")

    // Test 1: Check if we can query departments
    console.log("🔍 Testing departments query...")
    const departments = await db.department.findMany({
      where: { tenantId: session.user.tenantId },
      take: 5
    })
    console.log("✅ Departments found:", departments.length)

    // Test 2: Check if we can query users
    console.log("🔍 Testing users query...")
    const users = await db.user.findMany({
      where: { tenantId: session.user.tenantId },
      take: 5
    })
    console.log("✅ Users found:", users.length)

    // Test 3: Check if we can query staff members
    console.log("🔍 Testing staff members query...")
    const staffMembers = await db.staffMember.findMany({
      where: { tenantId: session.user.tenantId },
      take: 5
    })
    console.log("✅ Staff members found:", staffMembers.length)

    return successResponse({
      message: "Database connection test successful",
      results: {
        departments: departments.length,
        users: users.length,
        staffMembers: staffMembers.length,
        tenantId: session.user.tenantId
      }
    })
  } catch (error) {
    console.error("❌ Database test failed:", error)
    return handleApiError(error)
  }
}
