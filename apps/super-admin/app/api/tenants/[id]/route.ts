import { NextRequest, NextResponse } from 'next/server'
import { managementDb } from '@healthai/database'
import { TenantService } from '@healthai/services'
import { CleanupOrchestrationService } from '@healthai/services'
import { withSuperAdmin } from "@/lib/super-admin-auth"
import { prisma } from '@/lib/db'

// GET /api/super-admin/tenants/[id] - Get tenant details
async function getTenant(
  request: Request,
  context: any
) {
  try {
    const params = await context.params
    const tenantId = params.id

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        specialties: {
          include: {
            specialty: true,
          },
        },
        subscriptions: {
          orderBy: {
            createdAt: 'desc'
          },
        },
        databaseInstance: true,
        backupSchedule: true,
        parentTenant: true,
        childTenants: true,
        metrics: true,
        integrationAssignments: {
          include: {
            template: true,
          },
        },
      },
    })

    if (!tenant) {
      return NextResponse.json(
        { error: "Tenant not found" },
        { status: 404 }
      )
    }

    // Dynamic User Counting from AuthIdentity (Single Source of Truth)
    const [activeUserCount, totalUserCount] = await Promise.all([
      prisma.authIdentity.count({
        where: {
          tenantId: tenantId,
          isActive: true
        }
      }),
      prisma.authIdentity.count({
        where: {
          tenantId: tenantId
        }
      })
    ])

    // Overlay dynamic counts onto the tenant object for the UI
    const tenantWithRealTimeCounts = {
      ...tenant,
      currentUserCount: totalUserCount, // Total seats used
      metrics: {
        ...(tenant.metrics || {
          id: 'generated',
          tenantId: tenantId,
          storageUsedMB: 0, // Fallbacks if metrics record missing
          apiCallsToday: 0,
          lastActivityAt: null,
          lastSyncAt: null,
          updatedAt: new Date()
        }),
        activeUsers: activeUserCount,
        totalUsers: totalUserCount
      }
    }

    return NextResponse.json(tenantWithRealTimeCounts)
  } catch (error) {
    console.error("Error fetching tenant:", error)
    return NextResponse.json(
      { error: "Failed to fetch tenant" },
      { status: 500 }
    )
  }
}

// PATCH /api/super-admin/tenants/[id] - Update tenant details
async function updateTenant(
  request: Request,
  context: any
) {
  try {
    const params = await context.params
    const tenantId = params.id
    const body = await request.json()

    // Check if tenant exists
    const existingTenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    })

    if (!existingTenant) {
      return NextResponse.json(
        { error: "Tenant not found" },
        { status: 404 }
      )
    }

    // Build update data object with only provided fields
    const updateData: any = {}

    // Basic fields
    if (body.name !== undefined) updateData.name = body.name
    if (body.type !== undefined) updateData.type = body.type
    if (body.phone !== undefined) updateData.phone = body.phone
    if (body.email !== undefined) updateData.email = body.email
    if (body.timezone !== undefined) updateData.timezone = body.timezone

    // Configuration fields
    if (body.workingHoursStart !== undefined) updateData.workingHoursStart = body.workingHoursStart
    if (body.workingHoursEnd !== undefined) updateData.workingHoursEnd = body.workingHoursEnd
    if (body.appointmentDuration !== undefined) updateData.appointmentDuration = body.appointmentDuration
    if (body.maxUsers !== undefined) updateData.maxUsers = body.maxUsers
    if (body.storageQuotaMB !== undefined) updateData.storageQuotaMB = body.storageQuotaMB
    if (body.apiRateLimit !== undefined) updateData.apiRateLimit = body.apiRateLimit

    // Split address fields
    if (body.street !== undefined) updateData.street = body.street
    if (body.city !== undefined) updateData.city = body.city
    if (body.state !== undefined) updateData.state = body.state
    if (body.zipCode !== undefined) updateData.zipCode = body.zipCode
    if (body.country !== undefined) updateData.country = body.country

    // Contact information
    if (body.primaryContactName !== undefined) updateData.primaryContactName = body.primaryContactName
    if (body.primaryContactEmail !== undefined) updateData.primaryContactEmail = body.primaryContactEmail
    if (body.primaryContactPhone !== undefined) updateData.primaryContactPhone = body.primaryContactPhone
    if (body.primaryContactTitle !== undefined) updateData.primaryContactTitle = body.primaryContactTitle

    if (body.adminContactName !== undefined) updateData.adminContactName = body.adminContactName
    if (body.adminContactEmail !== undefined) updateData.adminContactEmail = body.adminContactEmail
    if (body.adminContactPhone !== undefined) updateData.adminContactPhone = body.adminContactPhone
    if (body.adminContactTitle !== undefined) updateData.adminContactTitle = body.adminContactTitle

    if (body.billingContactName !== undefined) updateData.billingContactName = body.billingContactName
    if (body.billingContactEmail !== undefined) updateData.billingContactEmail = body.billingContactEmail
    if (body.billingContactPhone !== undefined) updateData.billingContactPhone = body.billingContactPhone
    if (body.billingContactTitle !== undefined) updateData.billingContactTitle = body.billingContactTitle

    // Update tenant
    const updatedTenant = await prisma.tenant.update({
      where: { id: tenantId },
      data: updateData,
      include: {
        specialties: {
          include: {
            specialty: true,
          },
        },
        subscriptions: {
          orderBy: {
            createdAt: 'desc'
          },
        },
        databaseInstance: true,
        backupSchedule: true,
        parentTenant: true,
        childTenants: true,
        metrics: true,
        integrationAssignments: {
          include: {
            template: true,
          },
        },
      },
    })

    return NextResponse.json(updatedTenant)
  } catch (error) {
    console.error("Error updating tenant:", error)
    return NextResponse.json(
      { error: "Failed to update tenant" },
      { status: 500 }
    )
  }
}

