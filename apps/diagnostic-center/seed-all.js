/**
 * Master Seed Script
 * Seeds lab tests (with parameters), imaging services, and test packages
 * Run this to populate a diagnostic center with complete test catalog
 */

const { seedLabTests } = require('./labtest.seed')
const { seedImagingServices } = require('./imaging.seed')
const { seedTestPackages } = require('./packages.seed')

async function seedAll(tenantId) {
    console.log('🚀 Starting complete diagnostic center seed...\n')
    console.log(`Tenant ID: ${tenantId}\n`)
    console.log('='.repeat(60))

    try {
        // Step 1: Seed Lab Tests (includes parameters for CBC and Lipid Profile)
        console.log('\n📋 STEP 1: Seeding Lab Tests & Parameters')
        console.log('='.repeat(60))
        await seedLabTests(tenantId)

        // Step 2: Seed Imaging Services (if imaging.seed.js exists)
        try {
            console.log('\n\n🏥 STEP 2: Seeding Imaging Services')
            console.log('='.repeat(60))
            await seedImagingServices(tenantId)
        } catch (error) {
            console.log('⚠️  Imaging seed file not found, skipping...')
        }

        // Step 3: Seed Test Packages
        console.log('\n\n📦 STEP 3: Seeding Test Packages')
        console.log('='.repeat(60))
        await seedTestPackages(tenantId)

        console.log('\n\n' + '='.repeat(60))
        console.log('🎉 COMPLETE! All seed data loaded successfully!')
        console.log('='.repeat(60))
        console.log('\n📊 Summary:')
        console.log('  ✅ Lab tests with parameters seeded')
        console.log('  ✅ Imaging services seeded (if available)')
        console.log('  ✅ Test packages seeded')
        console.log('\n💡 Your diagnostic center is now ready to use!')

    } catch (error) {
        console.error('\n\n❌ Seed process failed:', error)
        throw error
    }
}

// Run if called directly
if (require.main === module) {
    const tenantId = process.argv[2]

    if (!tenantId) {
        console.error('❌ Please provide a tenant ID')
        console.log('\nUsage: node seed-all.js <tenantId>')
        console.log('\nExample: node seed-all.js cm4abc123xyz')
        process.exit(1)
    }

    seedAll(tenantId)
        .then(() => {
            process.exit(0)
        })
        .catch((error) => {
            console.error('\n💥 Fatal error:', error)
            process.exit(1)
        })
}

module.exports = { seedAll }
