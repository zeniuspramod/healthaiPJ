#!/usr/bin/env tsx

/**
 * Production Readiness Validation Script
 *
 * This script validates that the system is ready for production migration
 * by checking all prerequisites, dependencies, and system health.
 */

import { PasswordMigrationService, AuthIdentityService } from "@healthai/services"
// eslint-disable-next-line no-restricted-imports -- Administrative script requires direct management database access
import { managementDb, getTenantContext } from "@healthai/database"
import { config } from "dotenv"

// Load environment variables
config()

interface ValidationCheck {
  category: string
  check: string
  status: "PASSED" | "FAILED" | "WARNING"
  details: string
  critical: boolean
  recommendation?: string
}

interface ProductionReadinessReport {
  timestamp: string
  environment: string
  overallStatus: "READY" | "NOT_READY" | "READY_WITH_WARNINGS"
  checks: ValidationCheck[]
  summary: {
    totalChecks: number
    passed: number
    failed: number
    warnings: number
    criticalFailures: number
  }
  recommendations: string[]
}

class ProductionReadinessValidator {
  private report: ProductionReadinessReport

  constructor() {
    this.report = {
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || "development",
      overallStatus: "READY",
      checks: [],
      summary: {
        totalChecks: 0,
        passed: 0,
        failed: 0,
        warnings: 0,
        criticalFailures: 0,
      },
      recommendations: [],
    }
  }

  /**
   * Run all production readiness validations
   */
  async validate(): Promise<void> {
    console.log("🔍 Production Readiness Validation")
    console.log("==================================")
    console.log(`Environment: ${this.report.environment}`)
    console.log(`Timestamp: ${this.report.timestamp}`)

    try {
      // Environment and Configuration Checks
      await this.validateEnvironment()
      await this.validateDatabaseConnectivity()
      await this.validateServiceDependencies()

      // Migration Service Checks
      await this.validateMigrationServices()
      await this.validateAuthenticationServices()

      // Data Integrity Checks
      await this.validateDataIntegrity()
      await this.validateTenantConfiguration()

      // Performance and Capacity Checks
      await this.validateSystemCapacity()
      await this.validateBackupSystems()

      // Security Checks
      await this.validateSecurityConfiguration()

      // Generate final assessment
      this.generateFinalAssessment()
      this.printReport()
    } catch (error) {
      console.error("❌ Validation process failed:", error)
      this.addCheck("System", "Validation Process", "FAILED", `Validation failed: ${error}`, true)
      this.generateFinalAssessment()
      this.printReport()
      throw error
    }
  }

  /**
   * Validate environment configuration
   */
  private async validateEnvironment(): Promise<void> {
    console.log("\n🔧 Environment Configuration")
    console.log("============================")

    // Check Node.js environment
    const nodeVersion = process.version
    const majorVersion = parseInt(nodeVersion.slice(1).split(".")[0])

    if (majorVersion >= 18) {
      this.addCheck("Environment", "Node.js Version", "PASSED", `Node.js ${nodeVersion} is supported`, false)
    } else {
      this.addCheck(
        "Environment",
        "Node.js Version",
        "FAILED",
        `Node.js ${nodeVersion} is not supported (requires >= 18)`,
        true
      )
    }

    // Check required environment variables
    const requiredEnvVars = [
      "MANAGEMENT_DATABASE_URL",
      "DATABASE_URL",
      "SESSION_SECRET",
      "NEXTAUTH_SECRET",
      "DATABASE_ENCRYPTION_KEY",
    ]

    const missingVars = requiredEnvVars.filter((varName) => !process.env[varName])

    if (missingVars.length === 0) {
      this.addCheck(
        "Environment",
        "Environment Variables",
        "PASSED",
        "All required environment variables are set",
        true
      )
    } else {
      this.addCheck(
        "Environment",
        "Environment Variables",
        "FAILED",
        `Missing variables: ${missingVars.join(", ")}`,
        true
      )
    }

    // Check production environment
    if (process.env.NODE_ENV === "production") {
      this.addCheck("Environment", "Production Mode", "PASSED", "Running in production mode", false)
    } else {
      this.addCheck(
        "Environment",
        "Production Mode",
        "WARNING",
        `Running in ${process.env.NODE_ENV} mode`,
        false,
        "Set NODE_ENV=production for production deployment"
      )
    }
  }

