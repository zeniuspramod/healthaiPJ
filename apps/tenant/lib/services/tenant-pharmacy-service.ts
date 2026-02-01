/**
 * Tenant Pharmacy Service
 *
 * Purpose: Manage pharmacy operations with tenant isolation (Tenant Portal Specific)
 *
 * Responsibilities:
 * - Medication inventory management
 * - Stock movement tracking
 * - Dispensing operations
 * - Prescription management
 *
 * Business Rules:
 * - All operations must be tenant-isolated
 * - Stock levels must be tracked accurately
 * - Stock movements must be recorded in transactions
 *
 * NOTE: This is the tenant portal-specific service. For shared services, see packages/services/src/
 */

import { getTenantContext } from "@healthai/database"

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

export interface StockMovementInput {
  medicationId: string
  type: string // 'purchase', 'dispensed', 'return', 'expired', 'adjustment'
  quantity: number
  notes?: string
}

export interface MedicationFilters {
  search?: string
  category?: string
  lowStock?: boolean
  page?: number
  limit?: number
}

export interface MedicationListResult {
  medications: any[]
  total: number
  page: number
  limit: number
  totalPages: number
}

// ============================================================================
// SECTION 2: SERVICE CLASS
// ============================================================================

/**
 * TenantPharmacyService
 *
 * Handles all pharmacy-related operations with tenant isolation (Tenant Portal Specific)
 */
export class TenantPharmacyService {
  // ==========================================================================
  // INVENTORY OPERATIONS
  // ==========================================================================

  /**
   * Get stock movements for a medication
   *
   * @param tenantId - Tenant identifier
   * @param medicationId - Medication ID
   * @returns Array of stock movements
   */
  static async getStockMovements(tenantId: string, medicationId: string): Promise<any[]> {
    const { db } = await getTenantContext(tenantId)

    const movements = await db.stockMovement.findMany({
      where: {
        tenantId,
        medicationId,
      },
      orderBy: {
        createdAt: "desc",
      },
    })

    return movements
  }

  /**
   * Create stock movement and update medication stock
   *
   * @param tenantId - Tenant identifier
   * @param data - Stock movement data
   * @returns Created stock movement
   */
  static async createStockMovement(tenantId: string, data: StockMovementInput): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    // Validate required fields
    if (!data.medicationId || !data.type || !data.quantity) {
      throw new Error("Missing required fields: medicationId, type, and quantity are required")
    }

    // Get medication
    const medication = await db.medication.findUnique({
      where: { id: data.medicationId },
    })

    if (!medication) {
      throw new Error("Medication not found")
    }

    // Calculate new stock
    let newStock = medication.stock
    const qty = typeof data.quantity === "string" ? parseInt(data.quantity) : data.quantity

    if (data.type === "purchase" || data.type === "return") {
      newStock += qty
    } else if (data.type === "dispensed" || data.type === "expired" || data.type === "adjustment") {
      newStock -= qty
    }

    if (newStock < 0) {
      throw new Error("Insufficient stock")
    }

    // Update medication and create movement in transaction
    const result = await db.$transaction([
      db.medication.update({
        where: { id: data.medicationId },
        data: {
          stock: newStock,
        },
      }),
      db.stockMovement.create({
        data: {
          tenantId,
          medicationId: data.medicationId,
          movementType: data.type,
          quantity: qty,
          previousStock: medication.stock,
          newStock,
          notes: data.notes,
        },
      }),
    ])