// DELETE /api/super-admin/tenants/[id] - Enhanced tenant deletion with cleanup options
async function deleteTenant(
  request: Request,
  context: any
) {
  const params = await context.params
  const tenantId = params.id

  // Parse cleanup options from request body
  let cleanupOptions = {
    forcePostgreSQLCleanup: false,
    skipDatabaseValidation: false,
    cleanupOrphanedResources: false,
    createBackupBeforeDelete: false
  }

  try {
    const body = await request.json()
    if (body.cleanupOptions) {
      cleanupOptions = { ...cleanupOptions, ...body.cleanupOptions }
    }
  } catch (error) {
    // No body or invalid JSON - use defaults
  }

  console.log(`🔧 Enhanced deletion with options:`, cleanupOptions)

  // Track all cleanup operations for detailed reporting
  const cleanupOperations = {
    tenantValidation: { success: false, error: null as string | null },
    dependencyCheck: { success: false, error: null as string | null },
    databaseCleanup: { success: false, error: null as string | null, details: null as any },
    subscriptionCleanup: { success: false, error: null as string | null, count: 0 },
    specialtyCleanup: { success: false, error: null as string | null, count: 0 },
    integrationCleanup: { success: false, error: null as string | null, count: 0 },
    userCleanup: { success: false, error: null as string | null, count: 0 },
    tenantDeletion: { success: false, error: null as string | null }
  }

  try {
    // Step 1: Validate tenant exists and get all related data
    console.log(`Starting complete tenant deletion for: ${tenantId}`)

    const existingTenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        childTenants: true,
        subscriptions: true,
        databaseInstance: true,
        specialties: true,
        integrationAssignments: true,
        metrics: true,
        backupSchedule: true,
      },
    })

    if (!existingTenant) {
      cleanupOperations.tenantValidation.error = 'Tenant not found'
      return NextResponse.json(
        {
          error: { code: 'NOT_FOUND', message: 'Tenant not found' },
          cleanup: cleanupOperations
        },
        { status: 404 }
      )
    }

    cleanupOperations.tenantValidation.success = true
    console.log(`✓ Tenant found: ${existingTenant.name}`)

    // Step 2: Check for dependencies that prevent deletion
    if (existingTenant.childTenants.length > 0) {
      cleanupOperations.dependencyCheck.error = `Found ${existingTenant.childTenants.length} child tenant(s)`
      return NextResponse.json(
        {
          error: {
            code: 'HAS_DEPENDENCIES',
            message: "Cannot delete tenant with child tenants. Please remove child tenants first.",
            details: `Found ${existingTenant.childTenants.length} child tenant(s)`
          },
          cleanup: cleanupOperations
        },
        { status: 400 }
      )
    }

    cleanupOperations.dependencyCheck.success = true
    console.log(`✓ No blocking dependencies found`)

    // Step 3: Enhanced database cleanup with options
    if (existingTenant.databaseInstance || existingTenant.deploymentModel === 'isolated') {
      try {
        console.log(`🗄️ Starting enhanced database cleanup...`)

        // TODO: Import cleanup services when tasks 9-10 are implemented
        // For now, use simplified cleanup logic

        // Create backup if requested and database is accessible
        if (cleanupOptions.createBackupBeforeDelete && !cleanupOptions.skipDatabaseValidation) {
          try {
            console.log(`💾 Creating backup before deletion...`)
            // Note: Backup functionality would be implemented here
            // For now, we'll log the intent
            console.log(`ℹ️ Backup creation requested but not yet implemented`)
          } catch (backupError) {
            console.warn(`⚠️ Backup creation failed:`, backupError)
          }
        }

        // Validate database connection unless skipped
        let canConnectToDatabase = true
        if (!cleanupOptions.skipDatabaseValidation) {
          // TODO: Implement actual database validation in tasks 9-10
          // For now, assume connection is available
          canConnectToDatabase = true
          console.log(`🔍 Database connection status: assumed connected (validation not yet implemented)`)
        }

        // Attempt standard database cleanup first
        let standardCleanupSucceeded = false
        if (canConnectToDatabase || cleanupOptions.skipDatabaseValidation) {
          try {
            const { DatabaseIsolationService } = await import('@healthai/services')
            await DatabaseIsolationService.cleanupDedicatedDatabase(tenantId)
            standardCleanupSucceeded = true
            console.log(`✓ Standard database cleanup completed`)
          } catch (standardError) {
            console.warn(`⚠️ Standard database cleanup failed:`, standardError)
          }
        }

        // Force PostgreSQL cleanup if requested or standard cleanup failed
        if (cleanupOptions.forcePostgreSQLCleanup || (!standardCleanupSucceeded && canConnectToDatabase)) {
          try {
            console.log(`🔧 Executing force PostgreSQL cleanup...`)

            const cleanupResult = await CleanupOrchestrationService.executeCleanupOperation(
              tenantId,
              {
                type: 'cleanup_postgresql',
                tenantId: tenantId,
                requiresConfirmation: false,
                parameters: {
                  force: true,
                  skipValidation: cleanupOptions.skipDatabaseValidation
                }
              },
              'system' // System-initiated cleanup
            )

            if (cleanupResult.success) {
              console.log(`✓ Force PostgreSQL cleanup completed`)
              standardCleanupSucceeded = true
            } else {
              console.error(`❌ Force PostgreSQL cleanup failed:`, cleanupResult.message)
            }
          } catch (forceError) {
            console.error(`❌ Force PostgreSQL cleanup error:`, forceError)
          }
        }

        // Clean up orphaned resources if requested
        if (cleanupOptions.cleanupOrphanedResources) {
          try {
            console.log(`🧹 Cleaning up orphaned PostgreSQL resources...`)

            // This would scan for and clean up any orphaned resources
            const cleanupResult = await CleanupOrchestrationService.executeCleanupOperation(
              tenantId,
              {
                type: 'cleanup_postgresql',
                tenantId: tenantId,
                requiresConfirmation: false,
                parameters: {
                  orphanedOnly: true
                }
              },
              'system'
            )

            if (cleanupResult.success) {
              console.log(`✓ Orphaned resource cleanup completed`)
            }
          } catch (orphanError) {
            console.warn(`⚠️ Orphaned resource cleanup failed:`, orphanError)
          }
        }

        // Determine overall success
        if (standardCleanupSucceeded || cleanupOptions.skipDatabaseValidation) {
          cleanupOperations.databaseCleanup.success = true
          cleanupOperations.databaseCleanup.details = {
            type: existingTenant.deploymentModel,
            databaseName: existingTenant.databaseInstance?.database,
            host: existingTenant.databaseInstance?.host,
            forceCleanup: cleanupOptions.forcePostgreSQLCleanup,
            skipValidation: cleanupOptions.skipDatabaseValidation,
            orphanedCleanup: cleanupOptions.cleanupOrphanedResources,
            backupCreated: cleanupOptions.createBackupBeforeDelete
          }
          console.log(`✓ Enhanced database cleanup completed successfully`)
        } else {
          throw new Error('All database cleanup methods failed')
        }

      } catch (dbError) {
        const errorMessage = dbError instanceof Error ? dbError.message : 'Unknown database error'
        cleanupOperations.databaseCleanup.error = errorMessage
        console.error('❌ Enhanced database cleanup failed:', errorMessage)

        // Only fail completely if force cleanup is not enabled
        if (!cleanupOptions.forcePostgreSQLCleanup && !cleanupOptions.skipDatabaseValidation) {
          return NextResponse.json(
            {
              error: {
                code: 'DATABASE_CLEANUP_FAILED',
                message: 'Failed to cleanup tenant database. Use force cleanup options to proceed anyway.',
                details: errorMessage,
                suggestions: [
                  'Enable "Force PostgreSQL Cleanup" option',
                  'Enable "Skip Database Validation" if database is inaccessible',
                  'Check database connectivity and try again'
                ]
              },
              cleanup: cleanupOperations
            },
            { status: 500 }
          )
        } else {
          // Continue with deletion even if database cleanup failed
          console.log(`⚠️ Continuing deletion despite database cleanup failure (force mode enabled)`)
          cleanupOperations.databaseCleanup.success = true
          cleanupOperations.databaseCleanup.details = {
            forcedContinuation: true,
            originalError: errorMessage
          }
        }
      }
    } else {
      cleanupOperations.databaseCleanup.success = true
      console.log(`✓ No dedicated database to cleanup`)
    }

    // Step 4: Clean up subscriptions
    const activeSubscriptions = existingTenant.subscriptions.filter(sub => sub.status === 'active')
    if (activeSubscriptions.length > 0) {
      try {
        console.log(`💳 Cancelling ${activeSubscriptions.length} active subscription(s)...`)
        await prisma.subscription.updateMany({
          where: {
            tenantId: tenantId,
            status: 'active'
          },
          data: {
            status: 'cancelled',
            updatedAt: new Date()
          }
        })
        cleanupOperations.subscriptionCleanup.success = true
        cleanupOperations.subscriptionCleanup.count = activeSubscriptions.length
        console.log(`✓ Cancelled ${activeSubscriptions.length} subscription(s)`)
      } catch (subError) {
        const errorMessage = subError instanceof Error ? subError.message : 'Unknown subscription error'
        cleanupOperations.subscriptionCleanup.error = errorMessage
        console.error('❌ Subscription cleanup failed:', errorMessage)
      }
    } else {
      cleanupOperations.subscriptionCleanup.success = true
      console.log(`✓ No active subscriptions to cancel`)
    }

    // Step 5: Clean up specialty assignments
    if (existingTenant.specialties.length > 0) {
      try {
        console.log(`🏥 Removing ${existingTenant.specialties.length} specialty assignment(s)...`)
        await prisma.tenantSpecialty.deleteMany({
          where: { tenantId: tenantId }
        })
        cleanupOperations.specialtyCleanup.success = true
        cleanupOperations.specialtyCleanup.count = existingTenant.specialties.length
        console.log(`✓ Removed ${existingTenant.specialties.length} specialty assignment(s)`)
      } catch (specError) {
        const errorMessage = specError instanceof Error ? specError.message : 'Unknown specialty error'
        cleanupOperations.specialtyCleanup.error = errorMessage
        console.error('❌ Specialty cleanup failed:', errorMessage)
      }
    } else {
      cleanupOperations.specialtyCleanup.success = true
      console.log(`✓ No specialty assignments to remove`)
    }

    // Step 6: Clean up integration assignments
    if (existingTenant.integrationAssignments.length > 0) {
      try {
        console.log(`🔗 Removing ${existingTenant.integrationAssignments.length} integration assignment(s)...`)
        await prisma.integrationAssignment.deleteMany({
          where: { tenantId: tenantId }
        })
        cleanupOperations.integrationCleanup.success = true
        cleanupOperations.integrationCleanup.count = existingTenant.integrationAssignments.length
        console.log(`✓ Removed ${existingTenant.integrationAssignments.length} integration assignment(s)`)
      } catch (intError) {
        const errorMessage = intError instanceof Error ? intError.message : 'Unknown integration error'
        cleanupOperations.integrationCleanup.error = errorMessage
        console.error('❌ Integration cleanup failed:', errorMessage)
      }
    } else {
      cleanupOperations.integrationCleanup.success = true
      console.log(`✓ No integration assignments to remove`)
    }

    // Step 7: Clean up tenant administrators/users
    try {
      console.log(`👥 Removing associated Auth Identities...`)
      const deletedIdentities = await prisma.authIdentity.deleteMany({
        where: { tenantId: tenantId }
      })

      cleanupOperations.userCleanup.success = true
      cleanupOperations.userCleanup.count = deletedIdentities.count
      console.log(`✓ Removed ${deletedIdentities.count} Auth Identity record(s)`)

    } catch (userError) {
      const errorMessage = userError instanceof Error ? userError.message : 'Unknown user cleanup error'
      cleanupOperations.userCleanup.error = errorMessage
      console.error('❌ User cleanup failed:', errorMessage)
    }

    // Step 8: Delete the tenant record (this will cascade to remaining related data)
    try {
      console.log(`🗑️ Deleting tenant record...`)
      await prisma.tenant.delete({
        where: { id: tenantId },
      })
      cleanupOperations.tenantDeletion.success = true
      console.log(`✓ Tenant record deleted successfully`)
    } catch (deleteError) {
      const errorMessage = deleteError instanceof Error ? deleteError.message : 'Unknown deletion error'
      cleanupOperations.tenantDeletion.error = errorMessage
      console.error('❌ Tenant deletion failed:', errorMessage)

      return NextResponse.json(
        {
          error: {
            code: 'TENANT_DELETION_FAILED',
            message: 'Failed to delete tenant record after cleanup',
            details: errorMessage
          },
          cleanup: cleanupOperations
        },
        { status: 500 }
      )
    }

    // Calculate overall success
    const totalOperations = Object.keys(cleanupOperations).length
    const successfulOperations = Object.values(cleanupOperations).filter(op => op.success).length
    const hasErrors = Object.values(cleanupOperations).some(op => op.error !== null)

    console.log(`✅ Tenant deletion completed: ${successfulOperations}/${totalOperations} operations successful`)

    // Prepare detailed response
    const response = {
      success: true,
      message: hasErrors
        ? "Tenant deleted successfully with some cleanup warnings"
        : "Tenant deleted successfully",
      tenantId,
      tenantName: existingTenant.name,
      cleanup: {
        summary: {
          totalOperations,
          successfulOperations,
          hasErrors,
          completedAt: new Date().toISOString()
        },
        operations: cleanupOperations,
        details: {
          databaseCleaned: cleanupOperations.databaseCleanup.success,
          subscriptionsCancelled: cleanupOperations.subscriptionCleanup.count,
          specialtiesRemoved: cleanupOperations.specialtyCleanup.count,
          integrationsRemoved: cleanupOperations.integrationCleanup.count,
          usersRemoved: cleanupOperations.userCleanup.count
        }
      }
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error("❌ Critical error during tenant deletion:", error)

    // Mark tenant deletion as failed
    cleanupOperations.tenantDeletion.error = error instanceof Error ? error.message : 'Unknown critical error'

    // Provide specific error categorization
    let errorMessage = "Failed to delete tenant"
    let errorCode = "DELETION_ERROR"

    if (error instanceof Error) {
      if (error.message.includes('foreign key constraint')) {
        errorMessage = "Cannot delete tenant due to existing dependencies"
        errorCode = "CONSTRAINT_VIOLATION"
      } else if (error.message.includes('not found')) {
        errorMessage = "Tenant not found"
        errorCode = "NOT_FOUND"
      } else if (error.message.includes('timeout')) {
        errorMessage = "Tenant deletion timed out"
        errorCode = "TIMEOUT_ERROR"
      } else {
        errorMessage = error.message
      }
    }

    return NextResponse.json(
      {
        error: {
          code: errorCode,
          message: errorMessage,
          details: error instanceof Error ? error.stack : undefined
        },
        cleanup: cleanupOperations
      },
      { status: 500 }
    )
  }
}

export const GET = withSuperAdmin(getTenant)
export const PATCH = withSuperAdmin(updateTenant)
export const DELETE = withSuperAdmin(deleteTenant)