  /**
   * Validate database connectivity
   */
  private async validateDatabaseConnectivity(): Promise<void> {
    console.log("\n🗄️  Database Connectivity")
    console.log("=========================")

    try {
      // Test management database
      const startTime = Date.now()
      await managementDb.$queryRaw`SELECT 1 as test`
      const responseTime = Date.now() - startTime

      if (responseTime < 1000) {
        this.addCheck("Database", "Management DB Connection", "PASSED", `Connected in ${responseTime}ms`, true)
      } else {
        this.addCheck(
          "Database",
          "Management DB Connection",
          "WARNING",
          `Slow connection: ${responseTime}ms`,
          false,
          "Check database performance"
        )
      }

      // Test tenant database connections
      const tenants = await managementDb.tenant.findMany({
        where: { status: "active" },
        take: 5, // Test first 5 tenants
      })

      let successfulConnections = 0
      let totalTenants = tenants.length

      for (const tenant of tenants) {
        try {
          const { db } = await getTenantContext(tenant.id)
          await db.$queryRaw`SELECT 1 as test`
          successfulConnections++
        } catch (error) {
          console.warn(`⚠️  Failed to connect to tenant ${tenant.id}:`, error)
        }
      }

      if (successfulConnections === totalTenants) {
        this.addCheck(
          "Database",
          "Tenant DB Connections",
          "PASSED",
          `All ${totalTenants} tenant databases accessible`,
          true
        )
      } else {
        this.addCheck(
          "Database",
          "Tenant DB Connections",
          "FAILED",
          `Only ${successfulConnections}/${totalTenants} tenant databases accessible`,
          true
        )
      }
    } catch (error) {
      this.addCheck("Database", "Database Connectivity", "FAILED", `Database connection failed: ${error}`, true)
    }
  }

  /**
   * Validate service dependencies
   */
  private async validateServiceDependencies(): Promise<void> {
    console.log("\n🔗 Service Dependencies")
    console.log("=======================")

    try {
      // Test AuthIdentityService
      await AuthIdentityService.findIdentity("nonexistent@test.com")
      this.addCheck("Services", "AuthIdentityService", "PASSED", "AuthIdentityService is accessible", true)
    } catch (error) {
      if (error instanceof Error && error.message.includes("not found")) {
        this.addCheck("Services", "AuthIdentityService", "PASSED", "AuthIdentityService is accessible", true)
      } else {
        this.addCheck("Services", "AuthIdentityService", "FAILED", `AuthIdentityService error: ${error}`, true)
      }
    }

    try {
      // Test PasswordMigrationService
      const tenants = await PasswordMigrationService.getTenantsNeedingMigration()
      this.addCheck(
        "Services",
        "PasswordMigrationService",
        "PASSED",
        `Migration service accessible, found ${tenants.length} tenants needing migration`,
        true
      )
    } catch (error) {
      this.addCheck("Services", "PasswordMigrationService", "FAILED", `PasswordMigrationService error: ${error}`, true)
    }
  }

  /**
   * Validate migration services
   */
  private async validateMigrationServices(): Promise<void> {
    console.log("\n🔄 Migration Services")
    console.log("=====================")

    try {
      // Check for tenants needing migration
      const tenantsNeedingMigration = await PasswordMigrationService.getTenantsNeedingMigration()

      if (tenantsNeedingMigration.length === 0) {
        this.addCheck("Migration", "Migration Scope", "PASSED", "No tenants require migration", false)
      } else {
        this.addCheck(
          "Migration",
          "Migration Scope",
          "PASSED",
          `${tenantsNeedingMigration.length} tenants require migration`,
          false
        )
      }

      // Validate migration service methods
      const testTenantId = "test-validation-tenant"

      try {
        // Test validation method (should handle non-existent tenant gracefully)
        const validationResult = await PasswordMigrationService.validateMigration(testTenantId)
        this.addCheck("Migration", "Validation Method", "PASSED", "Migration validation method works", false)
      } catch (error) {
        // Expected to fail for non-existent tenant, but should fail gracefully
        if (error instanceof Error && error.message.includes("not found")) {
          this.addCheck(
            "Migration",
            "Validation Method",
            "PASSED",
            "Migration validation method handles errors gracefully",
            false
          )
        } else {
          this.addCheck(
            "Migration",
            "Validation Method",
            "WARNING",
            `Migration validation method error: ${error}`,
            false
          )
        }
      }
    } catch (error) {
      this.addCheck("Migration", "Migration Services", "FAILED", `Migration service validation failed: ${error}`, true)
    }
  }

