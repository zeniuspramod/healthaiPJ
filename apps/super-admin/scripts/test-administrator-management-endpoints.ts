/**
 * Test script for administrator management endpoints
 * Tests all four endpoints: POST admin, GET admins, PATCH status, POST reset-password
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

interface TestResult {
  endpoint: string
  method: string
  success: boolean
  message: string
  details?: any
}

async function testAdministratorEndpoints(): Promise<TestResult[]> {
  const results: TestResult[] = []
  const baseUrl = 'http://localhost:3000/api/tenants'
  
  // Find a test tenant
  const tenant = await prisma.tenant.findFirst({
    where: { status: 'active' }
  })

  if (!tenant) {
    results.push({
      endpoint: 'Setup',
      method: 'GET',
      success: false,
      message: 'No active tenant found for testing'
    })
    return results
  }

  console.log(`Testing with tenant: ${tenant.name} (${tenant.id})`)
  console.log(`Deployment model: ${tenant.deploymentModel}`)

  // Test 1: POST /api/tenants/[id]/admin - Create administrator
  try {
    const createResponse = await fetch(`${baseUrl}/${tenant.id}/admin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-super-admin-token' // Mock auth for testing
      },
      body: JSON.stringify({
        firstName: 'Test',
        lastName: 'Administrator',
        email: `test-admin-${Date.now()}@example.com`,
        phone: '+1234567890',
        role: 'admin'
      })
    })

    if (createResponse.ok) {
      const createData = await createResponse.json()
      results.push({
        endpoint: `POST /api/tenants/${tenant.id}/admin`,
        method: 'POST',
        success: true,
        message: 'Administrator created successfully',
        details: {
          userId: createData.user?.id,
          email: createData.user?.email,
          hasTemporaryPassword: !!createData.temporaryPassword
        }
      })

      // Store user ID for subsequent tests
      const testUserId = createData.user?.id

      if (testUserId) {
        // Test 2: GET /api/tenants/[id]/admins - List administrators
        try {
          const listResponse = await fetch(`${baseUrl}/${tenant.id}/admins`, {
            method: 'GET',
            headers: {
              'Authorization': 'Bearer test-super-admin-token'
            }
          })

          if (listResponse.ok) {
            const listData = await listResponse.json()
            const adminCount = listData.administrators?.length || 0
            results.push({
              endpoint: `GET /api/tenants/${tenant.id}/admins`,
              method: 'GET',
              success: true,
              message: `Retrieved ${adminCount} administrators`,
              details: {
                administratorCount: adminCount,
                deploymentModel: listData.tenant?.deploymentModel
              }
            })
          } else {
            const errorData = await listResponse.json()
            results.push({
              endpoint: `GET /api/tenants/${tenant.id}/admins`,
              method: 'GET',
              success: false,
              message: `Failed to list administrators: ${errorData.error?.message}`,
              details: { status: listResponse.status }
            })
          }
        } catch (error) {
          results.push({
            endpoint: `GET /api/tenants/${tenant.id}/admins`,
            method: 'GET',
            success: false,
            message: `Error listing administrators: ${error instanceof Error ? error.message : 'Unknown error'}`
          })
        }

        // Test 3: PATCH /api/tenants/[id]/admins/[userId]/status - Update status
        try {
          const statusResponse = await fetch(`${baseUrl}/${tenant.id}/admins/${testUserId}/status`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer test-super-admin-token'
            },
            body: JSON.stringify({
              status: 'inactive'
            })
          })

          if (statusResponse.ok) {
            const statusData = await statusResponse.json()
            results.push({
              endpoint: `PATCH /api/tenants/${tenant.id}/admins/${testUserId}/status`,
              method: 'PATCH',
              success: true,
              message: 'Administrator status updated successfully',
              details: {
                newStatus: statusData.status,
                message: statusData.message
              }
            })

            // Reactivate for next test
            await fetch(`${baseUrl}/${tenant.id}/admins/${testUserId}/status`, {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer test-super-admin-token'
              },
              body: JSON.stringify({
                status: 'active'
              })
            })
          } else {
            const errorData = await statusResponse.json()
            results.push({
              endpoint: `PATCH /api/tenants/${tenant.id}/admins/${testUserId}/status`,
              method: 'PATCH',
              success: false,
              message: `Failed to update status: ${errorData.error?.message}`,
              details: { status: statusResponse.status }
            })
          }
        } catch (error) {
          results.push({
            endpoint: `PATCH /api/tenants/${tenant.id}/admins/${testUserId}/status`,
            method: 'PATCH',
            success: false,
            message: `Error updating status: ${error instanceof Error ? error.message : 'Unknown error'}`
          })
        }

        // Test 4: POST /api/tenants/[id]/admins/[userId]/reset-password - Reset password
        try {
          const resetResponse = await fetch(`${baseUrl}/${tenant.id}/admins/${testUserId}/reset-password`, {
            method: 'POST',
            headers: {
              'Authorization': 'Bearer test-super-admin-token'
            }
          })

          if (resetResponse.ok) {
            const resetData = await resetResponse.json()
            results.push({
              endpoint: `POST /api/tenants/${tenant.id}/admins/${testUserId}/reset-password`,
              method: 'POST',
              success: true,
              message: 'Password reset successfully',
              details: {
                message: resetData.message,
                passwordExpiresAt: resetData.passwordExpiresAt
              }
            })
          } else {
            const errorData = await resetResponse.json()
            results.push({
              endpoint: `POST /api/tenants/${tenant.id}/admins/${testUserId}/reset-password`,
              method: 'POST',
              success: false,
              message: `Failed to reset password: ${errorData.error?.message}`,
              details: { status: resetResponse.status }
            })
          }
        } catch (error) {
          results.push({
            endpoint: `POST /api/tenants/${tenant.id}/admins/${testUserId}/reset-password`,
            method: 'POST',
            success: false,
            message: `Error resetting password: ${error instanceof Error ? error.message : 'Unknown error'}`
          })
        }
      }
    } else {
      const errorData = await createResponse.json()
      results.push({
        endpoint: `POST /api/tenants/${tenant.id}/admin`,
        method: 'POST',
        success: false,
        message: `Failed to create administrator: ${errorData.error?.message}`,
        details: { status: createResponse.status }
      })
    }
  } catch (error) {
    results.push({
      endpoint: `POST /api/tenants/${tenant.id}/admin`,
      method: 'POST',
      success: false,
      message: `Error creating administrator: ${error instanceof Error ? error.message : 'Unknown error'}`
    })
  }

  return results
}

async function main() {
  console.log('🧪 Testing Administrator Management Endpoints')
  console.log('=' .repeat(60))

  try {
    const results = await testAdministratorEndpoints()

    console.log('\n📊 Test Results:')
    console.log('-'.repeat(60))

    let successCount = 0
    let totalCount = results.length

    for (const result of results) {
      const status = result.success ? '✅' : '❌'
      console.log(`${status} ${result.method} ${result.endpoint}`)
      console.log(`   ${result.message}`)
      
      if (result.details) {
        console.log(`   Details: ${JSON.stringify(result.details, null, 2)}`)
      }
      
      if (result.success) successCount++
      console.log()
    }

    console.log('=' .repeat(60))
    console.log(`📈 Summary: ${successCount}/${totalCount} tests passed`)
    
    if (successCount === totalCount) {
      console.log('🎉 All administrator management endpoints are working correctly!')
    } else {
      console.log('⚠️  Some endpoints need attention.')
    }

  } catch (error) {
    console.error('❌ Test execution failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

if (require.main === module) {
  main()
}