/**
 * Test Packages Seed Data
 * Common health checkup packages combining multiple tests
 * Based on standard diagnostic center offerings in India
 */

const { PrismaClient } = require('../../packages/database/src/generated/diagnostic-client')

const TEST_PACKAGES = [
    {
        code: 'BASIC_HEALTH',
        name: 'Basic Health Checkup',
        description: 'Essential health screening package for routine checkup',
        category: 'Health Checkup',
        mrp: 1500,
        discountPercent: 20,
        isCorporate: false,
        tests: ['CBC', 'FBS', 'LIPID', 'LFT', 'KFT', 'TSH', 'URINE_R']
    },
    {
        code: 'COMPREHENSIVE_HEALTH',
        name: 'Comprehensive Health Checkup',
        description: 'Complete health screening with all major parameters',
        category: 'Health Checkup',
        mrp: 3500,
        discountPercent: 25,
        isCorporate: false,
        tests: ['CBC', 'ESR', 'FBS', 'PPBS', 'HBA1C', 'LIPID', 'LFT', 'KFT', 'TSH', 'T3', 'T4', 'URINE_R', 'VITAMIN_D', 'VITAMIN_B12']
    },
    {
        code: 'DIABETES_PROFILE',
        name: 'Diabetes Screening Profile',
        description: 'Complete diabetes monitoring package',
        category: 'Diabetes',
        mrp: 1200,
        discountPercent: 15,
        isCorporate: false,
        tests: ['FBS', 'PPBS', 'HBA1C', 'LIPID', 'KFT']
    },
    {
        code: 'THYROID_PROFILE',
        name: 'Thyroid Function Profile',
        description: 'Complete thyroid function assessment',
        category: 'Thyroid',
        mrp: 1000,
        discountPercent: 10,
        isCorporate: false,
        tests: ['TSH', 'T3', 'T4']
    },
    {
        code: 'CARDIAC_PROFILE',
        name: 'Cardiac Risk Assessment',
        description: 'Heart health screening package',
        category: 'Cardiac',
        mrp: 1800,
        discountPercent: 20,
        isCorporate: false,
        tests: ['LIPID', 'TROPONIN_I', 'CRP', 'FBS', 'HBA1C']
    },
    {
        code: 'LIVER_PROFILE',
        name: 'Liver Function Profile',
        description: 'Comprehensive liver health assessment',
        category: 'Liver',
        mrp: 1200,
        discountPercent: 15,
        isCorporate: false,
        tests: ['LFT', 'HBSAG', 'HCV']
    },
    {
        code: 'KIDNEY_PROFILE',
        name: 'Kidney Function Profile',
        description: 'Complete kidney health screening',
        category: 'Renal',
        mrp: 900,
        discountPercent: 10,
        isCorporate: false,
        tests: ['KFT', 'ELECTROLYTES', 'CALCIUM', 'URINE_R']
    },
    {
        code: 'ANEMIA_PROFILE',
        name: 'Anemia Screening Profile',
        description: 'Complete anemia investigation package',
        category: 'Hematology',
        mrp: 1500,
        discountPercent: 15,
        isCorporate: false,
        tests: ['CBC', 'IRON', 'FERRITIN', 'VITAMIN_B12']
    },
    {
        code: 'FEVER_PROFILE',
        name: 'Fever Investigation Profile',
        description: 'Common fever screening tests',
        category: 'Infectious Disease',
        mrp: 1800,
        discountPercent: 20,
        isCorporate: false,
        tests: ['CBC', 'ESR', 'WIDAL', 'DENGUE_NS1', 'DENGUE_IGM', 'MALARIA_ANTIGEN', 'URINE_R']
    },
    {
        code: 'WOMEN_WELLNESS',
        name: 'Women Wellness Package',
        description: 'Comprehensive health checkup for women',
        category: 'Health Checkup',
        mrp: 3000,
        discountPercent: 25,
        isCorporate: false,
        tests: ['CBC', 'FBS', 'LIPID', 'TSH', 'VITAMIN_D', 'VITAMIN_B12', 'CALCIUM', 'IRON', 'FERRITIN']
    },
    {
        code: 'MEN_WELLNESS',
        name: 'Men Wellness Package',
        description: 'Comprehensive health checkup for men',
        category: 'Health Checkup',
        mrp: 3200,
        discountPercent: 25,
        isCorporate: false,
        tests: ['CBC', 'FBS', 'LIPID', 'LFT', 'KFT', 'TSH', 'VITAMIN_D', 'PSA']
    },
    {
        code: 'SENIOR_CITIZEN',
        name: 'Senior Citizen Health Checkup',
        description: 'Comprehensive package for elderly care',
        category: 'Health Checkup',
        mrp: 4000,
        discountPercent: 30,
        isCorporate: false,
        tests: ['CBC', 'ESR', 'FBS', 'HBA1C', 'LIPID', 'LFT', 'KFT', 'TSH', 'VITAMIN_D', 'VITAMIN_B12', 'CALCIUM', 'URINE_R']
    },
    {
        code: 'PRE_EMPLOYMENT',
        name: 'Pre-Employment Checkup',
        description: 'Standard pre-employment medical screening',
        category: 'Corporate',
        mrp: 1200,
        discountPercent: 20,
        isCorporate: true,
        tests: ['CBC', 'FBS', 'HIV', 'HBSAG', 'URINE_R']
    },
    {
        code: 'EXECUTIVE_HEALTH',
        name: 'Executive Health Checkup',
        description: 'Premium comprehensive health screening for executives',
        category: 'Corporate',
        mrp: 5000,
        discountPercent: 30,
        isCorporate: true,
        tests: ['CBC', 'ESR', 'FBS', 'PPBS', 'HBA1C', 'LIPID', 'LFT', 'KFT', 'TSH', 'T3', 'T4', 'VITAMIN_D', 'VITAMIN_B12', 'CALCIUM', 'URINE_R', 'TROPONIN_I', 'CRP']
    },
    {
        code: 'ALLERGY_PROFILE',
        name: 'Allergy Screening Profile',
        description: 'Basic allergy investigation',
        category: 'Allergy',
        mrp: 1500,
        discountPercent: 15,
        isCorporate: false,
        tests: ['CBC', 'IGE_TOTAL']
    }
]