  /**
   * Validate authentication services
   */
  private async validateAuthenticationServices(): Promise<void> {
    console.log("\n🔐 Authentication Services")
    console.log("==========================")

    try {
      // Check AuthIdentity table structure
      const sampleIdentity = await managementDb.authIdentity.findFirst({
        take: 1,
      })

      if (sampleIdentity) {
        // Validate required fields exist
        const requiredFields = ["id", "email", "passwordHash", "userId", "tenantId", "portal", "role"]
        const missingFields = requiredFields.filter((field) => !(field in sampleIdentity))

        if (missingFields.length === 0) {
          this.addCheck(
            "Authentication",
            "AuthIdentity Schema",
            "PASSED",
            "AuthIdentity table has all required fields",
            true
          )
        } else {
          this.addCheck(
            "Authentication",
            "AuthIdentity Schema",
            "FAILED",
            `Missing fields: ${missingFields.join(", ")}`,
            true
          )
        }
      } else {
        this.addCheck(
          "Authentication",
          "AuthIdentity Schema",
          "WARNING",
          "No AuthIdentity records found for validation",
          false
        )
      }

      // Check for duplicate emails in AuthIdentity
      const duplicateEmails = await managementDb.$queryRaw<Array<{ email: string; count: number }>>`
        SELECT email, COUNT(*) as count 
        FROM "auth_identities" 
        GROUP BY email 
        HAVING COUNT(*) > 1
      `

      if (duplicateEmails.length === 0) {
        this.addCheck(
          "Authentication",
          "Email Uniqueness",
          "PASSED",
          "No duplicate emails in AuthIdentity table",
          false
        )
      } else {
        this.addCheck(
          "Authentication",
          "Email Uniqueness",
          "FAILED",
          `Found ${duplicateEmails.length} duplicate emails`,
          true
        )
      }
    } catch (error) {
      this.addCheck(
        "Authentication",
        "Authentication Services",
        "FAILED",
        `Authentication validation failed: ${error}`,
        true
      )
    }
  }

  /**
   * Validate data integrity
   */
  private async validateDataIntegrity(): Promise<void> {
    console.log("\n🔍 Data Integrity")
    console.log("=================")

    try {
      // Check for orphaned AuthIdentity records
      const orphanedIdentities = await managementDb.$queryRaw<Array<{ count: number }>>`
        SELECT COUNT(*) as count
        FROM "auth_identities" ai
        WHERE ai."tenantId" IS NOT NULL 
        AND NOT EXISTS (
          SELECT 1 FROM "tenants" t WHERE t.id = ai."tenantId"
        )
      `

      const orphanedCount = orphanedIdentities[0]?.count || 0

      if (orphanedCount === 0) {
        this.addCheck(
          "Data Integrity",
          "Orphaned AuthIdentities",
          "PASSED",
          "No orphaned AuthIdentity records found",
          false
        )
      } else {
        this.addCheck(
          "Data Integrity",
          "Orphaned AuthIdentities",
          "WARNING",
          `Found ${orphanedCount} orphaned AuthIdentity records`,
          false,
          "Clean up orphaned records before migration"
        )
      }

      // Check for users with both password and AuthIdentity
      const tenants = await managementDb.tenant.findMany({
        where: { status: "active" },
        take: 3, // Sample check
      })

      let conflictingUsers = 0

      for (const tenant of tenants) {
        try {
          const { db } = await getTenantContext(tenant.id)

          const usersWithPasswords = await db.user.findMany({
            where: {
              tenantId: tenant.id,
              password: { not: null },
            },
            select: { email: true },
          })

          for (const user of usersWithPasswords) {
            const identity = await AuthIdentityService.findIdentity(user.email)
            if (identity) {
              conflictingUsers++
            }
          }
        } catch (error) {
          console.warn(`⚠️  Could not check tenant ${tenant.id} for conflicts:`, error)
        }
      }

      if (conflictingUsers === 0) {
        this.addCheck(
          "Data Integrity",
          "Password Conflicts",
          "PASSED",
          "No users with both password and AuthIdentity found",
          false
        )
      } else {
        this.addCheck(
          "Data Integrity",
          "Password Conflicts",
          "WARNING",
          `Found ${conflictingUsers} users with both password and AuthIdentity`,
          false,
          "Resolve conflicts before migration"
        )
      }
    } catch (error) {
      this.addCheck("Data Integrity", "Data Integrity", "FAILED", `Data integrity check failed: ${error}`, false)
    }
  }

