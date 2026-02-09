/**
 * Billing Bridge Unit Tests
 * Location: apps/hospital/services/opd/shared/billing-bridge.test.ts
 *
 * Tests for BillingBridge: addConsultationCharge, addInvestigationCharges,
 * addPrescriptionCharges, carryForwardToIpd, plus pure helper computeGst
 * and BillingBridgeError class.
 *
 * @module BillingBridgeTests
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { BillingBridge, computeGst } from "./billing-bridge";
import {
  BillingBridgeError,
  BillingBridgeErrorCodes,
  isBillingBridgeError,
} from "./billing-bridge.errors";

// =============================================================================
// MOCKS
// =============================================================================

const mockInvoiceFindFirst = vi.fn();
const mockInvoiceCreate = vi.fn();
const mockInvoiceUpdate = vi.fn();
const mockLineItemCreate = vi.fn();
const mockLineItemAggregate = vi.fn();
const mockAppointmentFindFirst = vi.fn();
const mockPatientFindFirst = vi.fn();
const mockRateListItemFindFirst = vi.fn();
const mockPrescriptionFindMany = vi.fn();

vi.mock("@healthai/database", () => ({
  getHospitalTenantContext: vi.fn().mockResolvedValue({
    db: {
      invoice: {
        findFirst: (...args: unknown[]) => mockInvoiceFindFirst(...args),
        create: (...args: unknown[]) => mockInvoiceCreate(...args),
        update: (...args: unknown[]) => mockInvoiceUpdate(...args),
      },
      invoiceLineItem: {
        create: (...args: unknown[]) => mockLineItemCreate(...args),
        aggregate: (...args: unknown[]) => mockLineItemAggregate(...args),
      },
      appointment: {
        findFirst: (...args: unknown[]) => mockAppointmentFindFirst(...args),
      },
      patient: {
        findFirst: (...args: unknown[]) => mockPatientFindFirst(...args),
      },
      rateListItem: {
        findFirst: (...args: unknown[]) => mockRateListItemFindFirst(...args),
      },
      prescription: {
        findMany: (...args: unknown[]) => mockPrescriptionFindMany(...args),
      },
    },
  }),
}));

// =============================================================================
// TEST CONSTANTS
// =============================================================================

const TENANT_ID = "tenant-1";
const APPOINTMENT_ID = "apt_123";
const INVOICE_ID = "inv_001";
const ADMISSION_ID = "adm_456";

/** Sets up mocks for an existing DRAFT invoice */
function setupExistingInvoice(lineItemCount = 0): void {
  mockInvoiceFindFirst.mockResolvedValue({
    id: INVOICE_ID,
    _count: { lineItems: lineItemCount },
  });
}

/** Sets up mocks for no existing invoice (triggers creation) */
function setupNoExistingInvoice(): void {
  mockInvoiceFindFirst.mockResolvedValue(null);
  mockAppointmentFindFirst.mockResolvedValue({ patientId: "pat_1" });
  mockPatientFindFirst.mockResolvedValue({
    firstName: "John",
    lastName: "Doe",
  });
  mockInvoiceCreate.mockResolvedValue({ id: INVOICE_ID });
}

/** Creates a mock line item returned by Prisma create */
function createMockLineItem(overrides: Record<string, unknown> = {}) {
  return {
    id: "li_001",
    invoiceId: INVOICE_ID,
    itemNumber: 1,
    serviceName: "OPD Consultation Fee",
    serviceCode: "OPD-CONSULT",
    quantity: 1,
    unit: "per_service",
    unitPrice: 500,
    baseAmount: 500,
    netAmount: 500,
    isTaxable: false,
    hsnCode: null,
    gstRate: 0,
    totalGST: 0,
    totalAmount: 500,
    ...overrides,
  };
}

/** Sets up default aggregate mock for invoice total updates */
function setupDefaultAggregate(): void {
  mockLineItemAggregate.mockResolvedValue({
    _sum: { netAmount: 500, totalGST: 0, totalAmount: 500 },
  });
  mockInvoiceUpdate.mockResolvedValue({});
}

// =============================================================================
// TESTS — computeGst (pure function)
// =============================================================================

describe("computeGst", () => {
  it("should compute 18% GST split evenly between CGST and SGST", () => {
    const result = computeGst(1000, 18);

    expect(result.totalGST).toBe(180);
    expect(result.cgst).toBe(90);
    expect(result.sgst).toBe(90);
    expect(result.igst).toBe(0);
  });

  it("should return zero GST for 0% rate", () => {
    const result = computeGst(500, 0);

    expect(result.totalGST).toBe(0);
    expect(result.cgst).toBe(0);
    expect(result.sgst).toBe(0);
  });

  it("should handle 5% GST with proper rounding", () => {
    const result = computeGst(350, 5);

    expect(result.totalGST).toBe(17.5);
    expect(result.cgst).toBe(8.75);
    expect(result.sgst).toBe(8.75);
  });

  it("should handle odd GST amounts with rounding", () => {
    const result = computeGst(333, 12);

    // 333 * 0.12 = 39.96
    expect(result.totalGST).toBe(39.96);
    // Half = 19.98
    expect(result.cgst).toBe(19.98);
    expect(result.sgst).toBe(19.98);
  });

  it("should return zero for zero net amount", () => {
    const result = computeGst(0, 18);

    expect(result.totalGST).toBe(0);
    expect(result.cgst).toBe(0);
    expect(result.sgst).toBe(0);
  });
});