    return result[1] // Return the stock movement
  }

  // ==========================================================================
  // MEDICATION OPERATIONS
  // ==========================================================================

  /**
   * Find medication by ID
   *
   * @param tenantId - Tenant identifier
   * @param id - Medication ID
   * @returns Medication or null
   */
  static async findMedicationById(tenantId: string, id: string): Promise<any | null> {
    const { db } = await getTenantContext(tenantId)

    const medication = await db.medication.findFirst({
      where: { id, tenantId },
    })

    return medication
  }

  /**
   * Find multiple medications with filters and pagination
   *
   * @param tenantId - Tenant identifier
   * @param filters - Filter options
   * @returns Paginated medication list
   */
  static async findManyMedications(tenantId: string, filters: MedicationFilters = {}): Promise<MedicationListResult> {
    const { db } = await getTenantContext(tenantId)

    const { search, category, lowStock, page = 1, limit = 20 } = filters

    // Build where clause
    const where: any = { tenantId }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { genericName: { contains: search, mode: "insensitive" } },
        { manufacturer: { contains: search, mode: "insensitive" } },
      ]
    }

    if (category) {
      where.category = category
    }

    if (lowStock) {
      where.stock = { lte: db.medication.fields.reorderLevel }
    }

    // Execute queries in parallel
    const [total, medications] = await Promise.all([
      db.medication.count({ where }),
      db.medication.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { name: "asc" },
      }),
    ])

    return {
      medications,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    }
  }

  // ==========================================================================
  // BUSINESS LOGIC METHODS
  // ==========================================================================

  /**
   * Get pharmacy statistics
   *
   * @param tenantId - Tenant identifier
   * @returns Pharmacy statistics
   */
  static async getStatistics(tenantId: string): Promise<{
    totalMedications: number
    lowStockCount: number
    outOfStockCount: number
    totalValue: number
  }> {
    const { db } = await getTenantContext(tenantId)

    const medications = await db.medication.findMany({
      where: { tenantId },
      select: {
        stock: true,
        reorderLevel: true,
        price: true,
      },
    })

    const totalMedications = medications.length
    const lowStockCount = medications.filter((m) => m.stock <= m.reorderLevel).length
    const outOfStockCount = medications.filter((m) => m.stock === 0).length
    const totalValue = medications.reduce((sum, m) => sum + m.stock * m.price, 0)

    return {
      totalMedications,
      lowStockCount,
      outOfStockCount,
      totalValue,
    }
  }

  /**
   * Get low stock medications
   *
   * @param tenantId - Tenant identifier
   * @param limit - Maximum results
   * @returns Array of low stock medications
   */
  static async getLowStockMedications(tenantId: string, limit: number = 20): Promise<any[]> {
    const { db } = await getTenantContext(tenantId)

    const medications = await db.medication.findMany({
      where: {
        tenantId,
        stock: {
          lte: db.medication.fields.reorderLevel,
        },
      },
      take: limit,
      orderBy: { stock: "asc" },
    })

    return medications
  }

  /**
   * Get out of stock medications
   *
   * @param tenantId - Tenant identifier
   * @returns Array of out of stock medications
   */
  static async getOutOfStockMedications(tenantId: string): Promise<any[]> {
    const { db } = await getTenantContext(tenantId)

    const medications = await db.medication.findMany({
      where: {
        tenantId,
        stock: 0,
      },
      orderBy: { name: "asc" },
    })

    return medications
  }

  // ==========================================================================
  // MEDICATION CRUD OPERATIONS
  // ==========================================================================

  /**
   * Create a new medication with initial stock
   *
   * @param tenantId - Tenant identifier
   * @param data - Medication data
   * @returns Created medication
   */
  static async createMedication(
    tenantId: string,
    data: {
      name: string
      genericName?: string
      category: string
      manufacturer?: string
      dosageForm?: string
      strength?: string
      price: number
      stock: number
      reorderLevel: number
    }
  ): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    // Generate medication code
    const code = `MED-${Date.now()}-${Math.floor(Math.random() * 1000)}`

    // Create medication and initial stock movement in transaction
    const result = await db.$transaction([
      db.medication.create({
        data: {
          tenantId,
          name: data.name,
          genericName: data.genericName || data.name, // Use name as fallback
          code,
          category: data.category,
          manufacturer: data.manufacturer || "Unknown",
          dosageForm: data.dosageForm || "N/A",
          strength: data.strength || "N/A",
          price: data.price,
          stock: data.stock,
          reorderLevel: data.reorderLevel,
        },
      }),
    ])

    const medication = result[0]

    // Log initial stock movement
    await db.stockMovement.create({
      data: {
        tenantId,
        medicationId: medication.id,
        movementType: "purchase",
        quantity: data.stock,
        previousStock: 0,
        newStock: data.stock,
        notes: "Initial stock",
      },
    })

    return medication
  }

  // ==========================================================================
  // PRESCRIPTION OPERATIONS
  // ==========================================================================

  /**
   * Get all prescription orders
   *
   * @param tenantId - Tenant identifier
   * @returns Array of prescription orders with patient and doctor details
   */
  static async getPrescriptionOrders(tenantId: string): Promise<any[]> {
    const { db } = await getTenantContext(tenantId)

    const prescriptions = await db.prescriptionOrder.findMany({
      where: { tenantId },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
            mrn: true,
          },
        },
        doctor: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        medication: true,
      },
      orderBy: {
        prescribedDate: "desc",
      },
    })

    return prescriptions
  }

  /**
   * Get pending prescription orders for dispensing
   *
   * @param tenantId - Tenant identifier
   * @returns Array of pending prescription orders
   */
  static async getPendingPrescriptionOrders(tenantId: string): Promise<any[]> {
    const { db } = await getTenantContext(tenantId)

    const orders = await db.prescriptionOrder.findMany({
      where: {
        tenantId,
        status: "pending",
      },
      include: {
        medication: true,
        patient: true,
        doctor: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    })

    return orders
  }

  /**
   * Dispense a prescription order
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Prescription order ID
   * @param dispensedBy - User ID who dispensed
   * @returns Success status
   */
  static async dispensePrescriptionOrder(
    tenantId: string,
    orderId: string,
    dispensedBy: string
  ): Promise<{ success: boolean }> {
    const { db } = await getTenantContext(tenantId)

    // Get order with medication details
    const order = await db.prescriptionOrder.findFirst({
      where: { id: orderId, tenantId },
      include: { medication: true },
    })

    if (!order) {
      throw new Error("Order not found")
    }

    if (order.status !== "pending") {
      throw new Error("Order already processed")
    }

    if (!order.medication || !order.medicationId) {
      throw new Error("Medication not found")
    }

    // Check stock
    if (order.medication.stock < order.quantity) {
      throw new Error("Insufficient stock")
    }

    // Process dispensing in a transaction
    await db.$transaction([
      // Update order status
      db.prescriptionOrder.update({
        where: { id: orderId },
        data: {
          status: "dispensed",
          dispensedDate: new Date(),
          dispensedBy,
        },
      }),
      // Update medication stock
      db.medication.update({
        where: { id: order.medicationId },
        data: {
          stock: { decrement: order.quantity },
        },
      }),
      // Log stock movement
      db.stockMovement.create({
        data: {
          tenantId,
          medicationId: order.medicationId,
          movementType: "dispensed",
          quantity: order.quantity,
          previousStock: order.medication.stock,
          newStock: order.medication.stock - order.quantity,
          notes: `Dispensed for Order #${order.id.slice(-6)}`,
        },
      }),
    ])

    return { success: true }
  }

  // ==========================================================================
  // TRANSACTION OPERATIONS
  // ==========================================================================

  /**
   * Get pharmacy transactions (invoices)
   *
   * @param tenantId - Tenant identifier
   * @returns Array of transactions with patient details
   */
  static async getTransactions(tenantId: string): Promise<any[]> {
    const { db } = await getTenantContext(tenantId)

    const transactions = await db.invoice.findMany({
      where: { tenantId },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    })

    return transactions
  }

  /**
   * Create a pharmacy transaction (invoice)
   *
   * @param tenantId - Tenant identifier
   * @param data - Transaction data
   * @returns Created invoice
   */
  static async createTransaction(
    tenantId: string,
    data: {
      patientId: string
      items: Array<{
        description: string
        quantity: number
        unitPrice: number
      }>
      totalAmount: number
    }
  ): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    const invoice = await db.invoice.create({
      data: {
        tenantId,
        patientId: data.patientId,
        status: "paid",
        invoiceNumber: `INV-${Date.now()}`,
        invoiceDate: new Date(),
        dueDate: new Date(),
        totalAmount: data.totalAmount,
        paidAmount: data.totalAmount,
        items: data.items.map((item) => ({
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.quantity * item.unitPrice,
        })),
      },
    })

    return invoice
  }

  /**
   * Create a pharmacy sale with stock management
   *
   * @param tenantId - Tenant identifier
   * @param userId - User creating the sale
   * @param data - Sale data
   * @returns Created transaction with items
   */
  static async createSale(
    tenantId: string,
    userId: string,
    data: {
      patientId: string
      items: Array<{
        medicationId: string
        quantity: number
        batchNumber?: string
      }>
      paymentMethod: string
      notes?: string
      prescriptionId?: string
      transactionType?: string
      taxRate: number
    }
  ): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    // Use transaction to ensure data consistency
    const result = await db.$transaction(async (tx: any) => {
      // Check stock availability and get medication details
      const medicationDetails = []
      for (const item of data.items) {
        const medication = await tx.medication.findFirst({
          where: { id: item.medicationId, tenantId },
        })

        if (!medication) {
          throw new Error(`Medication not found: ${item.medicationId}`)
        }

        // Check stock availability
        if (medication.stock < item.quantity) {
          throw new Error(
            `Insufficient stock for ${medication.name}. Available: ${medication.stock}, Requested: ${item.quantity}`
          )
        }

        medicationDetails.push({
          ...medication,
          requestedQuantity: item.quantity,
          batchNumber: item.batchNumber,
        })
      }

      // Calculate totals
      let subtotal = 0
      const transactionItems = medicationDetails.map((med: any) => {
        const itemTotal = med.price * med.requestedQuantity
        subtotal += itemTotal
        return {
          medicationId: med.id,
          medicationName: med.name,
          batchNumber: med.batchNumber || null,
          quantity: med.requestedQuantity,
          unitPrice: med.price,
          total: itemTotal,
        }
      })

      const tax = subtotal * data.taxRate
      const total = subtotal + tax

      // Create pharmacy transaction
      const transaction = await tx.pharmacyTransaction.create({
        data: {
          tenantId,
          patientId: data.patientId,
          dispensedBy: userId,
          prescriptionOrderId: data.prescriptionId || null,
          transactionDate: new Date(),
          transactionType: data.transactionType || "sale",
          subtotal,
          tax,
          total,
          paymentMethod: data.paymentMethod,
          paymentStatus: "completed",
          notes: data.notes || null,
          items: {
            create: transactionItems,
          },
        },
        include: {
          items: true,
          patient: true,
          dispensedByUser: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      })

      // Update medication stock and create stock movements
      for (const med of medicationDetails) {
        const newStock = (med as any).stock - (med as any).requestedQuantity

        // Update medication stock
        await tx.medication.update({
          where: { id: (med as any).id },
          data: {
            stock: newStock,
          },
        })

        // Create stock movement record
        await tx.stockMovement.create({
          data: {
            tenantId,
            medicationId: (med as any).id,
            movementType: "dispensed",
            quantity: (med as any).requestedQuantity,
            previousStock: (med as any).stock,
            newStock,
            notes: `Sale - Transaction #${transaction.id.substring(0, 8)}`,
          },
        })
      }

      return transaction
    })

    return result
  }
}
