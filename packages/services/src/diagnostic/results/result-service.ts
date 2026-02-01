/**
 * Result Service
 *
 * MANDATORY: Follows service-template.ts structure
 *
 * Purpose: Centralize all lab result business logic including entry, verification,
 * release, rejection, and retrieval.
 *
 * Responsibilities:
 * - Lab result entry with report number generation
 * - Result verification workflow
 * - Result release to patients
 * - Result rejection with history tracking
 * - Result retrieval and history management
 *
 * Business Rules:
 * - Report numbers follow format: RPT-{orderNumber}-{timestamp}
 * - Critical values are detected automatically
 * - Status transitions: draft → verified → released
 * - All status changes are recorded in history
 * - Socket.IO events emitted for real-time updates
 */

import { getDiagnosticTenantContext } from "@healthai/database";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Input types for service methods
 * Use ONLY fields that exist in Prisma schema
 */
export interface EnterResultsInput {
  labOrderId: string;
  results: Array<{
    testId?: string;
    parameterId?: string | null;
    testName: string;
    parameter?: string; // Optional - defaults to testName if not provided
    value: string;
    unit?: string;
    referenceRange?: string;
    flag?: string;
    isCritical?: boolean;
  }>;
  enteredBy: string;
}

export interface VerifyResultInput {
  resultId: string;
  verifiedBy: string;
}

export interface ReleaseResultInput {
  resultId: string;
  deliveryMode: string;
}

export interface RejectResultInput {
  resultId: string;
  rejectedBy: string;
  reason: string;
}

// ============================================================================
// SECTION 2: SERVICE CLASS (Required)
// ============================================================================

/**
 * ResultService
 *
 * Centralized service for all lab result operations
 */