// =============================================================================
// TESTS — BillingBridgeError
// =============================================================================

describe("BillingBridgeError", () => {
  it("should create error with correct code and message", () => {
    const error = new BillingBridgeError(
      BillingBridgeErrorCodes.NF_APPOINTMENT_NOT_FOUND,
    );

    expect(error.code).toBe("HOSP_OPD_BILLING_NF_APPOINTMENT_NOT_FOUND");
    expect(error.message).toBe("Appointment not found for billing");
    expect(error.statusCode).toBe(404);
    expect(error.name).toBe("BillingBridgeError");
  });

  it("should derive 500 status for SYS errors", () => {
    const error = new BillingBridgeError(
      BillingBridgeErrorCodes.SYS_DATABASE_ERROR,
    );

    expect(error.statusCode).toBe(500);
  });

  it("should include details in toResponse()", () => {
    const error = new BillingBridgeError(
      BillingBridgeErrorCodes.NF_APPOINTMENT_NOT_FOUND,
      "Custom message",
      { appointmentId: "apt_1" },
    );

    const response = error.toResponse();

    expect(response.success).toBe(false);
    expect(response.error.code).toBe(
      "HOSP_OPD_BILLING_NF_APPOINTMENT_NOT_FOUND",
    );
    expect(response.error.message).toBe("Custom message");
    expect(response.error.details).toEqual({ appointmentId: "apt_1" });
    expect(response.error.timestamp).toBeDefined();
  });

  it("should be detected by isBillingBridgeError type guard", () => {
    const error = new BillingBridgeError(
      BillingBridgeErrorCodes.SYS_DATABASE_ERROR,
    );

    expect(isBillingBridgeError(error)).toBe(true);
    expect(isBillingBridgeError(new Error("generic"))).toBe(false);
  });
});

// =============================================================================
// TESTS — BillingBridge.addConsultationCharge
// =============================================================================

describe("BillingBridge.addConsultationCharge", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create a consultation charge line item on existing invoice", async () => {
    setupExistingInvoice(0);
    mockRateListItemFindFirst.mockResolvedValue(null);
    mockLineItemCreate.mockResolvedValue(createMockLineItem());
    setupDefaultAggregate();

    const result = await BillingBridge.addConsultationCharge(
      TENANT_ID,
      APPOINTMENT_ID,
      500,
    );

    expect(result.serviceName).toBe("OPD Consultation Fee");
    expect(result.serviceCode).toBe("OPD-CONSULT");
    expect(result.unitPrice).toBe(500);
    expect(result.totalAmount).toBe(500);
    expect(result.tenantId).toBe(TENANT_ID);
  });

  it("should create a new invoice when none exists", async () => {
    setupNoExistingInvoice();
    mockRateListItemFindFirst.mockResolvedValue(null);
    mockLineItemCreate.mockResolvedValue(createMockLineItem());
    setupDefaultAggregate();

    await BillingBridge.addConsultationCharge(TENANT_ID, APPOINTMENT_ID, 500);

    expect(mockInvoiceCreate).toHaveBeenCalledTimes(1);
    expect(mockLineItemCreate).toHaveBeenCalledTimes(1);
  });

  it("should use rate list price when available", async () => {
    setupExistingInvoice(0);
    mockRateListItemFindFirst.mockResolvedValue({
      basePrice: 600,
      unit: "per_service",
      quantity: 1,
      isTaxable: true,
      gstRate: 5,
      hsnCode: "9993",
      categoryId: "cat_1",
    });
    mockLineItemCreate.mockResolvedValue(
      createMockLineItem({ unitPrice: 600, isTaxable: true, gstRate: 5 }),
    );
    setupDefaultAggregate();

    const result = await BillingBridge.addConsultationCharge(
      TENANT_ID,
      APPOINTMENT_ID,
      500,
    );

    expect(result.unitPrice).toBe(600);
  });

  it("should throw when appointment not found during invoice creation", async () => {
    mockInvoiceFindFirst.mockResolvedValue(null);
    mockAppointmentFindFirst.mockResolvedValue(null);

    await expect(
      BillingBridge.addConsultationCharge(TENANT_ID, APPOINTMENT_ID, 500),
    ).rejects.toMatchObject({
      name: "BillingBridgeError",
      code: "HOSP_OPD_BILLING_NF_APPOINTMENT_NOT_FOUND",
    });
  });
});

// =============================================================================
// TESTS — BillingBridge.addInvestigationCharges
// =============================================================================

