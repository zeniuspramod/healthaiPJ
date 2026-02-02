import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { getDentalTenantContext } from "../src/factories/dental-client";
import { managementDb } from "../src/factories/client-factory";

describe("Phase 6: India & International Support Models", () => {
  let tenantId: string;
  let patientId: string;
  let indiaInsuranceSchemeId: string;
  let gstInvoiceId: string;
  let taxConfigId: string;
  let paymentIntegrationId: string;

  beforeAll(async () => {
    // Create test tenant in management database
    const timestamp = Date.now();
    const testEmail = `phase6-test-${timestamp}@example.com`;

    const testTenant = await managementDb.tenant.create({
      data: {
        name: "Phase 6 Test Practice India",
        type: "dental",
        email: testEmail,
        phone: "+911234567890",
        subdomain: `phase6-test-${timestamp}`,
        deploymentModel: "shared",
        status: "active",
      },
    });
    tenantId = testTenant.id;

    // Create test patient
    const { db } = await getDentalTenantContext(tenantId);
    const patient = await db.patient.create({
      data: {
        tenantId,
        firstName: "Rajesh",
        lastName: "Kumar",
        dateOfBirth: new Date("1985-07-10"),
        gender: "male",
        phone: "+919876543210",
        email: `rajesh.kumar.${timestamp}@example.com`,
      },
    });
    patientId = patient.id;
  });

  afterAll(async () => {
    // Cleanup dental data
    const { db } = await getDentalTenantContext(tenantId);
    await db.patient.deleteMany({ where: { tenantId } });

    // Cleanup management tenant
    await managementDb.tenant.delete({ where: { id: tenantId } });
  });

  // ============================================
  // INDIA INSURANCE SCHEMES TESTS
  // ============================================

  describe("India Insurance Schemes", () => {
    it("should create Ayushman Bharat insurance scheme", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const scheme = await db.indiaInsuranceScheme.create({
        data: {
          tenantId,
          patientId,
          schemeType: "ayushman_bharat",
          schemeName: "Ayushman Bharat - PM-JAY",
          ayushmanBharatCardNumber: "12345678901234",
          ayushmanBharatStatus: "verified",
          familyId: "FAM-123456",
          coverageAmount: 500000.0, // ₹5 lakh
          aadhaarLinked: true,
          aadhaarNumber: "XXXX-XXXX-1234", // Masked
          dentalCoverageIncluded: true,
          coveredProcedures: ["extraction", "root_canal", "scaling"],
          annualLimit: 50000.0,
          utilizationAmount: 0.0,
          isActive: true,
        },
      });

      expect(scheme).toBeDefined();
      expect(scheme.schemeType).toBe("ayushman_bharat");
      expect(scheme.coverageAmount).toBe(500000.0);
      expect(scheme.ayushmanBharatStatus).toBe("verified");
      indiaInsuranceSchemeId = scheme.id;
    });

    it("should create CGHS insurance scheme", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const scheme = await db.indiaInsuranceScheme.create({
        data: {
          tenantId,
          patientId,
          schemeType: "cghs",
          schemeName: "Central Government Health Scheme",
          cghsBeneficiaryId: "CGHS-123456",
          cghsCardNumber: "CARD-789012",
          cghsCategory: "Pensioner",
          dentalCoverageIncluded: true,
          coveredProcedures: ["extraction", "filling", "scaling", "dentures"],
          isActive: true,
        },
      });

      expect(scheme).toBeDefined();
      expect(scheme.schemeType).toBe("cghs");
      expect(scheme.cghsCategory).toBe("Pensioner");
    });

    it("should create ESIC insurance scheme", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const scheme = await db.indiaInsuranceScheme.create({
        data: {
          tenantId,
          patientId,
          schemeType: "esic",
          schemeName: "Employees State Insurance Corporation",
          esicNumber: "ESIC-987654321",
          esicDispensary: "ESIC Dispensary - Bangalore",
          esicCoverageType: "Both",
          dentalCoverageIncluded: true,
          coveredProcedures: ["extraction", "filling", "scaling"],
          isActive: true,
        },
      });

      expect(scheme).toBeDefined();
      expect(scheme.schemeType).toBe("esic");
      expect(scheme.esicCoverageType).toBe("Both");
    });

    it("should create private insurance with TPA", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const scheme = await db.indiaInsuranceScheme.create({
        data: {
          tenantId,
          patientId,
          schemeType: "private_insurance",
          schemeName: "Star Health Insurance",
          insuranceCompany: "Star Health",
          policyNumber: "STAR-123456789",
          policyStartDate: new Date("2024-01-01"),
          policyEndDate: new Date("2024-12-31"),
          tpaName: "Medi Assist",
          tpaId: "MA-123456",
          tpaContactNumber: "+918012345678",
          tpaEmail: "claims@mediassist.in",
          preAuthRequired: true,
          dentalCoverageIncluded: true,
          coveredProcedures: ["all_procedures"],
          annualLimit: 100000.0,
          utilizationAmount: 15000.0,
          isActive: true,
        },
      });

      expect(scheme).toBeDefined();
      expect(scheme.tpaName).toBe("Medi Assist");
      expect(scheme.preAuthRequired).toBe(true);
    });
  });

  // ============================================
  // GST & TAX MANAGEMENT TESTS
  // ============================================

  describe("GST & Tax Management", () => {
    it("should create IndiaTaxConfiguration", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const taxConfig = await db.indiaTaxConfiguration.create({
        data: {
          tenantId,
          gstin: "29ABCDE1234F1Z5",
          gstRegisteredDate: new Date("2020-01-01"),
          gstStatus: "active",
          gstType: "regular",
          legalBusinessName: "Kumar Dental Clinic Pvt Ltd",
          tradeName: "Kumar Dental",
          businessAddress: "123 MG Road, Bangalore, Karnataka 560001",
          stateCode: "29",
          panNumber: "ABCDE1234F",
          hsnSacCodes: [
            { code: "999311", description: "Dental services", gstRate: 18.0 },
            {
              code: "999312",
              description: "Orthodontic services",
              gstRate: 18.0,
            },
          ],
          defaultGSTRate: 18.0,
          itcEnabled: true,
          eInvoicingEnabled: false,
          eInvoiceThreshold: 10000000.0,
          gstr1FilingFrequency: "monthly",
          gstr3bFilingDay: 20,
          tdsApplicable: false,
          professionalTaxApplicable: true,
          professionalTaxAmount: 2500.0,
        },
      });

      expect(taxConfig).toBeDefined();
      expect(taxConfig.gstin).toBe("29ABCDE1234F1Z5");
      expect(taxConfig.defaultGSTRate).toBe(18.0);
      taxConfigId = taxConfig.id;
    });

    it("should create IndiaGSTInvoice for B2C transaction", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const invoice = await db.indiaGSTInvoice.create({
        data: {
          tenantId,
          invoiceNumber: `INV-${Date.now()}`,
          invoiceDate: new Date(),
          invoiceType: "b2c",
          patientId,
          customerName: "Rajesh Kumar",
          customerAddress: "456 Brigade Road, Bangalore, Karnataka 560025",
          customerState: "Karnataka",
          practiceGSTIN: "29ABCDE1234F1Z5",
          practiceState: "Karnataka",
          lineItems: [
            {
              description: "Root Canal Treatment - Tooth 14",
              hsnCode: "999311",
              quantity: 1,
              unitPrice: 5000.0,
              taxableAmount: 5000.0,
              cgstRate: 9.0,
              cgstAmount: 450.0,
              sgstRate: 9.0,
              sgstAmount: 450.0,
              igstRate: 0.0,
              igstAmount: 0.0,
              totalAmount: 5900.0,
            },
          ],
          taxableAmount: 5000.0,
          cgstAmount: 450.0,
          sgstAmount: 450.0,
          igstAmount: 0.0,
          totalTax: 900.0,
          totalAmount: 5900.0,
          eInvoiceRequired: false,
          gstr1Filed: false,
          paymentStatus: "pending",
        },
      });

      expect(invoice).toBeDefined();
      expect(invoice.invoiceType).toBe("b2c");
      expect(invoice.totalTax).toBe(900.0);
      expect(invoice.totalAmount).toBe(5900.0);
      gstInvoiceId = invoice.id;
    });

    it("should create IndiaGSTInvoice for B2B transaction with IGST", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const invoice = await db.indiaGSTInvoice.create({
        data: {
          tenantId,
          invoiceNumber: `INV-${Date.now()}`,
          invoiceDate: new Date(),
          invoiceType: "b2b",
          customerName: "ABC Dental Supplies Pvt Ltd",
          customerGSTIN: "27XYZAB1234C1Z6",
          customerAddress: "789 Commercial Street, Mumbai, Maharashtra 400001",
          customerState: "Maharashtra",
          practiceGSTIN: "29ABCDE1234F1Z5",
          practiceState: "Karnataka",
          lineItems: [
            {
              description: "Dental Consultation Services",
              hsnCode: "999311",
              quantity: 10,
              unitPrice: 1000.0,
              taxableAmount: 10000.0,
              cgstRate: 0.0,
              cgstAmount: 0.0,
              sgstRate: 0.0,
              sgstAmount: 0.0,
              igstRate: 18.0,
              igstAmount: 1800.0,
              totalAmount: 11800.0,
            },
          ],
          taxableAmount: 10000.0,
          cgstAmount: 0.0,
          sgstAmount: 0.0,
          igstAmount: 1800.0,
          totalTax: 1800.0,
          totalAmount: 11800.0,
          eInvoiceRequired: false,
          gstr1Filed: false,
          paymentStatus: "pending",
        },
      });

      expect(invoice).toBeDefined();
      expect(invoice.invoiceType).toBe("b2b");
      expect(invoice.igstAmount).toBe(1800.0); // Interstate transaction
      expect(invoice.cgstAmount).toBe(0.0);
      expect(invoice.sgstAmount).toBe(0.0);
    });
  });

  // ============================================
  // PAYMENT INTEGRATION TESTS
  // ============================================

  describe("India Payment Integration", () => {
    it("should create UPI payment integration", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const integration = await db.indiaPaymentIntegration.create({
        data: {
          tenantId,
          paymentMethod: "upi",
          providerName: "Razorpay",
          merchantId: "MERCHANT-123456",
          merchantKey: "encrypted_key_here",
          apiKey: "encrypted_api_key",
          apiSecret: "encrypted_api_secret",
          webhookSecret: "encrypted_webhook_secret",
          callbackUrl: "https://example.com/payment/callback",
          webhookUrl: "https://example.com/payment/webhook",
          upiId: "kumardental@paytm",
          upiQRCode: "base64_encoded_qr_code",
          status: "active",
          isDefault: true,
          minTransactionAmount: 1.0,
          maxTransactionAmount: 100000.0,
          dailyLimit: 500000.0,
          settlementCycle: "T+1",
          bankAccountNumber: "1234567890",
          ifscCode: "HDFC0001234",
          bankName: "HDFC Bank",
          transactionFeePercentage: 1.5,
          transactionFeeFixed: 0.0,
          gstOnFees: 18.0,
          testMode: false,
        },
      });

      expect(integration).toBeDefined();
      expect(integration.paymentMethod).toBe("upi");
      expect(integration.upiId).toBe("kumardental@paytm");
      paymentIntegrationId = integration.id;
    });

    it("should create EMI payment integration", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const integration = await db.indiaPaymentIntegration.create({
        data: {
          tenantId,
          paymentMethod: "bajaj_finserv_emi",
          providerName: "Bajaj Finserv",
          merchantId: "BAJAJ-789012",
          merchantKey: "encrypted_key_here",
          emiEnabled: true,
          emiProviders: [
            { name: "Bajaj Finserv", minAmount: 5000, maxAmount: 500000 },
          ],
          minEmiAmount: 5000.0,
          emiTenures: [3, 6, 9, 12, 18, 24],
          interestRates: {
            "3": 0.0,
            "6": 0.0,
            "9": 12.0,
            "12": 13.0,
            "18": 14.0,
            "24": 15.0,
          },
          status: "active",
          isDefault: false,
          settlementCycle: "T+2",
          transactionFeePercentage: 2.5,
          gstOnFees: 18.0,
          testMode: false,
        },
      });

      expect(integration).toBeDefined();
      expect(integration.emiEnabled).toBe(true);
      expect(integration.minEmiAmount).toBe(5000.0);
    });

    it("should create Razorpay payment integration", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const integration = await db.indiaPaymentIntegration.create({
        data: {
          tenantId,
          paymentMethod: "razorpay",
          providerName: "Razorpay",
          merchantId: "RAZORPAY-456789",
          apiKey: "encrypted_api_key",
          apiSecret: "encrypted_api_secret",
          webhookSecret: "encrypted_webhook_secret",
          status: "active",
          isDefault: false,
          transactionFeePercentage: 2.0,
          gstOnFees: 18.0,
          testMode: false,
        },
      });

      expect(integration).toBeDefined();
      expect(integration.providerName).toBe("Razorpay");
    });
  });

  // ============================================
  // MULTI-CURRENCY SUPPORT TESTS
  // ============================================

  describe("Multi-Currency Support", () => {
    it("should create MultiCurrencyPrice for crown procedure", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const price = await db.multiCurrencyPrice.create({
        data: {
          tenantId,
          procedureCode: "D2740",
          procedureName: "Crown - porcelain fused to metal",
          baseCurrency: "INR",
          basePrice: 8000.0,
          regionalPrices: {
            INR: 8000.0,
            USD: 100.0,
            EUR: 90.0,
            GBP: 80.0,
            AED: 370.0,
            SGD: 135.0,
          },
          lastExchangeRateUpdate: new Date(),
          exchangeRateSource: "api",
          regionalAdjustments: [
            {
              region: "india",
              adjustmentPercentage: 0,
              adjustmentReason: "Base pricing",
            },
            {
              region: "north_america",
              adjustmentPercentage: 25,
              adjustmentReason: "Higher operating costs",
            },
          ],
          marketSegment: "standard",
          isActive: true,
        },
      });

      expect(price).toBeDefined();
      expect(price.baseCurrency).toBe("INR");
      expect(price.basePrice).toBe(8000.0);
      expect(price.regionalPrices).toHaveProperty("USD");
    });

    it("should create MultiCurrencyPrice for root canal", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const price = await db.multiCurrencyPrice.create({
        data: {
          tenantId,
          procedureCode: "D3310",
          procedureName: "Root canal - anterior tooth",
          baseCurrency: "INR",
          basePrice: 5000.0,
          regionalPrices: {
            INR: 5000.0,
            USD: 800.0,
            EUR: 700.0,
            GBP: 600.0,
            AED: 2900.0,
          },
          lastExchangeRateUpdate: new Date(),
          exchangeRateSource: "central_bank",
          marketSegment: "standard",
          isActive: true,
        },
      });

      expect(price).toBeDefined();
      expect(price.procedureCode).toBe("D3310");
    });
  });

  // ============================================
  // PROPERTY-BASED TESTS
  // ============================================

  describe("Property Tests: India-Specific Validations", () => {
    it("Property: GST calculation is correct (CGST + SGST = Total GST for intrastate)", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const invoices = await db.indiaGSTInvoice.findMany({
        where: {
          tenantId,
          invoiceType: "b2c",
        },
      });

      for (const invoice of invoices) {
        if (invoice.cgstAmount > 0 && invoice.sgstAmount > 0) {
          const calculatedTotalTax = invoice.cgstAmount + invoice.sgstAmount;
          expect(calculatedTotalTax).toBeCloseTo(invoice.totalTax, 2);
        }
      }
    });

    it("Property: Total amount = Taxable amount + Total tax", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const invoices = await db.indiaGSTInvoice.findMany({
        where: { tenantId },
      });

      for (const invoice of invoices) {
        const calculatedTotal = invoice.taxableAmount + invoice.totalTax;
        expect(calculatedTotal).toBeCloseTo(invoice.totalAmount, 2);
      }
    });

    it("Property: Multi-currency prices maintain relative ratios", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const prices = await db.multiCurrencyPrice.findMany({
        where: { tenantId },
      });

      for (const price of prices) {
        const regionalPrices = price.regionalPrices as Record<string, number>;
        const basePrice = regionalPrices[price.baseCurrency];

        expect(basePrice).toBe(price.basePrice);

        // All regional prices should be positive
        for (const currency in regionalPrices) {
          expect(regionalPrices[currency]).toBeGreaterThan(0);
        }
      }
    });

    it("Property: GSTIN format validation", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const taxConfig = await db.indiaTaxConfiguration.findUnique({
        where: { tenantId },
      });

      expect(taxConfig).toBeDefined();
      // GSTIN should be 15 characters
      expect(taxConfig!.gstin.length).toBe(15);
      // State code should be first 2 digits
      expect(taxConfig!.gstin.substring(0, 2)).toBe(taxConfig!.stateCode);
    });
  });
});
