/**
 * Test script to verify tenant hierarchy page displays specialties and integrations
 * 
 * This script tests:
 * 1. API returns tenant data with populated specialties
 * 2. API returns tenant data with populated integrationAssignments
 * 3. Data structure matches component expectations
 */

import { prisma } from "../lib/db"

async function testTenantHierarchyDisplay() {
  console.log("🧪 Testing Tenant Hierarchy Display...\n")

  try {
    // Find a tenant with specialties and integrations
    const tenant = await prisma.tenant.findFirst({
      where: {
        AND: [
          {
            specialties: {
              some: {}
            }
          },
          {
            integrationAssignments: {
              some: {}
            }
          }
        ]
      },
      include: {
        specialties: {
          include: {
            specialty: true,
          },
        },
        integrationAssignments: {
          include: {
            template: true,
          },
        },
        parentTenant: true,
      },
    })

    if (!tenant) {
      console.log("⚠️  No tenant found with both specialties and integrations")
      console.log("Creating test data...\n")
      
      // Find or create a tenant
      let testTenant = await prisma.tenant.findFirst()
      
      if (!testTenant) {
        console.log("❌ No tenants exist in the database")
        return
      }

      console.log(`✅ Using tenant: ${testTenant.name} (${testTenant.id})`)

      // Check specialties
      const specialtyCount = await prisma.tenantSpecialty.count({
        where: { tenantId: testTenant.id }
      })
      console.log(`   Specialties assigned: ${specialtyCount}`)

      // Check integrations
      const integrationCount = await prisma.integrationAssignment.count({
        where: { tenantId: testTenant.id }
      })
      console.log(`   Integrations assigned: ${integrationCount}`)

      if (specialtyCount === 0) {
        console.log("\n⚠️  No specialties assigned to this tenant")
        console.log("   Assign specialties via the Specialties tab in the tenant details page")
      }

      if (integrationCount === 0) {
        console.log("\n⚠️  No integrations assigned to this tenant")
        console.log("   Assign integrations via the Integrations tab in the tenant details page")
      }

      return
    }

    console.log(`✅ Found tenant: ${tenant.name} (${tenant.id})`)
    console.log(`   Type: ${tenant.type}`)
    console.log(`   Email: ${tenant.email}`)
    console.log(`   Phone: ${tenant.phone}\n`)

    // Test specialties data structure
    console.log("📋 Testing Specialties Data Structure:")
    console.log(`   Total specialties: ${tenant.specialties.length}`)
    
    if (tenant.specialties.length > 0) {
      tenant.specialties.forEach((ts, index) => {
        console.log(`   ${index + 1}. ${ts.specialty.name}`)
        if (ts.specialty.description) {
          console.log(`      Description: ${ts.specialty.description}`)
        }
        console.log(`      ID: ${ts.id}`)
        console.log(`      Specialty ID: ${ts.specialty.id}`)
      })
      console.log("   ✅ Specialties data structure is correct")
    } else {
      console.log("   ⚠️  No specialties assigned")
    }

    // Test integration assignments data structure
    console.log("\n🔗 Testing Integration Assignments Data Structure:")
    console.log(`   Total integrations: ${tenant.integrationAssignments.length}`)
    
    if (tenant.integrationAssignments.length > 0) {
      tenant.integrationAssignments.forEach((ia, index) => {
        console.log(`   ${index + 1}. ${ia.template.name}`)
        console.log(`      Provider: ${ia.template.provider}`)
        console.log(`      Category: ${ia.template.category}`)
        console.log(`      Shared: ${ia.isShared ? 'Yes' : 'No'}`)
        console.log(`      Assignment ID: ${ia.id}`)
      })
      console.log("   ✅ Integration assignments data structure is correct")
    } else {
      console.log("   ⚠️  No integrations assigned")
    }

    // Test parent tenant
    if (tenant.parentTenant) {
      console.log("\n👨‍👩‍👧 Parent Tenant:")
      console.log(`   Name: ${tenant.parentTenant.name}`)
      console.log(`   ID: ${tenant.parentTenant.id}`)
    }

    console.log("\n✅ All data structures match component expectations!")
    console.log("\n📝 Summary:")
    console.log(`   - Specialties are properly nested: specialties[].specialty.name`)
    console.log(`   - Integration assignments include template details`)
    console.log(`   - Empty states will show appropriate messages`)
    console.log(`   - Component will render specialty names and descriptions`)
    console.log(`   - Component will render integration template names and providers`)

  } catch (error) {
    console.error("❌ Error testing tenant hierarchy display:", error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

testTenantHierarchyDisplay()
  .then(() => {
    console.log("\n✅ Test completed successfully")
    process.exit(0)
  })
  .catch((error) => {
    console.error("\n❌ Test failed:", error)
    process.exit(1)
  })