describe("BillingBridge.addInvestigationCharges", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return empty array for empty orders", async () => {
    const result = await BillingBridge.addInvestigationCharges(
      TENANT_ID,
      APPOINTMENT_ID,
      [],
    );

    expect(result).toEqual([]);
    expect(mockInvoiceFindFirst).not.toHaveBeenCalled();
  });

  it("should create one line item per order", async () => {
    setupExistingInvoice(1);
    mockRateListItemFindFirst.mockResolvedValue(null);
    mockLineItemCreate
      .mockResolvedValueOnce(
        createMockLineItem({ id: "li_1", serviceName: "CBC", itemNumber: 2 }),
      )
      .mockResolvedValueOnce(
        createMockLineItem({
          id: "li_2",
          serviceName: "X-Ray Chest",
          itemNumber: 3,
        }),
      );
    setupDefaultAggregate();

    const orders = [
      { orderType: "lab" as const, testName: "CBC", testCode: "LAB-CBC" },
      {
        orderType: "imaging" as const,
        testName: "X-Ray Chest",
        testCode: "IMG-XRAY",
      },
    ];

    const result = await BillingBridge.addInvestigationCharges(
      TENANT_ID,
      APPOINTMENT_ID,
      orders,
    );

    expect(result).toHaveLength(2);
    expect(result[0].serviceName).toBe("CBC");
    expect(result[1].serviceName).toBe("X-Ray Chest");
  });

  it("should use rate list pricing when available for orders", async () => {
    setupExistingInvoice(0);
    mockRateListItemFindFirst.mockResolvedValue({
      basePrice: 350,
      unit: "per_service",
      quantity: 1,
      isTaxable: true,
      gstRate: 5,
      hsnCode: "9993",
      categoryId: "cat_lab",
    });
    mockLineItemCreate.mockResolvedValue(
      createMockLineItem({ serviceName: "CBC", unitPrice: 350 }),
    );
    setupDefaultAggregate();

    const orders = [
      { orderType: "lab" as const, testName: "CBC", testCode: "LAB-CBC" },
    ];
    const result = await BillingBridge.addInvestigationCharges(
      TENANT_ID,
      APPOINTMENT_ID,
      orders,
    );

    expect(result[0].unitPrice).toBe(350);
  });
});

// =============================================================================
// TESTS — BillingBridge.addPrescriptionCharges
// =============================================================================

describe("BillingBridge.addPrescriptionCharges", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return empty array for empty prescription IDs", async () => {
    const result = await BillingBridge.addPrescriptionCharges(
      TENANT_ID,
      APPOINTMENT_ID,
      [],
    );

    expect(result).toEqual([]);
  });

  it("should create line items for each prescription", async () => {
    mockPrescriptionFindMany.mockResolvedValue([
      {
        id: "rx_1",
        medicationName: "Paracetamol 500mg",
        genericName: "Paracetamol",
        quantity: 10,
        quantityUnit: "tablets",
      },
      {
        id: "rx_2",
        medicationName: "Amoxicillin 250mg",
        genericName: null,
        quantity: 21,
        quantityUnit: "capsules",
      },
    ]);
    setupExistingInvoice(0);
    mockRateListItemFindFirst.mockResolvedValue(null);
    mockLineItemCreate
      .mockResolvedValueOnce(
        createMockLineItem({
          id: "li_1",
          serviceName: "Paracetamol 500mg",
          quantity: 10,
        }),
      )
      .mockResolvedValueOnce(
        createMockLineItem({
          id: "li_2",
          serviceName: "Amoxicillin 250mg",
          quantity: 21,
        }),
      );
    setupDefaultAggregate();

    const result = await BillingBridge.addPrescriptionCharges(
      TENANT_ID,
      APPOINTMENT_ID,
      ["rx_1", "rx_2"],
    );

    expect(result).toHaveLength(2);
    expect(result[0].serviceName).toBe("Paracetamol 500mg");
    expect(result[1].serviceName).toBe("Amoxicillin 250mg");
  });
});

// =============================================================================
// TESTS — BillingBridge.carryForwardToIpd
// =============================================================================

describe("BillingBridge.carryForwardToIpd", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should update invoice referenceId and type to IPD", async () => {
    mockInvoiceFindFirst.mockResolvedValue({ id: INVOICE_ID });
    mockInvoiceUpdate.mockResolvedValue({});

    await BillingBridge.carryForwardToIpd(
      TENANT_ID,
      APPOINTMENT_ID,
      ADMISSION_ID,
    );

    expect(mockInvoiceUpdate).toHaveBeenCalledWith({
      where: { id: INVOICE_ID },
      data: { referenceId: ADMISSION_ID, invoiceType: "ipd" },
    });
  });

  it("should silently return when no DRAFT invoice exists", async () => {
    mockInvoiceFindFirst.mockResolvedValue(null);

    await expect(
      BillingBridge.carryForwardToIpd(TENANT_ID, APPOINTMENT_ID, ADMISSION_ID),
    ).resolves.toBeUndefined();

    expect(mockInvoiceUpdate).not.toHaveBeenCalled();
  });
});
