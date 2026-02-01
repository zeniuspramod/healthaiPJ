import prisma from "../lib/db"
// eslint-disable-next-line no-restricted-imports -- Seed script requires direct management database access
import { managementDb } from "@healthai/database"

const departments = [
  {
    name: "Emergency",
    head: "Dr. Sarah Johnson",
    phone: "+1-555-0101",
    email: "emergency@hospital.com",
    location: "Ground Floor, Wing A",
  },
  {
    name: "Cardiology",
    head: "Dr. Michael Chen",
    phone: "+1-555-0102",
    email: "cardiology@hospital.com",
    location: "2nd Floor, Wing B",
  },
  {
    name: "Neurology",
    head: "Dr. Emily Rodriguez",
    phone: "+1-555-0103",
    email: "neurology@hospital.com",
    location: "3rd Floor, Wing C",
  },
  {
    name: "Pediatrics",
    head: "Dr. David Kim",
    phone: "+1-555-0104",
    email: "pediatrics@hospital.com",
    location: "1st Floor, Wing D",
  },
  {
    name: "Orthopedics",
    head: "Dr. Lisa Thompson",
    phone: "+1-555-0105",
    email: "orthopedics@hospital.com",
    location: "2nd Floor, Wing A",
  },
  {
    name: "Surgery",
    head: "Dr. Robert Wilson",
    phone: "+1-555-0106",
    email: "surgery@hospital.com",
    location: "4th Floor, Wing B",
  },
  {
    name: "Radiology",
    head: "Dr. Jennifer Lee",
    phone: "+1-555-0107",
    email: "radiology@hospital.com",
    location: "Basement, Wing A",
  },
  {
    name: "Laboratory",
    head: "Dr. Mark Davis",
    phone: "+1-555-0108",
    email: "laboratory@hospital.com",
    location: "Basement, Wing B",
  },
  {
    name: "Pharmacy",
    head: "Dr. Amanda Brown",
    phone: "+1-555-0109",
    email: "pharmacy@hospital.com",
    location: "Ground Floor, Wing C",
  },
  {
    name: "Nursing",
    head: "Ms. Patricia Miller",
    phone: "+1-555-0110",
    email: "nursing@hospital.com",
    location: "All Floors",
  },
  {
    name: "Administration",
    head: "Mr. James Anderson",
    phone: "+1-555-0111",
    email: "admin@hospital.com",
    location: "1st Floor, Wing A",
  },
]

async function seedDepartments() {
  try {
    console.log("🌱 Seeding departments...")

    // Get all tenants to seed departments for each
    const tenants = await managementDb.tenant.findMany({
      select: { id: true, name: true },
    })

    if (tenants.length === 0) {
      console.log("❌ No tenants found. Please create a tenant first.")
      return
    }

    for (const tenant of tenants) {
      console.log(`Seeding departments for tenant: ${tenant.name} (${tenant.id})`)

      for (const dept of departments) {
        // Check if department already exists
        const existing = await prisma.department.findFirst({
          where: {
            tenantId: tenant.id,
            name: dept.name,
          },
        })

        if (!existing) {
          await prisma.department.create({
            data: {
              ...dept,
              tenantId: tenant.id,
            },
          })
          console.log(`  ✅ Created department: ${dept.name}`)
        } else {
          console.log(`  ⏭️  Department already exists: ${dept.name}`)
        }
      }
    }

    console.log("🎉 Department seeding completed!")
  } catch (error) {
    console.error("❌ Error seeding departments:", error)
  } finally {
    await prisma.$disconnect()
    await managementDb.$disconnect()
  }
}

seedDepartments()