  /**
   * Validate tenant configuration
   */
  private async validateTenantConfiguration(): Promise<void> {
    console.log("\n🏢 Tenant Configuration")
    console.log("=======================")

    try {
      const activeTenants = await managementDb.tenant.count({
        where: { status: "active" },
      })

      this.addCheck("Tenants", "Active Tenants", "PASSED", `Found ${activeTenants} active tenants`, false)

      // Check tenant database URLs
      const tenantsWithoutDb = await managementDb.tenant.count({
        where: {
          status: "active",
          OR: [{ dedicatedDatabaseUrl: null }, { dedicatedDatabaseUrl: "" }],
        },
      })

      if (tenantsWithoutDb === 0) {
        this.addCheck(
          "Tenants",
          "Database Configuration",
          "PASSED",
          "All active tenants have database URLs configured",
          true
        )
      } else {
        this.addCheck(
          "Tenants",
          "Database Configuration",
          "FAILED",
          `${tenantsWithoutDb} tenants missing database URLs`,
          true
        )
      }
    } catch (error) {
      this.addCheck("Tenants", "Tenant Configuration", "FAILED", `Tenant validation failed: ${error}`, true)
    }
  }

  /**
   * Validate system capacity
   */
  private async validateSystemCapacity(): Promise<void> {
    console.log("\n📊 System Capacity")
    console.log("==================")

    // Memory usage check
    const memUsage = process.memoryUsage()
    const heapUsedMB = Math.round(memUsage.heapUsed / 1024 / 1024)
    const heapTotalMB = Math.round(memUsage.heapTotal / 1024 / 1024)

    if (heapUsedMB / heapTotalMB < 0.8) {
      this.addCheck("Capacity", "Memory Usage", "PASSED", `Memory usage: ${heapUsedMB}MB/${heapTotalMB}MB`, false)
    } else {
      this.addCheck(
        "Capacity",
        "Memory Usage",
        "WARNING",
        `High memory usage: ${heapUsedMB}MB/${heapTotalMB}MB`,
        false,
        "Monitor memory usage during migration"
      )
    }

    // Database connection pool check
    try {
      const connectionInfo = await managementDb.$queryRaw<Array<{ count: number }>>`
        SELECT COUNT(*) as count FROM pg_stat_activity WHERE state = 'active'
      `

      const activeConnections = connectionInfo[0]?.count || 0

      if (activeConnections < 50) {
        this.addCheck("Capacity", "Database Connections", "PASSED", `Active connections: ${activeConnections}`, false)
      } else {
        this.addCheck(
          "Capacity",
          "Database Connections",
          "WARNING",
          `High connection count: ${activeConnections}`,
          false,
          "Monitor connection pool during migration"
        )
      }
    } catch (error) {
      this.addCheck("Capacity", "Database Connections", "WARNING", "Could not check database connections", false)
    }
  }

  /**
   * Validate backup systems
   */
  private async validateBackupSystems(): Promise<void> {
    console.log("\n💾 Backup Systems")
    console.log("=================")

    // This is a placeholder - in production, you'd check actual backup systems
    this.addCheck(
      "Backup",
      "Database Backup",
      "WARNING",
      "Backup system validation not implemented",
      false,
      "Ensure database backups are configured and tested"
    )
    this.addCheck(
      "Backup",
      "Application Backup",
      "WARNING",
      "Application backup validation not implemented",
      false,
      "Ensure application state can be restored"
    )
  }

  /**
   * Validate security configuration
   */
  private async validateSecurityConfiguration(): Promise<void> {
    console.log("\n🔒 Security Configuration")
    console.log("=========================")

    // Check encryption key
    const encryptionKey = process.env.DATABASE_ENCRYPTION_KEY
    if (encryptionKey && encryptionKey.length >= 32) {
      this.addCheck("Security", "Encryption Key", "PASSED", "Database encryption key is configured", true)
    } else {
      this.addCheck("Security", "Encryption Key", "FAILED", "Database encryption key is missing or too short", true)
    }

    // Check session secret
    const sessionSecret = process.env.SESSION_SECRET
    if (sessionSecret && sessionSecret.length >= 32) {
      this.addCheck("Security", "Session Secret", "PASSED", "Session secret is configured", true)
    } else {
      this.addCheck("Security", "Session Secret", "FAILED", "Session secret is missing or too short", true)
    }

    // Check NextAuth secret
    const nextAuthSecret = process.env.NEXTAUTH_SECRET
    if (nextAuthSecret && nextAuthSecret.length >= 32) {
      this.addCheck("Security", "NextAuth Secret", "PASSED", "NextAuth secret is configured", true)
    } else {
      this.addCheck("Security", "NextAuth Secret", "FAILED", "NextAuth secret is missing or too short", true)
    }
  }

