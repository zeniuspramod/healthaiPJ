import { managementDb } from '@healthai/database'
import bcrypt from 'bcryptjs'

const prisma = managementDb

async function main() {
  console.log('🌱 Starting database seed...')

  // ============================================
  // 1. CREATE SUPER ADMIN USER
  // ============================================
  console.log('👤 Creating Super Admin user...')
  const hashedPassword = await bcrypt.hash('superadmin123', 10)

  const superAdmin = await prisma.superAdmin.upsert({
    where: { email: 'superadmin@healthai.com' },
    update: {},
    create: {
      email: 'superadmin@healthai.com',
      firstName: 'Super',
      lastName: 'Admin',
      // password removed
      isActive: true,
    },
  })

  // Create generic AuthIdentity for logging in
  await prisma.authIdentity.upsert({
    where: { email: 'superadmin@healthai.com' },
    update: {
      passwordHash: hashedPassword,
    },
    create: {
      email: 'superadmin@healthai.com',
      userId: superAdmin.id,
      role: 'super_admin',
      portal: 'super_admin',
      tenantId: null,
      passwordHash: hashedPassword,
      isActive: true,
      isEmailVerified: true
    }
  })

  console.log('✅ Super Admin created:', superAdmin.email)

  // ============================================
  // 2. CREATE SPECIALTIES
  // ============================================
  console.log('\n🏥 Creating Specialties...')
  const specialties = [
    { name: 'Cardiology', description: 'Heart and cardiovascular system' },
    { name: 'Neurology', description: 'Brain and nervous system' },
    { name: 'Orthopedics', description: 'Bones, joints, and muscles' },
    { name: 'Pediatrics', description: 'Children and adolescents' },
    { name: 'Dermatology', description: 'Skin, hair, and nails' },
    { name: 'Oncology', description: 'Cancer treatment' },
    { name: 'Radiology', description: 'Medical imaging' },
    { name: 'Psychiatry', description: 'Mental health' },
    { name: 'General Practice', description: 'Primary care' },
    { name: 'Emergency Medicine', description: 'Emergency care' },
  ]

  for (const specialty of specialties) {
    await prisma.specialty.upsert({
      where: { name: specialty.name },
      update: {},
      create: {
        name: specialty.name,
        description: specialty.description,
        isActive: true,
      },
    })
  }
  console.log(`✅ Created ${specialties.length} specialties`)

  // ============================================
  // 3. CREATE SUBSCRIPTION PLANS
  // ============================================
  console.log('\n💳 Creating Subscription Plans...')
  const subscriptionPlans = [
    {
      name: 'Basic Plan',
      description: 'Essential features for small practices',
      planType: 'basic',
      price: 99.0,
      billingCycle: 'monthly',
      currency: 'USD',
      features: [
        'Up to 10 users',
        'Basic patient management',
        'Appointment scheduling',
        'Email support',
      ],
      isActive: true,
    },
    {
      name: 'Professional Plan',
      description: 'Advanced features for growing practices',
      planType: 'professional',
      price: 299.0,
      billingCycle: 'monthly',
      currency: 'USD',
      features: [
        'Up to 50 users',
        'Advanced patient management',
        'Appointment scheduling',
        'Inpatient module',
        'Pharmacy module',
        'Priority support',
      ],
      isActive: true,
    },
    {
      name: 'Enterprise Plan',
      description: 'Full features for large organizations',
      planType: 'enterprise',
      price: 999.0,
      billingCycle: 'monthly',
      currency: 'USD',
      features: [
        'Unlimited users',
        'All modules included',
        'Custom integrations',
        'Dedicated support',
        'SLA guarantee',
      ],
      isActive: true,
    },
    {
      name: 'Trial Plan',
      description: '30-day trial with full features',
      planType: 'free',
      price: 0.0,
      billingCycle: 'monthly',
      currency: 'USD',
      features: [
        'Up to 5 users',
        'All features included',
        '30-day duration',
      ],
      isActive: true,
    },
  ]

  for (const plan of subscriptionPlans) {
    await prisma.subscriptionPlan.upsert({
      where: { name: plan.name },
      update: {},
      create: plan,
    })
  }
  console.log(`✅ Created ${subscriptionPlans.length} subscription plans`)

  // ============================================
  // 4. CREATE LICENSE TYPES
  // ============================================
  console.log('\n🔑 Creating License Types...')
  const licenseTypes = [
    {
      key: 'ehr_access',
      name: 'EHR Access',
      description: 'Electronic Health Records access',
      category: 'core',
      hasQuantity: true,
      isActive: true,
    },
    {
      key: 'billing_module',
      name: 'Billing Module',
      description: 'Billing and claims management',
      category: 'module',
      hasQuantity: false,
      isActive: true,
    },
    {
      key: 'analytics_dashboard',
      name: 'Analytics Dashboard',
      description: 'Advanced analytics and reporting',
      category: 'module',
      hasQuantity: false,
      isActive: true,
    },
    {
      key: 'telemedicine',
      name: 'Telemedicine',
      description: 'Virtual consultation platform',
      category: 'module',
      hasQuantity: true,
      isActive: true,
    },
    {
      key: 'lab_integration',
      name: 'Lab Integration',
      description: 'Laboratory system integration',
      category: 'integration',
      hasQuantity: false,
      isActive: true,
    },
    {
      key: 'pharmacy_integration',
      name: 'Pharmacy Integration',
      description: 'Pharmacy system integration',
      category: 'integration',
      hasQuantity: false,
      isActive: true,
    },
  ]

  for (const licenseType of licenseTypes) {
    await prisma.licenseType.upsert({
      where: { key: licenseType.key },
      update: {},
      create: licenseType,
    })
  }
  console.log(`✅ Created ${licenseTypes.length} license types`)

  // ============================================
  // 5. CREATE INTEGRATION TEMPLATES
  // ============================================
  console.log('\n🔌 Creating Integration Templates...')
  const integrationTemplates = [
    {
      name: 'LabCorp Integration',
      provider: 'LabCorp',
      category: 'laboratory',
      description: 'Connect to LabCorp laboratory services',
      configSchema: {
        apiKey: { type: 'string', required: true },
        apiSecret: { type: 'string', required: true },
        environment: { type: 'enum', values: ['sandbox', 'production'] },
      },
      createdBy: superAdmin.id,
    },
    {
      name: 'Quest Diagnostics',
      provider: 'Quest',
      category: 'laboratory',
      description: 'Connect to Quest Diagnostics',
      configSchema: {
        clientId: { type: 'string', required: true },
        clientSecret: { type: 'string', required: true },
      },
      createdBy: superAdmin.id,
    },
    {
      name: 'CVS Pharmacy',
      provider: 'CVS',
      category: 'pharmacy',
      description: 'Connect to CVS pharmacy network',
      configSchema: {
        storeId: { type: 'string', required: true },
        apiToken: { type: 'string', required: true },
      },
      createdBy: superAdmin.id,
    },
    {
      name: 'Stripe Payments',
      provider: 'Stripe',
      category: 'payment',
      description: 'Process payments via Stripe',
      configSchema: {
        publishableKey: { type: 'string', required: true },
        secretKey: { type: 'string', required: true },
      },
      createdBy: superAdmin.id,
    },
    {
      name: 'Twilio SMS',
      provider: 'Twilio',
      category: 'communication',
      description: 'Send SMS notifications via Twilio',
      configSchema: {
        accountSid: { type: 'string', required: true },
        authToken: { type: 'string', required: true },
        phoneNumber: { type: 'string', required: true },
      },
      createdBy: superAdmin.id,
    },
  ]

  for (const template of integrationTemplates) {
    await prisma.integrationTemplate.upsert({
      where: {
        provider_name: {
          provider: template.provider,
          name: template.name
        }
      },
      update: {},
      create: template,
    })
  }
  console.log(`✅ Created ${integrationTemplates.length} integration templates`)

  console.log('\n✨ Database seeding completed successfully!')
  console.log('\n📋 Summary:')
  console.log(`   - Super Admin: superadmin@healthai.com / superadmin123`)
  console.log(`   - Specialties: ${specialties.length}`)
  console.log(`   - Subscription Plans: ${subscriptionPlans.length}`)
  console.log(`   - License Types: ${licenseTypes.length}`)
  console.log(`   - Integration Templates: ${integrationTemplates.length}`)
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
