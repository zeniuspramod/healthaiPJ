"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const management_client_1 = require("../packages/database/src/generated/management-client");
const prisma = new management_client_1.PrismaClient();
async function main() {
    console.log('Starting Subscription Data Migration...');
    const plans = await prisma.subscriptionPlan.findMany({
        include: {
            pricing: true,
            licenseTypes: {
                include: {
                    licenseType: true
                }
            }
        }
    });
    console.log(`Found ${plans.length} plans to migrate.`);
    for (const plan of plans) {
        console.log(`Processing plan: ${plan.name} (${plan.id})`);
        // 1. Migrate Pricing
        if (plan.price !== null && plan.price !== undefined) {
            console.log(`  - Migrating Price: ${plan.currency} ${plan.price}`);
            const existingPricing = await prisma.subscriptionPlanPricing.findFirst({
                where: {
                    planId: plan.id,
                    countryCode: null, // Global
                    currency: plan.currency || 'USD'
                }
            });
            if (!existingPricing) {
                await prisma.subscriptionPlanPricing.create({
                    data: {
                        planId: plan.id,
                        price: plan.price,
                        currency: plan.currency || 'USD',
                        countryCode: null // Global
                    }
                });
                console.log('    -> Created Global Pricing');
            }
            else {
                console.log('    -> Global Pricing already exists, skipping.');
            }
        }
        // 2. Migrate Included Modules (JSON -> LicenseType)
        if (plan.includedModules && Array.isArray(plan.includedModules)) {
            const modules = plan.includedModules;
            console.log(`  - Migrating ${modules.length} Modules: ${modules.join(', ')}`);
            for (const moduleKey of modules) {
                const licenseKey = `module_${moduleKey.toLowerCase().replace(/\s+/g, '_')}`;
                // Ensure LicenseType exists
                let licenseType = await prisma.licenseType.findUnique({ where: { key: licenseKey } });
                if (!licenseType) {
                    licenseType = await prisma.licenseType.create({
                        data: {
                            key: licenseKey,
                            name: `${moduleKey.charAt(0).toUpperCase() + moduleKey.slice(1)} Module`,
                            category: 'module',
                            hasQuantity: false
                        }
                    });
                    console.log(`    -> Created LicenseType: ${licenseKey}`);
                }
                // Link to Plan
                await prisma.subscriptionPlanLicense.upsert({
                    where: {
                        planId_licenseTypeId: {
                            planId: plan.id,
                            licenseTypeId: licenseType.id
                        }
                    },
                    create: {
                        planId: plan.id,
                        licenseTypeId: licenseType.id,
                        quantity: 1
                    },
                    update: {}
                });
            }
        }
        // 3. Migrate Feature Flags (JSON -> LicenseType)
        if (plan.featureFlags && typeof plan.featureFlags === 'object') {
            const flags = plan.featureFlags;
            const activeFlags = Object.entries(flags).filter(([_, enabled]) => enabled).map(([key]) => key);
            console.log(`  - Migrating ${activeFlags.length} Feature Flags: ${activeFlags.join(', ')}`);
            for (const flagKey of activeFlags) {
                const licenseKey = `feature_${flagKey.toLowerCase()}`;
                // Ensure LicenseType exists
                let licenseType = await prisma.licenseType.findUnique({ where: { key: licenseKey } });
                if (!licenseType) {
                    licenseType = await prisma.licenseType.create({
                        data: {
                            key: licenseKey,
                            name: flagKey.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
                            category: 'feature',
                            hasQuantity: false
                        }
                    });
                    console.log(`    -> Created LicenseType: ${licenseKey}`);
                }
                // Link to Plan
                await prisma.subscriptionPlanLicense.upsert({
                    where: {
                        planId_licenseTypeId: {
                            planId: plan.id,
                            licenseTypeId: licenseType.id
                        }
                    },
                    create: {
                        planId: plan.id,
                        licenseTypeId: licenseType.id,
                        quantity: 1
                    },
                    update: {}
                });
            }
        }
    }
    console.log('Migration completed successfully.');
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
