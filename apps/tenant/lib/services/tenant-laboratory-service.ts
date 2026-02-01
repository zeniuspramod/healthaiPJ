/**
 * Tenant Laboratory Service
 *
 * Purpose: Manage laboratory orders and results with tenant isolation (Tenant Portal Specific)
 *
 * Responsibilities:
 * - CRUD operations for lab orders
 * - Lab order search and filtering
 * - Order number generation
 * - Sample management
 * - Result management
 *
 * Business Rules:
 * - All operations must be tenant-isolated
 * - Order numbers must be unique
 * - Expected completion calculated from test turnaround times
 *
 * NOTE: This is the tenant portal-specific service. For shared services, see packages/services/src/
 */

import { getTenantContext } from "@healthai/database"

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

export interface CreateLabOrderInput {
  patientId: string
  doctorId?: string
  tests: string[] // Array of test IDs
  priority?: string
  clinicalNotes?: string
}

export interface UpdateLabOrderInput {
  status?: string
  priority?: string
  clinicalNotes?: string
  expectedCompletionDate?: Date | string
}

export interface LabOrderFilters {
  status?: string
  patientId?: string
  search?: string
  page?: number
  limit?: number
}

export interface LabOrderListResult {
  orders: any[]
  total: number
  page: number
  limit: number
  totalPages: number
}

// ============================================================================
// SECTION 2: SERVICE CLASS
// ============================================================================

/**
 * TenantLaboratoryService
 *
 * Handles all laboratory-related operations with tenant isolation (Tenant Portal Specific)
 */
export class TenantLaboratoryService {
  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  /**
   * Create a new lab order
   *
   * @param tenantId - Tenant identifier
   * @param data - Lab order data
   * @param userId - User ID (doctor creating the order)
   * @returns Created lab order
   */
  static async createOrder(tenantId: string, data: CreateLabOrderInput, userId: string): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    // Validate required fields
    if (!data.patientId || !data.tests || data.tests.length === 0) {
      throw new Error("Missing required fields: patientId and tests are required")
    }

    // Generate order number
    const orderCount = await db.labOrder.count({
      where: { tenantId },
    })
    const orderNumber = `LAB-${new Date().getFullYear()}-${String(orderCount + 1).padStart(6, "0")}`

    // Get test details to calculate expected completion
    const testDetails = await db.labTest.findMany({
      where: {
        id: { in: data.tests },
      },
    })

    const maxTurnaround = Math.max(...testDetails.map((t) => t.turnaround))
    const expectedCompletionDate = new Date()
    expectedCompletionDate.setHours(expectedCompletionDate.getHours() + maxTurnaround)

