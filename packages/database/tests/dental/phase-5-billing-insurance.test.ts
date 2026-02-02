import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { getDentalTenantContext } from "../src/factories/dental-client";
import { managementDb } from "../src/factories/client-factory";

describe("Phase 5: Billing & Insurance Models", () => {
  let tenantId: string;
  let patientId: string;
  let dentalInsuranceId: string;
  let insuranceClaimId: string;
  let paymentId: string;
  let paymentPlanId: string;

  beforeAll(async () => {
    // Create test tenant in management database
    const timestamp = Date.now();
    const testEmail = `phase5-test-${timestamp}@example.com`;

    const testTenant = await managementDb.tenant.create({
      data: {
        name: "Phase 5 Test Practice",
        type: "dental",
        email: testEmail,
        phone: "+1234567890",
        subdomain: `phase5-test-${timestamp}`,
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
        firstName: "Sarah",
        lastName: "Johnson",
        dateOfBirth: new Date("1988-03-20"),
        gender: "female",
        phone: "555-0300",
        email: `sarah.johnson.${timestamp}@example.com`,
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
  // DENTAL INSURANCE TESTS
  // ============================================

  describe("Dental Insurance Management", () => {
    it("should create DentalInsurance with coverage details", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const insurance = await db.dentalInsurance.create({
        data: {
          tenantId,
          patientId,
          insuranceProvider: "delta_dental",
          providerName: "Delta Dental",
          policyNumber: "DD-123456789",
          groupNumber: "GRP-001",
          subscriberName: "Sarah Johnson",
          subscriberRelationship: "self",
          annualMaximum: 2000.0,
          annualMaximumUsed: 500.0,
          annualMaximumRemaining: 1500.0,
          deductible: 50.0,
          deductibleMet: 50.0,
          deductibleRemaining: 0.0,
          preventiveCoverage: 100,
          basicCoverage: 80,
          majorCoverage: 50,
          orthodonticCoverage: 0,
          planEffectiveDate: new Date("2024-01-01"),
          planExpirationDate: new Date("2024-12-31"),
          verificationStatus: "verified",
          isPrimary: true,
          isActive: true,
        },
      });

      expect(insurance).toBeDefined();
      expect(insurance.policyNumber).toBe("DD-123456789");
      expect(insurance.annualMaximumRemaining).toBe(1500.0);
      expect(insurance.preventiveCoverage).toBe(100);
      dentalInsuranceId = insurance.id;
    });

    it("should create InsuranceVerificationLog", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const verificationLog = await db.insuranceVerificationLog.create({
        data: {
          tenantId,
          dentalInsuranceId,
          verificationMethod: "api",
          verificationStatus: "verified",
          responseData: {
            eligibility: "active",
            benefits: {
              annualMaximum: 2000.0,
              deductible: 50.0,
            },
          },
          responseTime: 1250,
          benefitsRetrieved: true,
          annualMaximum: 2000.0,
          annualMaximumUsed: 500.0,
          deductible: 50.0,
          deductibleMet: 50.0,
          isCached: false,
        },
      });

      expect(verificationLog).toBeDefined();
      expect(verificationLog.verificationStatus).toBe("verified");
      expect(verificationLog.benefitsRetrieved).toBe(true);
    });

    it("should create PatientInsuranceEstimate", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const estimate = await db.patientInsuranceEstimate.create({
        data: {
          tenantId,
          patientId,
          dentalInsuranceId,
          procedureCode: "D2740",
          procedureName: "Crown - porcelain fused to metal",
          toothNumber: 14,
          procedureFee: 1200.0,
          insuranceCoverage: 600.0,
          patientResponsibility: 600.0,
          deductibleApplied: 0.0,
          copayAmount: 0.0,
          isPreAuthorized: false,
          isAccurate: true,
          accuracyConfidence: 0.95,
        },
      });

      expect(estimate).toBeDefined();
      expect(estimate.procedureFee).toBe(1200.0);
      expect(estimate.insuranceCoverage).toBe(600.0);
      expect(estimate.patientResponsibility).toBe(600.0);
    });

    it("should create PatientCostComparison", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const comparison = await db.patientCostComparison.create({
        data: {
          tenantId,
          patientId,
          procedureCode: "D2740",
          procedureName: "Crown - porcelain fused to metal",
          practiceFee: 1200.0,
          marketAverage: 1150.0,
          marketLow: 900.0,
          marketHigh: 1500.0,
          marketPercentile: 55,
          dataSource: "FairHealthConsumer",
          zipCode: "94102",
        },
      });

      expect(comparison).toBeDefined();
      expect(comparison.practiceFee).toBe(1200.0);
      expect(comparison.marketPercentile).toBe(55);
    });
  });

  // ============================================
  // INSURANCE CLAIMS TESTS
  // ============================================

  describe("Insurance Claims Management", () => {
    it("should create InsuranceClaim with line items", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const claim = await db.insuranceClaim.create({
        data: {
          tenantId,
          patientId,
          dentalInsuranceId,
          claimNumber: `CLM-${Date.now()}`,
          serviceDate: new Date("2024-03-15"),
          status: "draft",
          totalCharges: 1200.0,
          balance: 1200.0,
          providerId: "provider-123",
          isAiOptimized: false,
        },
      });

      expect(claim).toBeDefined();
      expect(claim.status).toBe("draft");
      expect(claim.totalCharges).toBe(1200.0);
      insuranceClaimId = claim.id;
    });

    it("should add ClaimLineItem to claim", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const lineItem = await db.claimLineItem.create({
        data: {
          tenantId,
          insuranceClaimId,
          procedureCode: "D2740",
          procedureName: "Crown - porcelain fused to metal",
          toothNumber: 14,
          surfaces: "Full coverage",
          serviceDate: new Date("2024-03-15"),
          fee: 1200.0,
          isApproved: false,
          isDenied: false,
        },
      });

      expect(lineItem).toBeDefined();
      expect(lineItem.procedureCode).toBe("D2740");
      expect(lineItem.fee).toBe(1200.0);
    });

    it("should submit claim with AI optimization", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const updatedClaim = await db.insuranceClaim.update({
        where: { id: insuranceClaimId },
        data: {
          status: "submitted",
          submittedDate: new Date(),
          submissionMethod: "electronic",
          isAiOptimized: true,
          aiModelVersion: "claim-optimizer-v2.1",
          aiSuggestions: [
            { suggestion: "Added supporting documentation", applied: true },
            { suggestion: "Optimized CDT code selection", applied: true },
          ],
          rejectionProbability: 0.12,
        },
      });

      expect(updatedClaim.status).toBe("submitted");
      expect(updatedClaim.isAiOptimized).toBe(true);
      expect(updatedClaim.rejectionProbability).toBe(0.12);
    });

    it("should handle claim rejection and appeal", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const rejectedClaim = await db.insuranceClaim.update({
        where: { id: insuranceClaimId },
        data: {
          status: "rejected",
          isRejected: true,
          rejectionDate: new Date(),
          rejectionReason: "Missing pre-authorization",
          rejectionCode: "PA-001",
        },
      });

      expect(rejectedClaim.isRejected).toBe(true);
      expect(rejectedClaim.rejectionCode).toBe("PA-001");

      // Appeal the claim
      const appealedClaim = await db.insuranceClaim.update({
        where: { id: insuranceClaimId },
        data: {
          isAppealed: true,
          appealDate: new Date(),
          appealNotes:
            "Pre-authorization was obtained, reference number: PA-12345",
        },
      });

      expect(appealedClaim.isAppealed).toBe(true);
    });
  });

  // ============================================
  // PAYMENT MANAGEMENT TESTS
  // ============================================

  describe("Payment Management", () => {
    it("should create Payment with card details", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const payment = await db.payment.create({
        data: {
          tenantId,
          patientId,
          paymentMethod: "card",
          amount: 600.0,
          referenceNumber: "TXN-123456",
          cardLast4: "4242",
          cardBrand: "Visa",
          cardToken: "tok_visa_4242",
          status: "paid",
          processedDate: new Date(),
          allocations: [{ invoiceId: "INV-001", amount: 600.0 }],
          isAutomated: false,
        },
      });

      expect(payment).toBeDefined();
      expect(payment.amount).toBe(600.0);
      expect(payment.status).toBe("paid");
      expect(payment.cardLast4).toBe("4242");
      paymentId = payment.id;
    });

    it("should create PaymentPlan with auto-payment", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const paymentPlan = await db.paymentPlan.create({
        data: {
          tenantId,
          patientId,
          planName: "Crown Payment Plan",
          totalAmount: 1200.0,
          downPayment: 300.0,
          financedAmount: 900.0,
          numberOfPayments: 6,
          paymentAmount: 150.0,
          paymentFrequency: "monthly",
          interestRate: 0.0,
          totalInterest: 0.0,
          setupFee: 0.0,
          lateFee: 25.0,
          startDate: new Date("2024-04-01"),
          endDate: new Date("2024-09-01"),
          nextPaymentDate: new Date("2024-04-01"),
          status: "active",
          amountRemaining: 900.0,
          autoPayEnabled: true,
          autoPayCardToken: "tok_visa_4242",
          autoPayDay: 1,
        },
      });

      expect(paymentPlan).toBeDefined();
      expect(paymentPlan.financedAmount).toBe(900.0);
      expect(paymentPlan.autoPayEnabled).toBe(true);
      paymentPlanId = paymentPlan.id;
    });

    it("should create PaymentPlanSchedule entries", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const schedules: Awaited<
        ReturnType<typeof db.paymentPlanSchedule.create>
      >[] = [];
      for (let i = 1; i <= 6; i++) {
        const dueDate = new Date("2024-04-01");
        dueDate.setMonth(dueDate.getMonth() + (i - 1));

        const schedule = await db.paymentPlanSchedule.create({
          data: {
            tenantId,
            paymentPlanId,
            paymentNumber: i,
            dueDate,
            amount: 150.0,
            isPaid: false,
          },
        });
        schedules.push(schedule);
      }

      expect(schedules.length).toBe(6);
      expect(schedules[0].paymentNumber).toBe(1);
      expect(schedules[0].amount).toBe(150.0);
    });

    it("should track payment plan payment", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      // Get first schedule
      const schedules = await db.paymentPlanSchedule.findMany({
        where: { paymentPlanId },
        orderBy: { paymentNumber: "asc" },
      });

      // Mark first payment as paid
      const updatedSchedule = await db.paymentPlanSchedule.update({
        where: { id: schedules[0].id },
        data: {
          isPaid: true,
          paidDate: new Date(),
          paidAmount: 150.0,
          paymentId,
        },
      });

      expect(updatedSchedule.isPaid).toBe(true);
      expect(updatedSchedule.paidAmount).toBe(150.0);

      // Update payment plan
      await db.paymentPlan.update({
        where: { id: paymentPlanId },
        data: {
          paymentsCompleted: 1,
          amountPaid: 150.0,
          amountRemaining: 750.0,
          nextPaymentDate: new Date("2024-05-01"),
        },
      });
    });

    it("should create CollectionAction for late payment", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const collectionAction = await db.collectionAction.create({
        data: {
          tenantId,
          patientId,
          paymentPlanId,
          actionType: "reminder",
          actionTaken: "Sent automated payment reminder via SMS",
          escalationLevel: 1,
          nextEscalationDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          performedBy: "system",
        },
      });

      expect(collectionAction).toBeDefined();
      expect(collectionAction.actionType).toBe("reminder");
      expect(collectionAction.escalationLevel).toBe(1);
    });

    it("should create PatientFinancialProfile", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const financialProfile = await db.patientFinancialProfile.create({
        data: {
          tenantId,
          patientId,
          totalPaid: 750.0,
          totalOwed: 750.0,
          onTimePayments: 1,
          latePayments: 0,
          missedPayments: 0,
          creditScore: 85,
          paymentReliability: "good",
          collectionStatus: "current",
          daysOverdue: 0,
          inCollections: false,
          requiresDepositForAppointments: false,
          requiresPaymentPlan: false,
        },
      });

      expect(financialProfile).toBeDefined();
      expect(financialProfile.creditScore).toBe(85);
      expect(financialProfile.paymentReliability).toBe("good");
    });
  });

  // ============================================
  // PROPERTY-BASED TESTS
  // ============================================

  describe("Property Tests: Financial Consistency", () => {
    it("Property: Insurance coverage + patient responsibility = procedure fee", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const estimates = await db.patientInsuranceEstimate.findMany({
        where: { tenantId },
      });

      for (const estimate of estimates) {
        const calculatedTotal =
          estimate.insuranceCoverage + estimate.patientResponsibility;
        expect(calculatedTotal).toBeCloseTo(estimate.procedureFee, 2);
      }
    });

    it("Property: Payment plan payments sum to financed amount", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const plan = await db.paymentPlan.findUnique({
        where: { id: paymentPlanId },
        include: { schedules: true },
      });

      expect(plan).toBeDefined();

      const totalScheduledPayments = plan!.schedules.reduce(
        (sum, schedule) => sum + schedule.amount,
        0,
      );

      expect(totalScheduledPayments).toBeCloseTo(plan!.financedAmount, 2);
    });

    it("Property: Claim total charges = sum of line item fees", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const claim = await db.insuranceClaim.findUnique({
        where: { id: insuranceClaimId },
        include: { lineItems: true },
      });

      expect(claim).toBeDefined();

      const sumOfLineItems = claim!.lineItems.reduce(
        (sum, item) => sum + item.fee,
        0,
      );

      expect(sumOfLineItems).toBeCloseTo(claim!.totalCharges, 2);
    });
  });
});
