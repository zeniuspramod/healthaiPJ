/**
 * Imaging Services Seed Data
 * Comprehensive list of common diagnostic imaging services
 * Based on standard diagnostic center offerings in India
 */

const { PrismaClient } = require('../../packages/database/src/generated/diagnostic-client')

const IMAGING_SERVICES = [
    // ==================== ULTRASOUND / SONOGRAPHY ====================
    {
        code: 'USG_ABDOMEN',
        name: 'Ultrasound Abdomen (Complete)',
        category: 'sonography',
        subCategory: 'abdominal',
        mrp: 1200,
        b2bPrice: 900,
        duration: 20,
        requiresAppointment: true,
        requiresContrast: false,
        requiresFasting: true,
        preparation: 'Patient should be fasting for 6-8 hours. Drink 3-4 glasses of water 1 hour before the scan and do not urinate.',
        requiresConsent: false,
        radiationExposure: 'None',
        turnaroundTime: 2,
        isActive: true
    },
    {
        code: 'USG_PELVIS',
        name: 'Ultrasound Pelvis',
        category: 'sonography',
        subCategory: 'pelvic',
        mrp: 1000,
        b2bPrice: 750,
        duration: 15,
        requiresAppointment: true,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'Drink 3-4 glasses of water 1 hour before scan. Do not urinate before the procedure.',
        requiresConsent: false,
        radiationExposure: 'None',
        turnaroundTime: 2,
        isActive: true
    },
    {
        code: 'USG_OBSTETRIC',
        name: 'Ultrasound Obstetric (Pregnancy)',
        category: 'sonography',
        subCategory: 'obstetric',
        mrp: 1500,
        b2bPrice: 1100,
        duration: 25,
        requiresAppointment: true,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'Drink water before scan for better visualization.',
        requiresConsent: false,
        radiationExposure: 'None',
        turnaroundTime: 2,
        isActive: true
    },
    {
        code: 'USG_BREAST',
        name: 'Ultrasound Breast (Both)',
        category: 'sonography',
        subCategory: 'breast',
        mrp: 1200,
        b2bPrice: 900,
        duration: 20,
        requiresAppointment: true,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'No special preparation required.',
        requiresConsent: false,
        radiationExposure: 'None',
        turnaroundTime: 2,
        isActive: true
    },
    {
        code: 'USG_THYROID',
        name: 'Ultrasound Thyroid',
        category: 'sonography',
        subCategory: 'neck',
        mrp: 800,
        b2bPrice: 600,
        duration: 15,
        requiresAppointment: true,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'No special preparation required.',
        requiresConsent: false,
        radiationExposure: 'None',
        turnaroundTime: 2,
        isActive: true
    },
    {
        code: 'USG_KUB',
        name: 'Ultrasound KUB (Kidney, Ureter, Bladder)',
        category: 'sonography',
        subCategory: 'urinary',
        mrp: 1000,
        b2bPrice: 750,
        duration: 20,
        requiresAppointment: true,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'Drink 3-4 glasses of water before scan.',
        requiresConsent: false,
        radiationExposure: 'None',
        turnaroundTime: 2,
        isActive: true
    },

    // ==================== X-RAY ====================
    {
        code: 'XRAY_CHEST_PA',
        name: 'X-Ray Chest PA View',
        category: 'xray',
        subCategory: 'chest',
        mrp: 400,
        b2bPrice: 300,
        duration: 10,
        requiresAppointment: false,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'Remove all metal objects and jewelry from chest area.',
        requiresConsent: false,
        radiationExposure: 'Low',
        turnaroundTime: 2,
        isActive: true
    },
    {
        code: 'XRAY_CHEST_AP',
        name: 'X-Ray Chest AP View',
        category: 'xray',
        subCategory: 'chest',
        mrp: 400,
        b2bPrice: 300,
        duration: 10,
        requiresAppointment: false,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'Remove all metal objects from chest area.',
        requiresConsent: false,
        radiationExposure: 'Low',
        turnaroundTime: 2,
        isActive: true
    },
    {
        code: 'XRAY_ABDOMEN',
        name: 'X-Ray Abdomen',
        category: 'xray',
        subCategory: 'abdomen',
        mrp: 500,
        b2bPrice: 350,
        duration: 10,
        requiresAppointment: false,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'No special preparation required.',
        requiresConsent: false,
        radiationExposure: 'Low',
        turnaroundTime: 2,
        isActive: true
    },
    {
        code: 'XRAY_SPINE_LUMBAR',
        name: 'X-Ray Lumbar Spine (AP & Lateral)',
        category: 'xray',
        subCategory: 'spine',
        mrp: 800,
        b2bPrice: 600,
        duration: 15,
        requiresAppointment: false,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'Wear comfortable clothing.',
        requiresConsent: false,
        radiationExposure: 'Low',
        turnaroundTime: 4,
        isActive: true
    },
    {
        code: 'XRAY_KNEE',
        name: 'X-Ray Knee (AP & Lateral)',
        category: 'xray',
        subCategory: 'joints',
        mrp: 600,
        b2bPrice: 450,
        duration: 10,
        requiresAppointment: false,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'No special preparation required.',
        requiresConsent: false,
        radiationExposure: 'Low',
        turnaroundTime: 2,
        isActive: true
    },
    {
        code: 'XRAY_HAND',
        name: 'X-Ray Hand (Both Views)',
        category: 'xray',
        subCategory: 'extremities',
        mrp: 500,
        b2bPrice: 350,
        duration: 10,
        requiresAppointment: false,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'Remove all jewelry and watches.',
        requiresConsent: false,
        radiationExposure: 'Low',
        turnaroundTime: 2,
        isActive: true
    },

    // ==================== CT SCAN ====================
    {
        code: 'CT_HEAD_PLAIN',
        name: 'CT Scan Head (Plain)',
        category: 'ct',
        subCategory: 'head',
        mrp: 3500,
        b2bPrice: 2800,
        duration: 15,
        requiresAppointment: true,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'Remove all metal objects from head area.',
        requiresConsent: true,
        radiationExposure: 'Medium',
        turnaroundTime: 6,
        isActive: true
    },
    {
        code: 'CT_HEAD_CONTRAST',
        name: 'CT Scan Head (With Contrast)',
        category: 'ct',
        subCategory: 'head',
        mrp: 5000,
        b2bPrice: 4000,
        duration: 20,
        requiresAppointment: true,
        requiresContrast: true,
        requiresFasting: true,
        preparation: 'Fasting for 4-6 hours. Kidney function test (Creatinine) required before contrast.',
        requiresConsent: true,
        radiationExposure: 'Medium',
        turnaroundTime: 6,
        isActive: true
    },
    {
        code: 'CT_CHEST_PLAIN',
        name: 'CT Scan Chest (Plain)',
        category: 'ct',
        subCategory: 'chest',
        mrp: 4000,
        b2bPrice: 3200,
        duration: 15,
        requiresAppointment: true,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'No special preparation required.',
        requiresConsent: true,
        radiationExposure: 'Medium',
        turnaroundTime: 6,
        isActive: true
    },
    {
        code: 'CT_ABDOMEN_PELVIS',
        name: 'CT Scan Abdomen & Pelvis (With Contrast)',
        category: 'ct',
        subCategory: 'abdomen',
        mrp: 6000,
        b2bPrice: 4800,
        duration: 25,
        requiresAppointment: true,
        requiresContrast: true,
        requiresFasting: true,
        preparation: 'Fasting for 6 hours. Drink oral contrast 2 hours before scan. Kidney function test required.',
        requiresConsent: true,
        radiationExposure: 'High',
        turnaroundTime: 12,
        isActive: true
    },
    {
        code: 'CT_SPINE_LUMBAR',
        name: 'CT Scan Lumbar Spine',
        category: 'ct',
        subCategory: 'spine',
        mrp: 4500,
        b2bPrice: 3600,
        duration: 20,
        requiresAppointment: true,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'No special preparation required.',
        requiresConsent: true,
        radiationExposure: 'Medium',
        turnaroundTime: 6,
        isActive: true
    },

    // ==================== MRI ====================
    {
        code: 'MRI_BRAIN_PLAIN',
        name: 'MRI Brain (Plain)',
        category: 'mri',
        subCategory: 'brain',
        mrp: 6000,
        b2bPrice: 4800,
        duration: 30,
        requiresAppointment: true,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'Remove all metal objects. Inform if you have pacemaker, metal implants, or claustrophobia.',
        requiresConsent: true,
        radiationExposure: 'None',
        turnaroundTime: 24,
        isActive: true
    },
    {
        code: 'MRI_BRAIN_CONTRAST',
        name: 'MRI Brain (With Contrast)',
        category: 'mri',
        subCategory: 'brain',
        mrp: 8000,
        b2bPrice: 6400,
        duration: 40,
        requiresAppointment: true,
        requiresContrast: true,
        requiresFasting: true,
        preparation: 'Fasting for 4 hours. Remove all metal objects. Kidney function test required.',
        requiresConsent: true,
        radiationExposure: 'None',
        turnaroundTime: 24,
        isActive: true
    },
    {
        code: 'MRI_SPINE_LUMBAR',
        name: 'MRI Lumbar Spine',
        category: 'mri',
        subCategory: 'spine',
        mrp: 7000,
        b2bPrice: 5600,
        duration: 35,
        requiresAppointment: true,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'Remove all metal objects.',
        requiresConsent: true,
        radiationExposure: 'None',
        turnaroundTime: 24,
        isActive: true
    },
    {
        code: 'MRI_KNEE',
        name: 'MRI Knee Joint',
        category: 'mri',
        subCategory: 'joints',
        mrp: 6500,
        b2bPrice: 5200,
        duration: 30,
        requiresAppointment: true,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'Remove all metal objects from the area.',
        requiresConsent: true,
        radiationExposure: 'None',
        turnaroundTime: 24,
        isActive: true
    },
    {
        code: 'MRI_ABDOMEN',
        name: 'MRI Abdomen (With MRCP)',
        category: 'mri',
        subCategory: 'abdomen',
        mrp: 9000,
        b2bPrice: 7200,
        duration: 45,
        requiresAppointment: true,
        requiresContrast: false,
        requiresFasting: true,
        preparation: 'Fasting for 6-8 hours. Remove all metal objects.',
        requiresConsent: true,
        radiationExposure: 'None',
        turnaroundTime: 24,
        isActive: true
    },

    // ==================== SPECIALIZED ====================
    {
        code: 'MAMMOGRAPHY',
        name: 'Mammography (Both Breasts)',
        category: 'xray',
        subCategory: 'breast',
        mrp: 2000,
        b2bPrice: 1500,
        duration: 20,
        requiresAppointment: true,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'Avoid deodorant, powder, or lotion on breast area. Best done 7-10 days after menstruation.',
        requiresConsent: false,
        radiationExposure: 'Low',
        turnaroundTime: 24,
        isActive: true
    },
    {
        code: 'DEXA_SCAN',
        name: 'DEXA Scan (Bone Density)',
        category: 'xray',
        subCategory: 'bone',
        mrp: 2500,
        b2bPrice: 2000,
        duration: 15,
        requiresAppointment: true,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'Avoid calcium supplements 24 hours before scan.',
        requiresConsent: false,
        radiationExposure: 'Very Low',
        turnaroundTime: 24,
        isActive: true
    },
    {
        code: 'DOPPLER_ARTERIAL',
        name: 'Doppler Study - Arterial (Lower Limb)',
        category: 'sonography',
        subCategory: 'vascular',
        mrp: 2000,
        b2bPrice: 1500,
        duration: 30,
        requiresAppointment: true,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'Wear loose comfortable clothing.',
        requiresConsent: false,
        radiationExposure: 'None',
        turnaroundTime: 4,
        isActive: true
    },
    {
        code: 'ECHO_2D',
        name: '2D Echocardiography (Echo)',
        category: 'sonography',
        subCategory: 'cardiac',
        mrp: 1800,
        b2bPrice: 1400,
        duration: 25,
        requiresAppointment: true,
        requiresContrast: false,
        requiresFasting: false,
        preparation: 'No special preparation required.',
        requiresConsent: false,
        radiationExposure: 'None',
        turnaroundTime: 4,
        isActive: true
    }
]

