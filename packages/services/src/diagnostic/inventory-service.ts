import { getDiagnosticTenantContext } from '@healthai/database'
import type { InventoryItem, InventoryBatch, StockMovement, Prisma } from '@healthai/database/diagnostic-client'

/**
 * Inventory item data for creation
 */
export interface CreateInventoryItemData {
    name: string
    sku: string
    category: string
    subcategory?: string
    description?: string
    currentStock?: number
    minStock: number
    maxStock?: number
    unit: string
    unitPrice: number
    gstRate: number
    hsnCode?: string
    batchTracking?: boolean
    expiryTracking?: boolean
    vendorId?: string
}

/**
 * Stock movement data
 */
export interface StockMovementData {
    inventoryItemId: string
    batchId?: string
    type: 'IN' | 'OUT' | 'ADJUSTMENT' | 'WASTAGE' | 'RETURN'
    quantity: number
    referenceType?: string
    referenceId?: string
    reason?: string
    notes?: string
    performedBy: string
}

/**
 * Inventory batch data
 */
export interface CreateBatchData {
    inventoryItemId: string
    batchNumber: string
    lotNumber?: string
    quantity: number
    manufacturingDate?: Date
    expiryDate?: Date
    unitCost: number
}

/**
 * Inventory filters
 */
export interface InventoryFilters {
    category?: string
    lowStock?: boolean
    expiringIn?: number // days
    vendorId?: string
}

/**
 * Inventory Service
 * 
 * Handles all inventory-related business logic and database operations.
 * Follows service layer pattern (ADR-001).
 * 
 * @example
 * ```typescript
 * const items = await InventoryService.findMany(tenantId, { category: 'reagent' })
 * ```
 */
export class InventoryService {
    /**
     * Valid GST rates in India
     */
    private static readonly VALID_GST_RATES = [0, 5, 12, 18, 28]

    /**
     * Find all inventory items
     * 
     * @param tenantId - Tenant ID
     * @param filters - Optional filters
     * @returns Array of inventory items
     */
    static async findMany(
        tenantId: string,
        filters?: InventoryFilters
    ): Promise<InventoryItem[]> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const where: Prisma.InventoryItemWhereInput = {
            tenantId,
            isActive: true,
            ...(filters?.category && { category: filters.category }),
            ...(filters?.vendorId && { vendorId: filters.vendorId })
        }

        // Low stock filter: currentStock <= minStock
        if (filters?.lowStock) {
            where.AND = [
                { currentStock: { lte: db.inventoryItem.fields.minStock } }
            ]
        }

        const items = await db.inventoryItem.findMany({
            where,
            include: {
                vendor: true,
                batches: filters?.expiringIn ? {
                    where: {
                        expiryDate: {
                            lte: new Date(Date.now() + filters.expiringIn * 24 * 60 * 60 * 1000),
                            gte: new Date()
                        },
                        isActive: true
                    },
                    orderBy: { expiryDate: 'asc' }
                } : false
            },
            orderBy: { name: 'asc' }
        })