  /**
   * Add a validation check result
   */
  private addCheck(
    category: string,
    check: string,
    status: "PASSED" | "FAILED" | "WARNING",
    details: string,
    critical: boolean,
    recommendation?: string
  ): void {
    const checkResult: ValidationCheck = {
      category,
      check,
      status,
      details,
      critical,
      recommendation,
    }

    this.report.checks.push(checkResult)

    const icon = status === "PASSED" ? "✅" : status === "WARNING" ? "⚠️" : "❌"
    console.log(`${icon} ${check}: ${details}`)

    if (recommendation) {
      console.log(`   💡 ${recommendation}`)
    }
  }

  /**
   * Generate final assessment
   */
  private generateFinalAssessment(): void {
    this.report.summary.totalChecks = this.report.checks.length
    this.report.summary.passed = this.report.checks.filter((c) => c.status === "PASSED").length
    this.report.summary.failed = this.report.checks.filter((c) => c.status === "FAILED").length
    this.report.summary.warnings = this.report.checks.filter((c) => c.status === "WARNING").length
    this.report.summary.criticalFailures = this.report.checks.filter((c) => c.status === "FAILED" && c.critical).length

    // Determine overall status
    if (this.report.summary.criticalFailures > 0) {
      this.report.overallStatus = "NOT_READY"
    } else if (this.report.summary.failed > 0 || this.report.summary.warnings > 0) {
      this.report.overallStatus = "READY_WITH_WARNINGS"
    } else {
      this.report.overallStatus = "READY"
    }

    // Generate recommendations
    this.generateRecommendations()
  }

  /**
   * Generate recommendations
   */
  private generateRecommendations(): void {
    const { overallStatus, summary, checks } = this.report

    if (overallStatus === "NOT_READY") {
      this.report.recommendations.push("❌ System is NOT READY for production migration")
      this.report.recommendations.push("Resolve all critical failures before proceeding")
    } else if (overallStatus === "READY_WITH_WARNINGS") {
      this.report.recommendations.push("⚠️  System is READY WITH WARNINGS for production migration")
      this.report.recommendations.push("Address warnings to ensure smooth migration")
    } else {
      this.report.recommendations.push("✅ System is READY for production migration")
    }

    // Add specific recommendations from failed checks
    const failedChecks = checks.filter((c) => c.status === "FAILED" && c.recommendation)
    failedChecks.forEach((check) => {
      if (check.recommendation) {
        this.report.recommendations.push(`🔧 ${check.check}: ${check.recommendation}`)
      }
    })

    // Add general recommendations
    if (summary.warnings > 0) {
      this.report.recommendations.push("Monitor system closely during migration")
    }

    this.report.recommendations.push("Ensure backup and rollback procedures are tested")
    this.report.recommendations.push("Have support team on standby during migration")
  }

  /**
   * Print validation report
   */
  private printReport(): void {
    console.log("\n🎯 PRODUCTION READINESS ASSESSMENT")
    console.log("==================================")
    console.log(`Overall Status: ${this.report.overallStatus}`)
    console.log(`Total Checks: ${this.report.summary.totalChecks}`)
    console.log(`Passed: ${this.report.summary.passed}`)
    console.log(`Failed: ${this.report.summary.failed}`)
    console.log(`Warnings: ${this.report.summary.warnings}`)
    console.log(`Critical Failures: ${this.report.summary.criticalFailures}`)

    if (this.report.recommendations.length > 0) {
      console.log("\n💡 Recommendations:")
      this.report.recommendations.forEach((rec) => console.log(`   ${rec}`))
    }

    // Save detailed report
    const reportPath = `production-readiness-report-${Date.now()}.json`
    require("fs").writeFileSync(reportPath, JSON.stringify(this.report, null, 2))
    console.log(`\n📄 Detailed report saved to: ${reportPath}`)
  }
}

/**
 * Main execution
 */
async function main() {
  const validator = new ProductionReadinessValidator()

  try {
    await validator.validate()
    process.exit(0)
  } catch (error) {
    console.error("❌ Production readiness validation failed:", error)
    process.exit(1)
  }
}

// Execute if run directly
if (require.main === module) {
  main().catch(console.error)
}

export { ProductionReadinessValidator }
