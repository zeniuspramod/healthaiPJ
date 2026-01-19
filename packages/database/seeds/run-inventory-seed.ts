/**
 * Manual Seed Script for Inventory & Purchase Orders
 * 
 * Run this script to populate your database with test data:
 * 
 * Usage:
 *   npx tsx packages/database/seeds/run-inventory-seed.ts <tenant-id>
 * 
 * Example:
 *   npx tsx packages/database/seeds/run-inventory-seed.ts cmkc5w6kq000yv0u2r2yg94y4
 */

import { getDiagnosticTenantContext } from '@healthai/database'

async function seedInventoryData(tenantId: string) {
    console.log(`🌱 Seeding inventory test data for tenant: ${tenantId}`)

    const prisma = getDiagnosticTenantContext(tenantId)

    try {
        // Clean existing data
        console.log('🧹 Cleaning existing data...')
        await prisma.stockMovement.deleteMany({ where: { tenantId } })
        await prisma.purchaseOrderItem.deleteMany({ where: { tenantId } })
        await prisma.purchaseOrder.deleteMany({ where: { tenantId } })
        await prisma.inventoryBatch.deleteMany({ where: { tenantId } })
        await prisma.inventoryItem.deleteMany({ where: { tenantId } })
        await prisma.vendor.deleteMany({ where: { tenantId } })

        // 1. Create Vendors
        console.log('👥 Creating vendors...')
        const vendors = await Promise.all([
            // Same state vendors (Maharashtra)
            prisma.vendor.create({
                data: {
                    tenantId,
                    name: 'MedSupply India Pvt Ltd',
                    code: 'VEN-001',
                    contactPerson: 'Rajesh Kumar',
                    email: 'rajesh@medsupply.in',
                    phone: '9876543210',
                    address: '123 Medical Plaza',
                    city: 'Mumbai',
                    state: 'Maharashtra',
                    pincode: '400001',
                    gstNumber: '27AAAAA0000A1Z5',
                    panNumber: 'AAAAA0000A',
                    creditDays: 30,
                    isActive: true
                }
            }),
            prisma.vendor.create({
                data: {
                    tenantId,
                    name: 'HealthCare Distributors',
                    code: 'VEN-002',
                    contactPerson: 'Priya Sharma',
                    email: 'priya@healthcare.in',
                    phone: '9876543211',
                    address: '456 Health Street',
                    city: 'Pune',
                    state: 'Maharashtra',
                    pincode: '411001',
                    gstNumber: '27BBBBB0000B1Z5',
                    panNumber: 'BBBBB0000B',
                    creditDays: 45,
                    isActive: true
                }
            }),
            // Different state vendors
            prisma.vendor.create({
                data: {
                    tenantId,
                    name: 'Karnataka Medical Supplies',
                    code: 'VEN-003',
                    contactPerson: 'Suresh Reddy',
                    email: 'suresh@kms.in',
                    phone: '9876543212',
                    address: '789 Tech Park',
                    city: 'Bangalore',
                    state: 'Karnataka',
                    pincode: '560001',
                    gstNumber: '29CCCCC0000C1Z5',
                    panNumber: 'CCCCC0000C',
                    creditDays: 30,
                    isActive: true
                }
            }),
            prisma.vendor.create({
                data: {
                    tenantId,
                    name: 'Delhi Diagnostics Hub',
                    code: 'VEN-004',
                    contactPerson: 'Amit Singh',
                    email: 'amit@delhidiag.in',
                    phone: '9876543213',
                    address: '321 Capital Road',
                    city: 'New Delhi',
                    state: 'Delhi',
                    pincode: '110001',
                    gstNumber: '07DDDDD0000D1Z5',
                    panNumber: 'DDDDD0000D',
                    creditDays: 60,
                    isActive: true
                }
            }),
            prisma.vendor.create({
                data: {
                    tenantId,
                    name: 'Gujarat Lab Equipment',
                    code: 'VEN-005',
                    contactPerson: 'Neha Patel',
                    email: 'neha@gujlab.in',
                    phone: '9876543214',
                    address: '654 Industrial Area',
                    city: 'Ahmedabad',
                    state: 'Gujarat',
                    pincode: '380001',
                    gstNumber: '24EEEEE0000E1Z5',
                    panNumber: 'EEEEE0000E',
                    creditDays: 30,
                    isActive: true
                }
            })
        ])

        console.log(`✅ Created ${vendors.length} vendors`)

        // 2. Create Inventory Items
        console.log('📦 Creating inventory items...')
        const items = await Promise.all([
            // Reagents (18% GST)
            prisma.inventoryItem.create({
                data: {
                    tenantId,
                    name: 'Blood Glucose Reagent Kit',
                    sku: 'REG-001',
                    category: 'reagent',
                    description: 'Reagent kit for blood glucose testing',
                    currentStock: 50,
                    minStock: 20,
                    maxStock: 200,
                    unit: 'Kit',
                    unitPrice: 500,
                    gstRate: 18,
                    hsnCode: '38220090',
                    batchTracking: true,
                    expiryTracking: true,
                    vendorId: vendors[0].id
                }
            }),
            prisma.inventoryItem.create({
                data: {
                    tenantId,
                    name: 'HbA1c Test Reagent',
                    sku: 'REG-002',
                    category: 'reagent',
                    description: 'Reagent for HbA1c testing',
                    currentStock: 30,
                    minStock: 15,
                    maxStock: 150,
                    unit: 'Kit',
                    unitPrice: 800,
                    gstRate: 18,
                    hsnCode: '38220090',
                    batchTracking: true,
                    expiryTracking: true,
                    vendorId: vendors[1].id
                }
            }),
            prisma.inventoryItem.create({
                data: {
                    tenantId,
                    name: 'Lipid Profile Reagent',
                    sku: 'REG-003',
                    category: 'reagent',
                    description: 'Complete lipid profile reagent kit',
                    currentStock: 40,
                    minStock: 20,
                    maxStock: 180,
                    unit: 'Kit',
                    unitPrice: 600,
                    gstRate: 18,
                    hsnCode: '38220090',
                    batchTracking: true,
                    expiryTracking: true,
                    vendorId: vendors[2].id
                }
            }),
            // Consumables (12% GST)
            prisma.inventoryItem.create({
                data: {
                    tenantId,
                    name: 'Disposable Syringes 5ml',
                    sku: 'CON-001',
                    category: 'consumable',
                    description: 'Sterile disposable syringes',
                    currentStock: 500,
                    minStock: 200,
                    maxStock: 2000,
                    unit: 'Piece',
                    unitPrice: 5,
                    gstRate: 12,
                    hsnCode: '90183100',
                    batchTracking: false,
                    expiryTracking: false,
                    vendorId: vendors[0].id
                }
            }),
            prisma.inventoryItem.create({
                data: {
                    tenantId,
                    name: 'Latex Gloves (Box of 100)',
                    sku: 'CON-002',
                    category: 'consumable',
                    description: 'Medical examination gloves',
                    currentStock: 100,
                    minStock: 50,
                    maxStock: 500,
                    unit: 'Box',
                    unitPrice: 150,
                    gstRate: 12,
                    hsnCode: '40151100',
                    batchTracking: false,
                    expiryTracking: false,
                    vendorId: vendors[1].id
                }
            }),
            prisma.inventoryItem.create({
                data: {
                    tenantId,
                    name: 'Blood Collection Tubes (EDTA)',
                    sku: 'CON-003',
                    category: 'consumable',
                    description: 'Vacuum blood collection tubes',
                    currentStock: 300,
                    minStock: 150,
                    maxStock: 1000,
                    unit: 'Piece',
                    unitPrice: 8,
                    gstRate: 12,
                    hsnCode: '90278099',
                    batchTracking: true,
                    expiryTracking: true,
                    vendorId: vendors[3].id
                }
            }),
            // Equipment Parts (18% GST)
            prisma.inventoryItem.create({
                data: {
                    tenantId,
                    name: 'Analyzer Lamp',
                    sku: 'EQP-001',
                    category: 'equipment_part',
                    description: 'Replacement lamp for analyzer',
                    currentStock: 10,
                    minStock: 5,
                    maxStock: 30,
                    unit: 'Piece',
                    unitPrice: 2500,
                    gstRate: 18,
                    hsnCode: '85393190',
                    batchTracking: false,
                    expiryTracking: false,
                    vendorId: vendors[2].id
                }
            }),
            prisma.inventoryItem.create({
                data: {
                    tenantId,
                    name: 'Centrifuge Rotor',
                    sku: 'EQP-002',
                    category: 'equipment_part',
                    description: 'Replacement rotor for centrifuge',
                    currentStock: 5,
                    minStock: 2,
                    maxStock: 15,
                    unit: 'Piece',
                    unitPrice: 5000,
                    gstRate: 18,
                    hsnCode: '84212300',
                    batchTracking: false,
                    expiryTracking: false,
                    vendorId: vendors[4].id
                }
            }),
            // General Supplies (5% GST)
            prisma.inventoryItem.create({
                data: {
                    tenantId,
                    name: 'A4 Paper (Ream)',
                    sku: 'SUP-001',
                    category: 'general_supply',
                    description: 'Office printing paper',
                    currentStock: 20,
                    minStock: 10,
                    maxStock: 100,
                    unit: 'Ream',
                    unitPrice: 200,
                    gstRate: 5,
                    hsnCode: '48025610',
                    batchTracking: false,
                    expiryTracking: false,
                    vendorId: vendors[0].id
                }
            }),
            prisma.inventoryItem.create({
                data: {
                    tenantId,
                    name: 'Hand Sanitizer 500ml',
                    sku: 'SUP-002',
                    category: 'general_supply',
                    description: 'Alcohol-based hand sanitizer',
                    currentStock: 50,
                    minStock: 30,
                    maxStock: 200,
                    unit: 'Bottle',
                    unitPrice: 100,
                    gstRate: 5,
                    hsnCode: '33049900',
                    batchTracking: true,
                    expiryTracking: true,
                    vendorId: vendors[1].id
                }
            })
        ])

        console.log(`✅ Created ${items.length} inventory items`)

        // 3. Create Purchase Orders
        console.log('🛒 Creating purchase orders...')

        // PO 1: DRAFT - Same state vendor
        await prisma.purchaseOrder.create({
            data: {
                tenantId,
                poNumber: 'PO-202601-0001',
                vendorId: vendors[0].id,
                status: 'DRAFT',
                expectedDeliveryDate: new Date('2026-01-20'),
                subtotal: 5500,
                cgst: 495,
                sgst: 495,
                igst: 0,
                total: 6490,
                notes: 'Urgent requirement for reagents',
                items: {
                    create: [
                        {
                            tenantId,
                            inventoryItemId: items[0].id,
                            quantity: 10,
                            unitPrice: 500,
                            gstRate: 18,
                            cgst: 45,
                            sgst: 45,
                            igst: 0,
                            total: 590
                        },
                        {
                            tenantId,
                            inventoryItemId: items[3].id,
                            quantity: 100,
                            unitPrice: 5,
                            gstRate: 12,
                            cgst: 30,
                            sgst: 30,
                            igst: 0,
                            total: 560
                        }
                    ]
                }
            }
        })

        // PO 2: PENDING - Different state vendor (IGST)
        await prisma.purchaseOrder.create({
            data: {
                tenantId,
                poNumber: 'PO-202601-0002',
                vendorId: vendors[2].id, // Karnataka
                status: 'PENDING',
                expectedDeliveryDate: new Date('2026-01-25'),
                subtotal: 6000,
                cgst: 0,
                sgst: 0,
                igst: 1080,
                total: 7080,
                items: {
                    create: [
                        {
                            tenantId,
                            inventoryItemId: items[2].id,
                            quantity: 10,
                            unitPrice: 600,
                            gstRate: 18,
                            cgst: 0,
                            sgst: 0,
                            igst: 1080,
                            total: 7080
                        }
                    ]
                }
            }
        })

        // PO 3: APPROVED - Ready for GRN
        await prisma.purchaseOrder.create({
            data: {
                tenantId,
                poNumber: 'PO-202601-0003',
                vendorId: vendors[1].id,
                status: 'APPROVED',
                expectedDeliveryDate: new Date('2026-01-22'),
                subtotal: 9500,
                cgst: 894,
                sgst: 894,
                igst: 0,
                total: 11288,
                approvedBy: 'admin-user-id',
                approvedAt: new Date(),
                items: {
                    create: [
                        {
                            tenantId,
                            inventoryItemId: items[1].id,
                            quantity: 10,
                            unitPrice: 800,
                            gstRate: 18,
                            cgst: 720,
                            sgst: 720,
                            igst: 0,
                            total: 9440
                        },
                        {
                            tenantId,
                            inventoryItemId: items[4].id,
                            quantity: 10,
                            unitPrice: 150,
                            gstRate: 12,
                            cgst: 90,
                            sgst: 90,
                            igst: 0,
                            total: 1680
                        }
                    ]
                }
            }
        })

        console.log('✅ Created 3 purchase orders')

        console.log('\n✨ Test data seeding complete!')
        console.log('\n📊 Summary:')
        console.log(`   - 5 Vendors (2 Maharashtra, 3 other states)`)
        console.log(`   - 10 Inventory Items (various categories & GST rates)`)
        console.log(`   - 3 Purchase Orders (DRAFT, PENDING, APPROVED)`)
        console.log('\n🎯 Next Steps:')
        console.log(`   1. Navigate to /dashboard/vendors`)
        console.log(`   2. Navigate to /dashboard/inventory`)
        console.log(`   3. Navigate to /dashboard/purchase-orders`)
        console.log(`   4. Test creating a new PO`)
        console.log(`   5. Test approving PO-202601-0002`)
        console.log(`   6. Test GRN for PO-202601-0003`)

    } catch (error) {
        console.error('❌ Error seeding test data:', error)
        throw error
    }
}

// Main execution
const tenantId = process.argv[2]

if (!tenantId) {
    console.error('❌ Error: Tenant ID is required')
    console.log('\nUsage:')
    console.log('  tsx packages/database/seeds/run-inventory-seed.ts <tenant-id>')
    console.log('\nExample:')
    console.log('  tsx packages/database/seeds/run-inventory-seed.ts cmkc5w6kq000yv0u2r2yg94y4')
    process.exit(1)
}

seedInventoryData(tenantId)
    .then(() => {
        console.log('\n✅ Seed script completed successfully')
        process.exit(0)
    })
    .catch((error) => {
        console.error('\n❌ Seed script failed:', error)
        process.exit(1)
    })