async function seedTestPackages(tenantId) {
    console.log(`🌱 Seeding test packages for tenant: ${tenantId}`)

    const prisma = new PrismaClient()

    try {
        for (const pkg of TEST_PACKAGES) {
            const testCodes = pkg.tests
            delete pkg.tests

            // Find all tests by code
            const tests = await prisma.labTest.findMany({
                where: {
                    code: { in: testCodes },
                    tenantId
                }
            })

            if (tests.length === 0) {
                console.log(`⚠️  No tests found for package ${pkg.code}, skipping...`)
                continue
            }

            // Calculate pricing
            const individualPrice = tests.reduce((sum, test) => sum + test.mrp, 0)
            const discountedPrice = individualPrice * (1 - pkg.discountPercent / 100)
            const b2bPrice = individualPrice * 0.7 // 30% discount for B2B

            // Create or update package
            const createdPackage = await prisma.testPackage.upsert({
                where: { code: pkg.code },
                update: {
                    ...pkg,
                    individualPrice,
                    discountedPrice,
                    b2bPrice,
                    tenantId
                },
                create: {
                    ...pkg,
                    individualPrice,
                    discountedPrice,
                    b2bPrice,
                    tenantId
                }
            })

            // Delete existing package items
            await prisma.testPackageItem.deleteMany({
                where: { packageId: createdPackage.id }
            })

            // Create package items
            for (const test of tests) {
                await prisma.testPackageItem.create({
                    data: {
                        packageId: createdPackage.id,
                        testId: test.id
                    }
                })
            }

            console.log(`✅ ${pkg.code} - ${pkg.name} (${tests.length} tests, ₹${Math.round(discountedPrice)})`)
        }

        console.log(`\n🎉 Successfully seeded ${TEST_PACKAGES.length} test packages!`)
    } catch (error) {
        console.error('❌ Error seeding packages:', error)
        throw error
    } finally {
        await prisma.$disconnect()
    }
}

// Export for use in scripts
module.exports = { seedTestPackages, TEST_PACKAGES }

// Run if called directly
if (require.main === module) {
    const tenantId = process.argv[2]

    if (!tenantId) {
        console.error('❌ Please provide a tenant ID')
        console.log('Usage: node packages.seed.js <tenantId>')
        process.exit(1)
    }

    seedTestPackages(tenantId)
        .then(() => {
            console.log('\n✨ Seed completed successfully')
            process.exit(0)
        })
        .catch((error) => {
            console.error('\n💥 Seed failed:', error)
            process.exit(1)
        })
}