        return items
    }

    /**
     * Find inventory item by ID
     * 
     * @param tenantId - Tenant ID
     * @param id - Item ID
     * @returns Inventory item or null
     */
    static async findById(
        tenantId: string,
        id: string
    ): Promise<InventoryItem | null> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.inventoryItem.findFirst({
            where: { id, tenantId },
            include: {
                vendor: true,
                batches: {
                    where: { isActive: true },
                    orderBy: { expiryDate: 'asc' }
                }
            }
        })
    }

    /**
     * Create inventory item
     * 
     * @param tenantId - Tenant ID
     * @param data - Item data
     * @returns Created item
     */
    static async create(
        tenantId: string,
        data: CreateInventoryItemData
    ): Promise<InventoryItem> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Business logic: Validate GST rate
        if (!this.VALID_GST_RATES.includes(data.gstRate)) {
            throw new Error(`Invalid GST rate. Must be one of: ${this.VALID_GST_RATES.join(', ')}`)
        }

        // Business logic: Validate stock levels
        if (data.minStock < 0) {
            throw new Error('Minimum stock cannot be negative')
        }

        if (data.maxStock && data.maxStock < data.minStock) {
            throw new Error('Maximum stock cannot be less than minimum stock')
        }

        // Business logic: Validate SKU uniqueness
        const existing = await db.inventoryItem.findFirst({
            where: { tenantId, sku: data.sku }
        })

        if (existing) {
            throw new Error(`SKU '${data.sku}' already exists`)
        }

        return db.inventoryItem.create({
            data: {
                tenantId,
                name: data.name,
                sku: data.sku,
                category: data.category,
                subcategory: data.subcategory,
                description: data.description,
                currentStock: data.currentStock || 0,
                minStock: data.minStock,
                maxStock: data.maxStock,
                unit: data.unit,
                unitPrice: data.unitPrice,
                gstRate: data.gstRate,
                hsnCode: data.hsnCode,
                batchTracking: data.batchTracking || false,
                expiryTracking: data.expiryTracking || false,
                vendorId: data.vendorId
            }
        })
    }

    /**
     * Update inventory item
     * 
     * @param tenantId - Tenant ID
     * @param id - Item ID
     * @param data - Partial item data
     * @returns Updated item
     */
    static async update(
        tenantId: string,
        id: string,
        data: Partial<CreateInventoryItemData>
    ): Promise<InventoryItem> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Verify item exists
        const existing = await this.findById(tenantId, id)
        if (!existing) {
            throw new Error('Inventory item not found')
        }

        // Validate GST rate if provided
        if (data.gstRate !== undefined && !this.VALID_GST_RATES.includes(data.gstRate)) {
            throw new Error(`Invalid GST rate. Must be one of: ${this.VALID_GST_RATES.join(', ')}`)
        }

        // Validate stock levels
        if (data.minStock !== undefined && data.minStock < 0) {
            throw new Error('Minimum stock cannot be negative')
        }

        return db.inventoryItem.update({
            where: { id },
            data: {
                ...(data.name && { name: data.name }),
                ...(data.category && { category: data.category }),
                ...(data.subcategory !== undefined && { subcategory: data.subcategory }),
                ...(data.description !== undefined && { description: data.description }),
                ...(data.minStock !== undefined && { minStock: data.minStock }),
                ...(data.maxStock !== undefined && { maxStock: data.maxStock }),
                ...(data.unit && { unit: data.unit }),
                ...(data.unitPrice !== undefined && { unitPrice: data.unitPrice }),
                ...(data.gstRate !== undefined && { gstRate: data.gstRate }),
                ...(data.hsnCode !== undefined && { hsnCode: data.hsnCode }),
                ...(data.batchTracking !== undefined && { batchTracking: data.batchTracking }),
                ...(data.expiryTracking !== undefined && { expiryTracking: data.expiryTracking }),
                ...(data.vendorId !== undefined && { vendorId: data.vendorId })
            }
        })
    }

    /**
     * Delete inventory item
     * 
     * @param tenantId - Tenant ID
     * @param id - Item ID
     */
    static async delete(
        tenantId: string,
        id: string
    ): Promise<void> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Verify item exists
        const existing = await this.findById(tenantId, id)
        if (!existing) {
            throw new Error('Inventory item not found')
        }

        // Soft delete by marking as inactive
        await db.inventoryItem.update({
            where: { id },
            data: { isActive: false }
        })
    }

    /**
     * Record stock movement
     * 
     * @param tenantId - Tenant ID
     * @param data - Movement data
     */
    static async recordStockMovement(
        tenantId: string,
        data: StockMovementData
    ): Promise<StockMovement> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Get current item
        const item = await this.findById(tenantId, data.inventoryItemId)
        if (!item) {
            throw new Error('Inventory item not found')
        }

        // Calculate new stock
        let newStock = item.currentStock

        if (data.type === 'IN') {
            newStock += data.quantity
        } else if (data.type === 'OUT' || data.type === 'WASTAGE') {
            newStock -= data.quantity

            // Business logic: Validate sufficient stock
            if (newStock < 0) {
                throw new Error(`Insufficient stock. Available: ${item.currentStock}, Requested: ${data.quantity}`)
            }
        } else if (data.type === 'ADJUSTMENT') {
            newStock = data.quantity
        }

        // If batch tracking is enabled, validate batch
        if (item.batchTracking && !data.batchId && data.type === 'OUT') {
            throw new Error('Batch ID is required for items with batch tracking')
        }

        // Create movement and update stock in transaction
        const [movement] = await db.$transaction([
            db.stockMovement.create({
                data: {
                    tenantId,
                    inventoryItemId: data.inventoryItemId,
                    ...(data.batchId && { batchId: data.batchId }), // Only include if provided
                    type: data.type,
                    quantity: data.quantity,
                    referenceType: data.referenceType,
                    referenceId: data.referenceId,
                    reason: data.reason,
                    notes: data.notes,
                    performedBy: data.performedBy
                }
            }),
            db.inventoryItem.update({
                where: { id: data.inventoryItemId },
                data: { currentStock: newStock }
            })
        ])

        // Update batch quantity if batch tracking
        if (data.batchId && (data.type === 'OUT' || data.type === 'WASTAGE')) {
            await db.inventoryBatch.update({
                where: { id: data.batchId },
                data: {
                    remainingQuantity: {
                        decrement: data.quantity
                    }
                }
            })
        }

        return movement
    }

    /**
     * Create inventory batch
     * 
     * @param tenantId - Tenant ID
     * @param data - Batch data
     * @returns Created batch
     */
    static async createBatch(
        tenantId: string,
        data: CreateBatchData
    ): Promise<InventoryBatch> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Verify item exists and has batch tracking
        const item = await this.findById(tenantId, data.inventoryItemId)
        if (!item) {
            throw new Error('Inventory item not found')
        }

        if (!item.batchTracking) {
            throw new Error('Batch tracking is not enabled for this item')
        }

        // Validate expiry date if expiry tracking is enabled
        if (item.expiryTracking && !data.expiryDate) {
            throw new Error('Expiry date is required for items with expiry tracking')
        }

        return db.inventoryBatch.create({
            data: {
                tenantId,
                inventoryItemId: data.inventoryItemId,
                batchNumber: data.batchNumber,
                lotNumber: data.lotNumber,
                quantity: data.quantity,
                remainingQuantity: data.quantity,
                manufacturingDate: data.manufacturingDate,
                expiryDate: data.expiryDate,
                unitCost: data.unitCost
            }
        })
    }

    /**
     * Get low stock items (currentStock <= minStock)
     * 
     * @param tenantId - Tenant ID
     * @returns Array of low stock items
     */
    static async getLowStockItems(tenantId: string): Promise<InventoryItem[]> {
        return this.findMany(tenantId, { lowStock: true })
    }

    /**
     * Get expiring items
     * 
     * @param tenantId - Tenant ID
     * @param days - Number of days (default: 30)
     * @returns Array of items with expiring batches
     */
    static async getExpiringItems(
        tenantId: string,
        days: number = 30
    ): Promise<InventoryItem[]> {
        return this.findMany(tenantId, { expiringIn: days })
    }

    /**
     * Get stock movement history
     * 
     * @param tenantId - Tenant ID
     * @param inventoryItemId - Item ID
     * @param limit - Number of records (default: 50)
     * @returns Array of stock movements
     */
    static async getStockHistory(
        tenantId: string,
        inventoryItemId: string,
        limit: number = 50
    ): Promise<StockMovement[]> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.stockMovement.findMany({
            where: {
                tenantId,
                inventoryItemId
            },
            orderBy: { createdAt: 'desc' },
            take: limit
        })
    }
}
