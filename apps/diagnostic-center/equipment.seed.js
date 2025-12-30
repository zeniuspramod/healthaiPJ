/**
 * Equipment Seed Data
 * Comprehensive list of common diagnostic center equipment
 * Includes lab analyzers and imaging machines
 */

const { PrismaClient } = require('../../packages/database/src/generated/diagnostic-client')

const EQUIPMENT = [
    // ==================== LAB ANALYZERS ====================
    {
        name: 'Hematology Analyzer - Sysmex XN-1000',
        code: 'HEMA_001',
        type: 'analyzer',
        manufacturer: 'Sysmex',
        model: 'XN-1000',
        serialNumber: 'SYS-XN-2023-001',
        availableFrom: '08:00',
        availableTo: '20:00',
        maintenanceSlots: ['12:00-12:30', '18:00-18:30'],
        maxCapacity: 100,
        currentLoad: 0,
        status: 'ACTIVE',
        location: 'Lab Section A',
        department: 'Hematology',
        requiresCalibration: true,
        calibrationFrequency: 30,
        notes: 'Primary hematology analyzer for CBC and differential counts',
        isActive: true
    },
    {
        name: 'Biochemistry Analyzer - Roche Cobas C311',
        code: 'BIOCHEM_001',
        type: 'analyzer',
        manufacturer: 'Roche Diagnostics',
        model: 'Cobas C311',
        serialNumber: 'ROCHE-C311-2023-001',
        availableFrom: '07:00',
        availableTo: '21:00',
        maintenanceSlots: ['13:00-13:30'],
        maxCapacity: 150,
        currentLoad: 0,
        status: 'ACTIVE',
        location: 'Lab Section B',
        department: 'Biochemistry',
        requiresCalibration: true,
        calibrationFrequency: 15,
        notes: 'Fully automated chemistry analyzer for routine biochemistry tests',
        isActive: true
    },
    {
        name: 'Immunoassay Analyzer - Abbott Architect i1000SR',
        code: 'IMMUNO_001',
        type: 'analyzer',
        manufacturer: 'Abbott',
        model: 'Architect i1000SR',
        serialNumber: 'ABT-i1000-2023-001',
        availableFrom: '08:00',
        availableTo: '20:00',
        maintenanceSlots: ['12:30-13:00'],
        maxCapacity: 80,
        currentLoad: 0,
        status: 'ACTIVE',
        location: 'Lab Section C',
        department: 'Immunology',
        requiresCalibration: true,
        calibrationFrequency: 30,
        notes: 'CLIA based immunoassay system for hormones, tumor markers, and cardiac markers',
        isActive: true
    },
    {
        name: 'Coagulation Analyzer - Stago STA Compact Max',
        code: 'COAG_001',
        type: 'analyzer',
        manufacturer: 'Stago',
        model: 'STA Compact Max',
        serialNumber: 'STAGO-SCM-2023-001',
        availableFrom: '08:00',
        availableTo: '18:00',
        maintenanceSlots: ['12:00-12:15'],
        maxCapacity: 50,
        currentLoad: 0,
        status: 'ACTIVE',
        location: 'Lab Section A',
        department: 'Hematology',
        requiresCalibration: true,
        calibrationFrequency: 30,
        notes: 'Automated coagulation analyzer for PT, APTT, and other clotting tests',
        isActive: true
    },
    {
        name: 'Electrolyte Analyzer - Nova Biomedical',
        code: 'ELECTRO_001',
        type: 'analyzer',
        manufacturer: 'Nova Biomedical',
        model: 'Nova Prime Plus',
        serialNumber: 'NOVA-PP-2023-001',
        availableFrom: '24/7',
        availableTo: '24/7',
        maintenanceSlots: [],
        maxCapacity: 200,
        currentLoad: 0,
        status: 'ACTIVE',
        location: 'Emergency Lab',
        department: 'Biochemistry',
        requiresCalibration: true,
        calibrationFrequency: 7,
        notes: 'Point-of-care analyzer for electrolytes and blood gases',
        isActive: true
    },
    {
        name: 'HbA1c Analyzer - Bio-Rad D-10',
        code: 'HBA1C_001',
        type: 'analyzer',
        manufacturer: 'Bio-Rad',
        model: 'D-10',
        serialNumber: 'BIORAD-D10-2023-001',
        availableFrom: '08:00',
        availableTo: '18:00',
        maintenanceSlots: ['12:00-12:15'],
        maxCapacity: 40,
        currentLoad: 0,
        status: 'ACTIVE',
        location: 'Lab Section B',
        department: 'Biochemistry',
        requiresCalibration: true,
        calibrationFrequency: 30,
        notes: 'HPLC based HbA1c analyzer for diabetes monitoring',
        isActive: true
    },

    // ==================== MICROSCOPES ====================
    {
        name: 'Binocular Microscope - Olympus CX23',
        code: 'MICRO_001',
        type: 'microscope',
        manufacturer: 'Olympus',
        model: 'CX23',
        serialNumber: 'OLY-CX23-2023-001',
        availableFrom: '08:00',
        availableTo: '20:00',
        maintenanceSlots: [],
        maxCapacity: 1,
        currentLoad: 0,
        status: 'ACTIVE',
        location: 'Pathology Section',
        department: 'Pathology',
        requiresCalibration: false,
        notes: 'Used for urine microscopy and peripheral smear examination',
        isActive: true
    },
    {
        name: 'Trinocular Microscope - Nikon Eclipse E200',
        code: 'MICRO_002',
        type: 'microscope',
        manufacturer: 'Nikon',
        model: 'Eclipse E200',
        serialNumber: 'NIK-E200-2023-001',
        availableFrom: '08:00',
        availableTo: '20:00',
        maintenanceSlots: [],
        maxCapacity: 1,
        currentLoad: 0,
        status: 'ACTIVE',
        location: 'Microbiology Section',
        department: 'Microbiology',
        requiresCalibration: false,
        notes: 'Used for culture examination and gram staining',
        isActive: true
    },

    // ==================== CENTRIFUGES ====================
    {
        name: 'Refrigerated Centrifuge - Eppendorf 5810R',
        code: 'CENTRI_001',
        type: 'centrifuge',
        manufacturer: 'Eppendorf',
        model: '5810R',
        serialNumber: 'EPP-5810R-2023-001',
        availableFrom: '07:00',
        availableTo: '21:00',
        maintenanceSlots: [],
        maxCapacity: 24,
        currentLoad: 0,
        status: 'ACTIVE',
        location: 'Sample Processing',
        department: 'Pre-Analytics',
        requiresCalibration: false,
        notes: 'High-speed refrigerated centrifuge for blood sample processing',
        isActive: true
    },

    // ==================== IMAGING EQUIPMENT ====================
    {
        name: 'Ultrasound Machine - GE Voluson E10',
        code: 'USG_MACHINE_001',
        type: 'ultrasound',
        manufacturer: 'GE Healthcare',
        model: 'Voluson E10',
        serialNumber: 'GE-VE10-2023-001',
        availableFrom: '08:00',
        availableTo: '20:00',
        maintenanceSlots: ['13:00-13:30'],
        maxCapacity: 1,
        currentLoad: 0,
        status: 'ACTIVE',
        location: 'Radiology Room 1',
        department: 'Radiology',
        requiresCalibration: false,
        notes: 'Premium 4D ultrasound system for obstetric and general imaging',
        isActive: true
    },
    {
        name: 'Ultrasound Machine - Philips Affiniti 70',
        code: 'USG_MACHINE_002',
        type: 'ultrasound',
        manufacturer: 'Philips',
        model: 'Affiniti 70',
        serialNumber: 'PHI-AFF70-2023-001',
        availableFrom: '08:00',
        availableTo: '20:00',
        maintenanceSlots: ['13:30-14:00'],
        maxCapacity: 1,
        currentLoad: 0,
        status: 'ACTIVE',
        location: 'Radiology Room 2',
        department: 'Radiology',
        requiresCalibration: false,
        notes: 'General purpose ultrasound for abdominal and pelvic scans',
        isActive: true
    },
    {
        name: 'X-Ray Machine - Siemens Multix Pro',
        code: 'XRAY_MACHINE_001',
        type: 'xray',
        manufacturer: 'Siemens',
        model: 'Multix Pro',
        serialNumber: 'SIE-MP-2023-001',
        availableFrom: '08:00',
        availableTo: '20:00',
        maintenanceSlots: ['13:00-13:30'],
        maxCapacity: 1,
        currentLoad: 0,
        status: 'ACTIVE',
        location: 'X-Ray Room 1',
        department: 'Radiology',
        requiresCalibration: true,
        calibrationFrequency: 180,
        notes: 'Digital radiography system for general X-ray imaging',
        isActive: true
    },
    {
        name: 'CT Scanner - Philips Ingenuity 128',
        code: 'CT_MACHINE_001',
        type: 'ct',
        manufacturer: 'Philips',
        model: 'Ingenuity 128',
        serialNumber: 'PHI-ING128-2023-001',
        availableFrom: '08:00',
        availableTo: '20:00',
        maintenanceSlots: ['13:00-14:00'],
        maxCapacity: 1,
        currentLoad: 0,
        status: 'ACTIVE',
        location: 'CT Room',
        department: 'Radiology',
        requiresCalibration: true,
        calibrationFrequency: 90,
        notes: '128-slice CT scanner for advanced imaging',
        isActive: true
    },
    {
        name: 'MRI Scanner - Siemens Magnetom Aera 1.5T',
        code: 'MRI_MACHINE_001',
        type: 'mri',
        manufacturer: 'Siemens',
        model: 'Magnetom Aera 1.5T',
        serialNumber: 'SIE-MAG15-2023-001',
        availableFrom: '08:00',
        availableTo: '22:00',
        maintenanceSlots: ['14:00-15:00'],
        maxCapacity: 1,
        currentLoad: 0,
        status: 'ACTIVE',
        location: 'MRI Suite',
        department: 'Radiology',
        requiresCalibration: true,
        calibrationFrequency: 180,
        notes: '1.5 Tesla MRI scanner with advanced imaging capabilities',
        isActive: true
    },
    {
        name: 'Mammography Machine - Hologic Selenia Dimensions',
        code: 'MAMMO_MACHINE_001',
        type: 'imaging_machine',
        manufacturer: 'Hologic',
        model: 'Selenia Dimensions',
        serialNumber: 'HOL-SD-2023-001',
        availableFrom: '09:00',
        availableTo: '17:00',
        maintenanceSlots: ['13:00-13:30'],
        maxCapacity: 1,
        currentLoad: 0,
        status: 'ACTIVE',
        location: 'Mammography Room',
        department: 'Radiology',
        requiresCalibration: true,
        calibrationFrequency: 90,
        notes: '3D digital mammography system',
        isActive: true
    },
    {
        name: 'DEXA Scanner - GE Lunar Prodigy',
        code: 'DEXA_MACHINE_001',
        type: 'imaging_machine',
        manufacturer: 'GE Healthcare',
        model: 'Lunar Prodigy',
        serialNumber: 'GE-LP-2023-001',
        availableFrom: '09:00',
        availableTo: '17:00',
        maintenanceSlots: [],
        maxCapacity: 1,
        currentLoad: 0,
        status: 'ACTIVE',
        location: 'Bone Densitometry Room',
        department: 'Radiology',
        requiresCalibration: true,
        calibrationFrequency: 90,
        notes: 'Bone mineral density scanner',
        isActive: true
    },

    // ==================== OTHER LAB EQUIPMENT ====================
    {
        name: 'Automated ESR Analyzer - Alifax Test 1',
        code: 'ESR_001',
        type: 'lab_machine',
        manufacturer: 'Alifax',
        model: 'Test 1',
        serialNumber: 'ALI-T1-2023-001',
        availableFrom: '08:00',
        availableTo: '18:00',
        maintenanceSlots: [],
        maxCapacity: 20,
        currentLoad: 0,
        status: 'ACTIVE',
        location: 'Lab Section A',
        department: 'Hematology',
        requiresCalibration: false,
        notes: 'Automated ESR measurement system',
        isActive: true
    },
    {
        name: 'Blood Culture System - BacT/ALERT 3D',
        code: 'CULTURE_001',
        type: 'lab_machine',
        manufacturer: 'bioMérieux',
        model: 'BacT/ALERT 3D',
        serialNumber: 'BIO-BA3D-2023-001',
        availableFrom: '24/7',
        availableTo: '24/7',
        maintenanceSlots: [],
        maxCapacity: 120,
        currentLoad: 0,
        status: 'ACTIVE',
        location: 'Microbiology Section',
        department: 'Microbiology',
        requiresCalibration: false,
        notes: 'Automated blood culture system with continuous monitoring',
        isActive: true
    },
    {
        name: 'PCR Machine - Applied Biosystems 7500',
        code: 'PCR_001',
        type: 'lab_machine',
        manufacturer: 'Applied Biosystems',
        model: '7500 Real-Time PCR',
        serialNumber: 'ABI-7500-2023-001',
        availableFrom: '08:00',
        availableTo: '20:00',
        maintenanceSlots: [],
        maxCapacity: 96,
        currentLoad: 0,
        status: 'ACTIVE',
        location: 'Molecular Lab',
        department: 'Molecular Diagnostics',
        requiresCalibration: true,
        calibrationFrequency: 90,
        notes: 'Real-time PCR system for molecular diagnostics including COVID-19',
        isActive: true
    }
]