async function seedImagingServices(tenantId) {
    console.log(`🌱 Seeding imaging services for tenant: ${tenantId}`)

    const prisma = new PrismaClient()

    for (const service of IMAGING_SERVICES) {
        try {
            await prisma.imagingService.upsert({
                where: { code: service.code },
                update: { ...service, tenantId },
                create: { ...service, tenantId }
            })
            console.log(`✅ Seeded: ${service.code} - ${service.name}`)
        } catch (error) {
            console.error(`❌ Error seeding ${service.code}:`, error.message)
        }
    }

    console.log(`\n🎉 Successfully seeded ${IMAGING_SERVICES.length} imaging services!`)
    await prisma.$disconnect()
}

// Export for use in scripts
module.exports = { seedImagingServices, IMAGING_SERVICES }

// Run if called directly
if (require.main === module) {
    const tenantId = process.argv[2]

    if (!tenantId) {
        console.error('❌ Please provide a tenant ID')
        console.log('Usage: node imaging.seed.js <tenantId>')
        process.exit(1)
    }

    seedImagingServices(tenantId)
        .then(() => {
            console.log('\n✨ Seed completed successfully')
            process.exit(0)
        })
        .catch((error) => {
            console.error('\n💥 Seed failed:', error)
            process.exit(1)
        })
}