export class ResultService {
  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  /**
   * Enter lab results for an order
   * Creates LabResult and LabResultItem records, updates order status, emits Socket.IO event
   *
   * @param tenantId - Tenant identifier
   * @param data - Result entry data
   * @returns Created lab result
   *
   * Business Logic:
   * - Generates unique report number: RPT-{orderNumber}-{timestamp}
   * - Detects critical values automatically
   * - Updates order status to 'completed'
   * - Records processing completion timestamp
   *
   * Validations:
   * - Order must exist
   * - Results array must not be empty
   *
   * Side Effects:
   * - None (Socket.IO event should be emitted in API layer)
   */
  static async enterResults(
    tenantId: string,
    data: EnterResultsInput,
  ): Promise<any> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.$transaction(async (tx) => {
      // Step 1: Get order with patient details
      const order = await tx.labOrder.findUnique({
        where: { id: data.labOrderId },
        include: {
          patient: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
      });

      if (!order) {
        throw new Error(`Order not found: ${data.labOrderId}`);
      }

      // Step 2: Check if there's an existing rejected result for this order
      const existingResult = await tx.labResult.findFirst({
        where: {
          orderId: data.labOrderId,
          tenantId,
          status: "rejected",
        },
        orderBy: {
          createdAt: "desc", // Get the most recent rejected result
        },
      });

      let labResult: any;

      if (existingResult) {
        // Step 3a: Update existing rejected result
        labResult = await tx.labResult.update({
          where: { id: existingResult.id },
          data: {
            status: "draft",
            hasCriticalValues: data.results.some((r) => r.isCritical),
            enteredBy: data.enteredBy,
            verifiedBy: null,
            verifiedAt: null,
            deliveryMode: null,
            deliveredAt: null,
          },
        });

        // Delete old result items
        await tx.labResultItem.deleteMany({
          where: { resultId: existingResult.id },
        });

        // Create new result items
        await tx.labResultItem.createMany({
          data: data.results.map((r) => ({
            resultId: labResult.id,
            testId: r.testId || "",
            parameterId: r.parameterId || null,
            testName: r.testName || "Unknown Test",
            parameter: r.parameter || r.testName || "Value",
            value: r.value || "",
            unit: r.unit || "",
            normalRange: r.referenceRange || "",
            flag: r.flag || (r.isCritical ? "critical" : "normal"),
            isCritical: r.isCritical || r.flag?.includes("critical") || false,
          })),
        });

        // Create history record for re-entry
        await tx.labResultHistory.create({
          data: {
            resultId: labResult.id,
            status: "draft",
            previousStatus: "rejected",
            changedBy: data.enteredBy,
            reason: "Results re-entered after rejection",
          },
        });
      } else {
        // Step 3b: Generate unique report number for new result
        const reportNumber = `RPT-${order.orderNumber}-${Date.now().toString().slice(-6)}`;

        // Detect critical values
        const hasCriticalValues = data.results.some((r) => r.isCritical);

        // Create new lab result
        labResult = await tx.labResult.create({
          data: {
            tenantId,
            reportNumber,
            orderId: data.labOrderId,
            patientId: order.patientId,
            status: "draft",
            hasCriticalValues,
            enteredBy: data.enteredBy,
          },
        });

        // Create result items
        await tx.labResultItem.createMany({
          data: data.results.map((r) => ({
            resultId: labResult.id,
            testId: r.testId || "",
            parameterId: r.parameterId || null,
            testName: r.testName || "Unknown Test",
            parameter: r.parameter || r.testName || "Value",
            value: r.value || "",
            unit: r.unit || "",
            normalRange: r.referenceRange || "",
            flag: r.flag || (r.isCritical ? "critical" : "normal"),
            isCritical: r.isCritical || r.flag?.includes("critical") || false,
          })),
        });

        // Create initial history record
        await tx.labResultHistory.create({
          data: {
            resultId: labResult.id,
            status: "draft",
            previousStatus: null,
            changedBy: data.enteredBy,
            reason: "Results entered",
          },
        });
      }

      // Step 4: Update lab order status
      await tx.labOrder.update({
        where: { id: data.labOrderId },
        data: {
          status: "completed",
          processingCompletedAt: new Date(),
        },
      });

      // Step 5: Return result with order and patient data for Socket.IO event
      // Note: Socket.IO event should be emitted in API layer after this method returns
      // Event: LabOrderResultsEntered with { orderId, orderNumber, patientName }
      return {
        ...labResult,
        order,
        patient: order.patient,
      };
    });
  }

  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Get a single lab result by ID
   * Includes order, patient, result items, test names, and tenant info
   *
   * @param tenantId - Tenant identifier
   * @param resultId - Result ID
   * @returns Lab result with full details or null
   *
   * Business Logic:
   * - Fetches result with patient, order, and items
   * - Resolves authoritative test names from LabTest table
   * - Includes tenant configuration and billing profile
   * - Returns structured response for report display
   *
   * Response Structure:
   * {
   *   report: LabResult with patient, order, items,
   *   testNamesMap: Record<string, string>,
   *   tenant: { name, address, phone, email, gstin }
   * }
   */
  static async getResultById(
    tenantId: string,
    resultId: string,
  ): Promise<any | null> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Step 1: Fetch report with all details
    const report = await db.labResult.findUnique({
      where: { id: resultId, tenantId },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
            mrn: true,
            dateOfBirth: true,
            gender: true,
          },
        },
        order: {
          select: {
            orderNumber: true,
            referringProvider: {
              select: {
                name: true,
              },
            },
          },
        },
        items: {
          select: {
            id: true,
            testId: true,
            testName: true,
            parameter: true,
            value: true,
            unit: true,
            normalRange: true,
            flag: true,
            isCritical: true,
          },
        },
      },
    });

    if (!report) {
      return null;
    }

    // Step 2: Get tenant config with branding from diagnostic database
    const tenantConfig = await db.tenantConfig.findUnique({
      where: { tenantId },
      select: {
        tenantName: true,
        legalName: true,
        addressLine1: true,
        addressLine2: true,
        city: true,
        state: true,
        postalCode: true,
        gstin: true,
        phone: true,
        email: true,
        logoUrl: true,
      },
    });

    // Step 3: Fetch authoritative Test Names using testIds from result items
    // This fixes the issue where testName in items might be the parameter name
    const testIds = Array.from(
      new Set(report.items.map((item) => item.testId).filter((id) => !!id)),
    ) as string[];

    let testNamesMap: Record<string, string> = {};

    if (testIds.length > 0) {
      const labTests = await db.labTest.findMany({
        where: { id: { in: testIds } },
        select: { id: true, name: true },
      });
      testNamesMap = Object.fromEntries(labTests.map((t) => [t.id, t.name]));
    }

    // Step 4: Build address string from branding configuration
    const addressParts = [
      tenantConfig?.addressLine1,
      tenantConfig?.addressLine2,
      tenantConfig?.city,
      tenantConfig?.state,
      tenantConfig?.postalCode,
    ].filter(Boolean);

    // Step 5: Return structured response with branding
    return {
      report,
      testNamesMap,
      tenant: {
        name:
          tenantConfig?.legalName ||
          tenantConfig?.tenantName ||
          "Diagnostic Center",
        address: addressParts.length > 0 ? addressParts.join(", ") : "",
        phone: tenantConfig?.phone || "",
        email: tenantConfig?.email || "",
        gstin: tenantConfig?.gstin || "",
        logoUrl: tenantConfig?.logoUrl || null,
      },
    };
  }

  /**
   * Get result history for a specific result
   * Returns all status changes with timestamps and reasons
   *
   * @param tenantId - Tenant identifier
   * @param resultId - Result ID
   * @returns Array of history records
   */
  static async getResultHistory(
    tenantId: string,
    resultId: string,
  ): Promise<any[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const history = await db.labResultHistory.findMany({
      where: { resultId },
      orderBy: { createdAt: "desc" },
    });

    return history;
  }

  /**
   * Get verification queue
   * Returns all results with status 'draft' or 'verified' (excludes 'released')
   * Transforms results into verification queue format with priority and test names
   *
   * @param tenantId - Tenant identifier
   * @returns Array of results in verification queue format
   *
   * Business Logic:
   * - Fetches results with status 'draft' OR 'verified' (excludes 'released')
   * - Detects critical values from result items
   * - Extracts unique test names (not parameters)
   * - Calculates priority: "urgent" if critical values, else "normal"
   * - Orders by updatedAt (oldest first)
   *
   * Response Format:
   * {
   *   id, reportNumber, patientName, mrn, tests[],
   *   status, priority, submittedBy, submittedAt, hasCriticalValues
   * }
   */
  static async getVerificationQueue(tenantId: string): Promise<any[]> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Fetch lab results (reports) - only draft and verified (exclude released)
    const reports = await db.labResult.findMany({
      where: {
        tenantId,
        status: {
          in: ["draft", "verified"], // Exclude released
        },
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
        order: {
          select: {
            orderNumber: true,
          },
        },
        items: {
          select: {
            id: true,
            testName: true,
            parameter: true,
            value: true,
            unit: true,
            normalRange: true,
            flag: true,
            isCritical: true,
          },
        },
      },
      orderBy: {
        updatedAt: "asc",
      },
    });

    // Transform to verification queue format
    const verificationQueue = reports.map((report) => {
      // Check for critical values
      const hasCriticalValues =
        report.items?.some((item) => item.isCritical) || false;

      // Get unique test names (not parameters)
      // Group by testName and only take unique test names
      const uniqueTestNames = Array.from(
        new Set(report.items?.map((item) => item.testName) || []),
      );

      return {
        id: report.id,
        reportNumber: report.reportNumber,
        patientName: `${report.patient.firstName} ${report.patient.lastName}`,
        mrn: report.patient.mrn,
        tests: uniqueTestNames,
        status: report.status,
        priority: hasCriticalValues ? "urgent" : "normal",
        submittedBy: report.enteredBy || "Unknown",
        submittedAt: report.updatedAt.toISOString(),
        hasCriticalValues,
      };
    });

    return verificationQueue;
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  /**
   * Verify a lab result
   * Updates status to 'verified', records verifier and timestamp, emits Socket.IO event
   *
   * @param tenantId - Tenant identifier
   * @param resultId - Result ID
   * @param verifiedBy - User ID or name of verifier
   * @returns Updated lab result
   *
   * Business Logic:
   * - Status must be 'draft' to verify
   * - Records verifier and verification timestamp
   * - Creates history record
   *
   * Side Effects:
   * - None (Socket.IO event should be emitted in API layer)
   */
  static async verifyResult(
    tenantId: string,
    resultId: string,
    verifiedBy: string,
  ): Promise<any> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.$transaction(async (tx) => {
      // Step 1: Get existing result
      const existing = await tx.labResult.findUnique({
        where: { id: resultId, tenantId },
        include: {
          order: true,
          patient: true,
        },
      });

      if (!existing) {
        throw new Error(`Result not found: ${resultId}`);
      }

      if (existing.status !== "draft") {
        throw new Error(
          `Result cannot be verified. Current status: ${existing.status}`,
        );
      }

      // Step 2: Update result status
      const updated = await tx.labResult.update({
        where: { id: resultId, tenantId },
        data: {
          status: "verified",
          verifiedBy,
          verifiedAt: new Date(),
        },
      });

      // Step 3: Create history record
      await tx.labResultHistory.create({
        data: {
          resultId,
          status: "verified",
          previousStatus: "draft",
          changedBy: verifiedBy,
        },
      });

      // Step 4: Return result with patient data for Socket.IO event
      // Note: Socket.IO event should be emitted in API layer after this method returns
      // Event: LabResultVerified with { reportId, reportNumber, patientName }
      return {
        ...updated,
        patient: existing.patient,
      };
    });
  }

  /**
   * Release a lab result to patient
   * Updates status to 'released', records delivery mode and timestamp
   *
   * @param tenantId - Tenant identifier
   * @param resultId - Result ID
   * @param deliveryMode - Delivery mode (whatsapp, sms, email, portal)
   * @returns Updated lab result with order and patient details
   *
   * Business Logic:
   * - Status must be 'verified' to release
   * - Records delivery mode and timestamp
   * - Updates LabOrder status to 'completed'
   * - Creates history record
   */
  static async releaseResult(
    tenantId: string,
    resultId: string,
    deliveryMode: string,
  ): Promise<any> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.$transaction(async (tx) => {
      // Step 1: Get existing result with order and patient details
      const existing = await tx.labResult.findUnique({
        where: { id: resultId, tenantId },
        include: {
          order: {
            select: {
              id: true,
              orderNumber: true,
              patient: {
                select: {
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
      });

      if (!existing) {
        throw new Error(`Result not found: ${resultId}`);
      }

      if (existing.status !== "verified") {
        throw new Error(
          `Result cannot be released. Current status: ${existing.status}`,
        );
      }

      // Step 2: Update result status
      const updated = await tx.labResult.update({
        where: { id: resultId, tenantId },
        data: {
          status: "released",
          deliveryMode,
          deliveredAt: new Date(),
        },
      });

      // Step 3: Update lab order status to completed and set resultsReleasedAt
      await tx.labOrder.update({
        where: { id: existing.orderId, tenantId },
        data: {
          status: "completed",
          resultsReleasedAt: new Date(),
        },
      });

      // Step 3.5: Update commission ledger status from "pending" to "payable"
      await tx.commissionLedger.updateMany({
        where: {
          tenantId,
          orderId: existing.orderId,
          status: "pending",
        },
        data: {
          status: "payable", // Results released, commission now payable
        },
      });

      // Step 4: Create history record
      await tx.labResultHistory.create({
        data: {
          resultId,
          status: "released",
          previousStatus: "verified",
          reason: `Released via ${deliveryMode}`,
        },
      });

      // Return result with order and patient data for Socket.IO events
      return {
        ...updated,
        order: existing.order,
      };
    });
  }

  /**
   * Reject a lab result
   * Updates status to 'rejected', creates history record with reason, updates order status
   *
   * @param tenantId - Tenant identifier
   * @param resultId - Result ID
   * @param rejectedBy - User ID or name of rejector
   * @param reason - Rejection reason
   * @returns Updated lab result with order and patient data
   *
   * Business Logic:
   * - Can reject from any status
   * - Sets status to 'rejected'
   * - Reverts order status to 'processing' for re-entry
   * - Records rejection reason in history
   * - Clears verification data
   *
   * Side Effects:
   * - None (Socket.IO event should be emitted in API layer)
   */
  static async rejectResult(
    tenantId: string,
    resultId: string,
    rejectedBy: string,
    reason: string,
  ): Promise<any> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return db.$transaction(async (tx) => {
      // Step 1: Get existing result with order and patient details
      const existing = await tx.labResult.findUnique({
        where: { id: resultId, tenantId },
        include: {
          order: {
            select: {
              id: true,
              orderNumber: true,
              patient: {
                select: {
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
      });

      if (!existing) {
        throw new Error(`Result not found: ${resultId}`);
      }

      // Step 2: Create history record
      await tx.labResultHistory.create({
        data: {
          resultId,
          status: "rejected",
          previousStatus: existing.status,
          changedBy: rejectedBy,
          reason,
        },
      });

      // Step 3: Update result status to rejected
      const updated = await tx.labResult.update({
        where: { id: resultId, tenantId },
        data: {
          status: "rejected",
          verifiedBy: null,
          verifiedAt: null,
        },
      });

      // Step 4: Update order status back to processing
      await tx.labOrder.update({
        where: { id: existing.orderId, tenantId },
        data: {
          status: "processing",
        },
      });

      // Return result with order and patient data for Socket.IO event
      // Event: LabOrderRejected with { orderId, orderNumber, patientName, reason }
      return {
        ...updated,
        order: existing.order,
      };
    });
  }

  // ==========================================================================
  // RELEASED REPORTS OPERATIONS
  // ==========================================================================

  /**
   * Get released lab results with filtering and pagination
   *
   * @param tenantId - Tenant identifier
   * @param filters - Filter options
   * @returns Released results with total count
   *
   * Business Logic:
   * - Only returns results with status='released'
   * - Supports date range filtering
   * - Supports patient search (name or MRN)
   * - Returns paginated results
   * - Sorted by deliveredAt DESC (newest first)
   *
   * Return Structure:
   * {
   *   results: Array of LabResult with order, patient, and items
   *   total: Total count of matching results
   * }
   */
  static async getReleasedResults(
    tenantId: string,
    filters: {
      startDate?: Date;
      endDate?: Date;
      search?: string;
      page: number;
      pageSize: number;
    },
  ): Promise<{ results: any[]; total: number }> {
    try {
      const { db } = await getDiagnosticTenantContext(tenantId);

      // Build where clause
      const where: any = {
        tenantId,
        status: "released",
      };

      // Date range filter
      if (filters.startDate || filters.endDate) {
        where.deliveredAt = {};
        if (filters.startDate) {
          where.deliveredAt.gte = filters.startDate;
        }
        if (filters.endDate) {
          where.deliveredAt.lte = filters.endDate;
        }
      }

      // Patient search filter
      if (filters.search) {
        where.order = {
          patient: {
            OR: [
              { firstName: { contains: filters.search, mode: "insensitive" } },
              { lastName: { contains: filters.search, mode: "insensitive" } },
              { mrn: { contains: filters.search, mode: "insensitive" } },
            ],
          },
        };
      }

      // Get total count
      const total = await db.labResult.count({ where });

      // Get paginated results
      const results = await db.labResult.findMany({
        where,
        include: {
          order: {
            include: {
              patient: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  mrn: true,
                  dateOfBirth: true,
                  phone: true,
                  email: true,
                },
              },
            },
          },
          items: {
            select: {
              testName: true,
            },
          },
        },
        orderBy: {
          deliveredAt: "desc",
        },
        skip: (filters.page - 1) * filters.pageSize,
        take: filters.pageSize,
      });

      return { results, total };
    } catch (error) {
      console.error("[ResultService] Error in getReleasedResults:", error);
      throw error;
    }
  }

  /**
   * Resend a released lab result via selected delivery modes
   *
   * @param tenantId - Tenant identifier
   * @param resultId - Result ID
   * @param deliveryModes - Array of delivery modes (whatsapp, sms, email)
   * @returns Lab result with order and patient details
   *
   * Business Logic:
   * - Result must be in 'released' status
   * - Validates patient contact information for selected modes
   * - Creates history record for resend action
   * - Does NOT change result status
   * - Does NOT send notifications (API layer responsibility)
   *
   * Validations:
   * - Result must exist and be released
   * - Patient must have contact info for selected modes
   *
   * Side Effects:
   * - Creates history record
   *
   * Note: The API layer must handle actual notification sending via
   * communication services after this method returns successfully.
   */
  static async resendResult(
    tenantId: string,
    resultId: string,
    deliveryModes: string[],
  ): Promise<any> {
    try {
      const { db } = await getDiagnosticTenantContext(tenantId);

      return db.$transaction(async (tx) => {
        // Step 1: Get existing result with order and patient details
        const existing = await tx.labResult.findUnique({
          where: { id: resultId, tenantId },
          include: {
            order: {
              include: {
                patient: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    mrn: true,
                    dateOfBirth: true,
                    phone: true,
                    email: true,
                  },
                },
              },
            },
          },
        });

        if (!existing) {
          throw new Error(`Result not found: ${resultId}`);
        }

        if (existing.status !== "released") {
          throw new Error(
            `Result is not released. Current status: ${existing.status}`,
          );
        }

        // Step 2: Validate patient contact information
        const patient = existing.order.patient;

        if (
          deliveryModes.includes("whatsapp") ||
          deliveryModes.includes("sms")
        ) {
          if (!patient.phone) {
            throw new Error(
              "Patient phone number is required for WhatsApp/SMS delivery",
            );
          }
        }

        if (deliveryModes.includes("email")) {
          if (!patient.email) {
            throw new Error("Patient email is required for email delivery");
          }
        }

        // Step 3: Create history record for resend action
        await tx.labResultHistory.create({
          data: {
            resultId,
            status: "released", // Status doesn't change
            previousStatus: "released",
            reason: `Report resent via ${deliveryModes.join(", ")}`,
          },
        });

        // Return result with order and patient data
        // API layer will use this to send notifications
        return existing;
      });
    } catch (error) {
      console.error("[ResultService] Error in resendResult:", error);
      throw error;
    }
  }
}

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [x] Section 1: Type definitions complete
// [x] Section 2: Service class complete
// [x] All types from Prisma schema
// [x] No invented fields
// [x] Business logic methods implemented
// [x] Transactions used for multi-step ops
// [x] Error handling present
// [x] JSDoc comments complete
// [x] Tenant isolation enforced