    // Create lab order
    const order = await db.labOrder.create({
      data: {
        tenantId,
        orderNumber,
        patientId: data.patientId,
        doctorId: data.doctorId || userId,
        orderDate: new Date(),
        status: "ordered",
        priority: data.priority || "routine",
        clinicalNotes: data.clinicalNotes,
        expectedCompletionDate,
        testCode: testDetails.map((t) => t.code).join(", "),
        testName: testDetails.map((t) => t.name).join(", "),
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            mrn: true,
          },
        },
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    return order
  }

  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Find lab order by ID
   *
   * @param tenantId - Tenant identifier
   * @param id - Lab order ID
   * @returns Lab order or null
   */
  static async findOrderById(tenantId: string, id: string): Promise<any | null> {
    const { db } = await getTenantContext(tenantId)

    const order = await db.labOrder.findFirst({
      where: { id, tenantId },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            mrn: true,
            dateOfBirth: true,
          },
        },
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        samples: true,
      },
    })

    return order
  }

  /**
   * Find multiple lab orders with filters and pagination
   *
   * @param tenantId - Tenant identifier
   * @param filters - Filter options
   * @returns Paginated lab order list
   */
  static async findManyOrders(tenantId: string, filters: LabOrderFilters = {}): Promise<LabOrderListResult> {
    const { db } = await getTenantContext(tenantId)

    const { status, patientId, search, page = 1, limit = 10 } = filters

    // Build where clause
    const where: any = { tenantId }

    if (status && status !== "all") {
      where.status = status
    }

    if (patientId) {
      where.patientId = patientId
    }

    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: "insensitive" } },
        {
          patient: {
            OR: [
              { firstName: { contains: search, mode: "insensitive" } },
              { lastName: { contains: search, mode: "insensitive" } },
              { mrn: { contains: search, mode: "insensitive" } },
            ],
          },
        },
      ]
    }

    // Execute queries in parallel
    const [total, orders] = await Promise.all([
      db.labOrder.count({ where }),
      db.labOrder.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { orderDate: "desc" },
        include: {
          patient: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              mrn: true,
              dateOfBirth: true,
            },
          },
          doctor: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
          samples: true,
        },
      }),
    ])

    return {
      orders,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    }
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  /**
   * Update lab order
   *
   * @param tenantId - Tenant identifier
   * @param id - Lab order ID
   * @param data - Update data
   * @returns Updated lab order
   */
  static async updateOrder(tenantId: string, id: string, data: UpdateLabOrderInput): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    // Verify order exists
    const existing = await this.findOrderById(tenantId, id)
    if (!existing) {
      throw new Error("Lab order not found")
    }

    // Prepare update data
    const updateData: any = { ...data }

    if (data.expectedCompletionDate) {
      updateData.expectedCompletionDate = new Date(data.expectedCompletionDate)
    }

    // Update order
    const updated = await db.labOrder.update({
      where: { id },
      data: updateData,
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            mrn: true,
          },
        },
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        samples: true,
      },
    })

    return updated
  }

  // ==========================================================================
  // DELETE OPERATIONS
  // ==========================================================================

  /**
   * Delete lab order
   *
   * @param tenantId - Tenant identifier
   * @param id - Lab order ID
   * @returns Deleted lab order
   */
  static async deleteOrder(tenantId: string, id: string): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    // Verify order exists
    const existing = await this.findOrderById(tenantId, id)
    if (!existing) {
      throw new Error("Lab order not found")
    }

    // Delete order
    const deleted = await db.labOrder.delete({
      where: { id },
    })

    return deleted
  }

  // ==========================================================================
  // BUSINESS LOGIC METHODS
  // ==========================================================================

  /**
   * Get lab order statistics
   *
   * @param tenantId - Tenant identifier
   * @returns Lab order statistics
   */
  static async getStatistics(tenantId: string): Promise<{
    total: number
    byStatus: Record<string, number>
    byPriority: Record<string, number>
  }> {
    const { db } = await getTenantContext(tenantId)

    const [total, byStatus, byPriority] = await Promise.all([
      db.labOrder.count({ where: { tenantId } }),
      db.labOrder.groupBy({
        by: ["status"],
        where: { tenantId },
        _count: true,
      }),
      db.labOrder.groupBy({
        by: ["priority"],
        where: { tenantId },
        _count: true,
      }),
    ])

    return {
      total,
      byStatus: Object.fromEntries(byStatus.map((s) => [s.status || "unknown", s._count])),
      byPriority: Object.fromEntries(byPriority.map((p) => [p.priority || "unknown", p._count])),
    }
  }

  /**
   * Get lab orders by patient
   *
   * @param tenantId - Tenant identifier
   * @param patientId - Patient ID
   * @param limit - Maximum results
   * @returns Array of lab orders
   */
  static async findOrdersByPatient(tenantId: string, patientId: string, limit: number = 10): Promise<any[]> {
    const { db } = await getTenantContext(tenantId)

    const orders = await db.labOrder.findMany({
      where: {
        tenantId,
        patientId,
      },
      take: limit,
      orderBy: { orderDate: "desc" },
      include: {
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        samples: true,
      },
    })

    return orders
  }

  /**
   * Get lab order by ID with full details (including results)
   *
   * @param tenantId - Tenant identifier
   * @param id - Lab order ID
   * @returns Lab order with full details or null
   */
  static async findOrderByIdWithDetails(tenantId: string, id: string): Promise<any | null> {
    const { db } = await getTenantContext(tenantId)

    const order = await db.labOrder.findFirst({
      where: { id, tenantId },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            mrn: true,
            dateOfBirth: true,
            gender: true,
          },
        },
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        samples: true,
        results: {
          include: {
            resultItems: true,
          },
        },
      },
    })

    return order
  }

  /**
   * Cancel lab order
   *
   * @param tenantId - Tenant identifier
   * @param id - Lab order ID
   * @returns Updated lab order
   */
  static async cancelOrder(tenantId: string, id: string): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    // Verify order exists
    const existing = await this.findOrderById(tenantId, id)
    if (!existing) {
      throw new Error("Lab order not found")
    }

    // Only allow cancellation if not completed
    if (existing.status === "completed") {
      throw new Error("Cannot cancel completed order")
    }

    // Update order status to cancelled
    const updated = await db.labOrder.update({
      where: { id },
      data: { status: "cancelled" },
    })

    return updated
  }

  /**
   * Collect sample for lab order
   *
   * @param tenantId - Tenant identifier
   * @param id - Lab order ID
   * @param collectedBy - Name of person collecting sample
   * @param notes - Optional notes
   * @returns Updated lab order
   */
  static async collectSample(tenantId: string, id: string, collectedBy: string, notes?: string): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    // Verify order exists
    const order = await this.findOrderById(tenantId, id)
    if (!order) {
      throw new Error("Lab order not found")
    }

    // Check if order is in correct status
    if (order.status !== "ordered") {
      throw new Error(`Cannot collect sample for order with status: ${order.status}`)
    }

    // Update order status and record collection details
    const updatedOrder = await db.labOrder.update({
      where: { id },
      data: {
        status: "sample-collected",
        collectionDate: new Date(),
        notes: notes ? `Sample collected by: ${collectedBy}. ${notes}` : `Sample collected by: ${collectedBy}`,
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            mrn: true,
          },
        },
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    return updatedOrder
  }

  /**
   * Update results and complete lab order
   *
   * @param tenantId - Tenant identifier
   * @param id - Lab order ID
   * @param results - Array of result items
   * @param reportedBy - Name of person reporting results
   * @param interpretation - Optional interpretation
   * @param criticalValues - Whether results contain critical values
   * @returns Updated lab order with results
   */
  static async updateResults(
    tenantId: string,
    id: string,
    results: Array<{
      parameter: string
      value: string
      unit?: string
      normalRange?: string
      flag?: string
    }>,
    reportedBy: string,
    interpretation?: string,
    criticalValues?: boolean
  ): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    // Verify order exists
    const order = await db.labOrder.findFirst({
      where: { id, tenantId },
      include: { patient: true },
    })

    if (!order) {
      throw new Error("Lab order not found")
    }

    // Check if order is in correct status (sample must be collected)
    if (order.status !== "sample-collected" && order.status !== "in-progress") {
      throw new Error(`Cannot update results for order with status: ${order.status}`)
    }

    // Create lab result with result items in a transaction
    const labResult = await db.$transaction(async (tx) => {
      // Create the lab result
      const result = await tx.labResult.create({
        data: {
          tenantId,
          labOrderId: id,
          testId: order.testCode,
          testName: order.testName,
          patientId: order.patientId,
          status: "completed",
          interpretation: interpretation || null,
          reportedBy,
          reportedDate: new Date(),
          criticalValues: criticalValues || false,
          resultItems: {
            create: results.map((item) => ({
              parameter: item.parameter,
              value: item.value,
              unit: item.unit || null,
              normalRange: item.normalRange || null,
              flag: item.flag || "normal",
            })),
          },
        },
        include: {
          resultItems: true,
        },
      })

      // Update order status to completed
      await tx.labOrder.update({
        where: { id },
        data: {
          status: "completed",
          resultDate: new Date(),
        },
      })

      return result
    })

    // Fetch updated order with all relations
    const updatedOrder = await db.labOrder.findUnique({
      where: { id },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            mrn: true,
          },
        },
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        results: {
          include: {
            resultItems: true,
          },
        },
      },
    })

    return updatedOrder
  }

  // ==========================================================================
  // LAB TEST OPERATIONS
  // ==========================================================================

  /**
   * Find all lab tests with filters
   *
   * @param tenantId - Tenant identifier
   * @param filters - Filter options
   * @returns Array of lab tests
   */
  static async findManyTests(
    tenantId: string,
    filters: {
      category?: string
      search?: string
    } = {}
  ): Promise<any[]> {
    const { db } = await getTenantContext(tenantId)

    const { category, search } = filters

    const where: any = { tenantId }

    if (category && category !== "all") {
      where.category = category
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { code: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ]
    }

    const tests = await db.labTest.findMany({
      where,
      orderBy: [{ category: "asc" }, { name: "asc" }],
    })

    return tests
  }

  /**
   * Create new lab test
   *
   * @param tenantId - Tenant identifier
   * @param data - Lab test data
   * @returns Created lab test
   */
  static async createTest(
    tenantId: string,
    data: {
      code: string
      name: string
      category: string
      sampleType: string
      description: string
      normalRange?: string
      unit?: string
      turnaroundTime: number
      price: number
      requiresFasting?: boolean
      instructions?: string
    }
  ): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    const test = await db.labTest.create({
      data: {
        tenantId,
        code: data.code,
        name: data.name,
        category: data.category,
        sampleType: data.sampleType,
        description: data.description,
        normalRange: data.normalRange,
        unit: data.unit,
        turnaround: data.turnaroundTime,
        price: data.price,
        requiresFasting: data.requiresFasting || false,
        instructions: data.instructions,
      },
    })

    return test
  }

  // ==========================================================================
  // LAB RESULT OPERATIONS
  // ==========================================================================

  /**
   * Find all lab results with filters
   *
   * @param tenantId - Tenant identifier
   * @param filters - Filter options
   * @returns Array of lab results
   */
  static async findManyResults(
    tenantId: string,
    filters: {
      status?: string
      patientId?: string
      criticalOnly?: boolean
    } = {}
  ): Promise<any[]> {
    const { db } = await getTenantContext(tenantId)

    const { status, patientId, criticalOnly } = filters

    const where: any = { tenantId }

    if (status && status !== "all") {
      where.status = status
    }

    if (patientId) {
      where.patientId = patientId
    }

    if (criticalOnly) {
      where.criticalValues = true
    }

    const results = await db.labResult.findMany({
      where,
      include: {
        labOrder: {
          include: {
            patient: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                mrn: true,
              },
            },
          },
        },
        resultItems: true,
      },
      orderBy: { resultDate: "desc" },
    })

    return results
  }

  /**
   * Create lab result
   *
   * @param tenantId - Tenant identifier
   * @param data - Lab result data
   * @returns Created lab result
   */
  static async createResult(
    tenantId: string,
    data: {
      labOrderId: string
      testId: string
      testName: string
      resultItems: Array<{
        parameter: string
        value: string
        unit?: string
        normalRange?: string
        flag?: string
        notes?: string
      }>
      interpretation?: string
      reportedBy: string
    }
  ): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    // Verify lab order exists
    const labOrder = await db.labOrder.findFirst({
      where: { id: data.labOrderId, tenantId },
      include: { patient: true },
    })

    if (!labOrder) {
      throw new Error("Lab order not found")
    }

    // Check if any result items have critical flags
    const hasCriticalValues = data.resultItems.some(
      (item) => item.flag === "critical-low" || item.flag === "critical-high"
    )

    // Create lab result with result items
    const result = await db.labResult.create({
      data: {
        tenantId,
        labOrderId: data.labOrderId,
        testId: data.testId,
        testName: data.testName,
        patientId: labOrder.patientId,
        resultDate: new Date(),
        status: "final",
        interpretation: data.interpretation,
        criticalValues: hasCriticalValues,
        reportedBy: data.reportedBy,
        reportedDate: new Date(),
        resultItems: {
          create: data.resultItems.map((item) => ({
            parameter: item.parameter,
            value: item.value,
            unit: item.unit,
            normalRange: item.normalRange,
            flag: item.flag,
            notes: item.notes,
          })),
        },
      },
      include: {
        resultItems: true,
        labOrder: {
          include: {
            patient: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                mrn: true,
              },
            },
          },
        },
      },
    })

    // Update lab order status to completed
    await db.labOrder.update({
      where: { id: data.labOrderId },
      data: { status: "completed" },
    })

    return result
  }
}