async function seedEquipment(tenantId) {
    console.log(`🌱 Seeding equipment for tenant: ${tenantId}`)

    const prisma = new PrismaClient()

    for (const equipment of EQUIPMENT) {
        try {
            await prisma.equipment.upsert({
                where: { code: equipment.code },
                update: { ...equipment, tenantId },
                create: { ...equipment, tenantId }
            })
            console.log(`✅ Seeded: ${equipment.code} - ${equipment.name}`)
        } catch (error) {
            console.error(`❌ Error seeding ${equipment.code}:`, error.message)
        }
    }

    console.log(`\n🎉 Successfully seeded ${EQUIPMENT.length} equipment items!`)
    await prisma.$disconnect()
}

// Export for use in scripts
module.exports = { seedEquipment, EQUIPMENT }

// Run if called directly
if (require.main === module) {
    const tenantId = process.argv[2]

    if (!tenantId) {
        console.error('❌ Please provide a tenant ID')
        console.log('Usage: node equipment.seed.js <tenantId>')
        process.exit(1)
    }

    seedEquipment(tenantId)
        .then(() => {
            console.log('\n✨ Seed completed successfully')
            process.exit(0)
        })
        .catch((error) => {
            console.error('\n💥 Seed failed:', error)
            process.exit(1)
        })
}
