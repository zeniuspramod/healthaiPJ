import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { getDentalTenantContext } from "../../src/factories/dental-client";
import { managementDb } from "../../src/factories/client-factory";

describe("Phase 8: Patient Engagement & Communication Models", () => {
  let tenantId: string;
  let patientId: string;
  let portalAccessId: string;
  let educationContentId: string;

  beforeAll(async () => {
    // Create test tenant in management database
    const timestamp = Date.now();
    const testEmail = `phase8-test-${timestamp}@example.com`;

    const testTenant = await managementDb.tenant.create({
      data: {
        name: "Phase 8 Test Practice",
        type: "dental",
        email: testEmail,
        phone: "+1234567890",
        subdomain: `phase8-test-${timestamp}`,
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
        dateOfBirth: new Date("1988-06-15"),
        gender: "female",
        phone: "555-0500",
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
  // PATIENT PORTAL ACCESS TESTS
  // ============================================

  describe("Patient Portal Access", () => {
    it("should create PatientPortalAccess with basic authentication", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const portalAccess = await db.patientPortalAccess.create({
        data: {
          tenantId,
          patientId,
          username: `sarah.johnson.${Date.now()}`,
          passwordHash: "hashed_password_here",
          passwordSalt: "random_salt_here",
          twoFactorEnabled: false,
          twoFactorMethod: "none",
          canViewRecords: true,
          canDownloadRecords: true,
          canShareRecords: true,
          canBookAppointments: true,
          canCancelAppointments: true,
          canViewBilling: true,
          canMakePayments: true,
          isActive: true,
        },
      });

      expect(portalAccess).toBeDefined();
      expect(portalAccess.username).toContain("sarah.johnson");
      expect(portalAccess.twoFactorEnabled).toBe(false);
      expect(portalAccess.canViewRecords).toBe(true);
      portalAccessId = portalAccess.id;
    });

    it("should enable two-factor authentication", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const updated = await db.patientPortalAccess.update({
        where: { id: portalAccessId },
        data: {
          twoFactorEnabled: true,
          twoFactorMethod: "authenticator_app",
          twoFactorSecret: "encrypted_totp_secret",
          backupCodes: ["code1", "code2", "code3", "code4", "code5"],
        },
      });

      expect(updated.twoFactorEnabled).toBe(true);
      expect(updated.twoFactorMethod).toBe("authenticator_app");
      expect(updated.backupCodes).toHaveLength(5);
    });

    it("should track login attempts and lockout", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const updated = await db.patientPortalAccess.update({
        where: { id: portalAccessId },
        data: {
          lastLoginDate: new Date(),
          lastLoginIP: "192.168.1.100",
          failedLoginAttempts: 3,
          accountLocked: true,
          lockoutUntil: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
        },
      });

      expect(updated.failedLoginAttempts).toBe(3);
      expect(updated.accountLocked).toBe(true);
      expect(updated.lockoutUntil).toBeDefined();
    });

    it("should manage portal permissions", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const updated = await db.patientPortalAccess.update({
        where: { id: portalAccessId },
        data: {
          canDownloadRecords: false,
          canShareRecords: false,
          canMakePayments: false,
        },
      });

      expect(updated.canDownloadRecords).toBe(false);
      expect(updated.canShareRecords).toBe(false);
      expect(updated.canMakePayments).toBe(false);
      expect(updated.canViewRecords).toBe(true); // Still true
    });
  });

  // ============================================
  // PATIENT RECORD SHARE TESTS
  // ============================================

  describe("Patient Record Sharing", () => {
    it("should create PatientRecordShare with email method", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const recordShare = await db.patientRecordShare.create({
        data: {
          tenantId,
          patientId,
          patientPortalAccessId: portalAccessId,
          recipientName: "Dr. Smith",
          recipientEmail: "dr.smith@example.com",
          shareMethod: "email",
          sharedRecords: [
            { type: "tooth_chart", id: "chart-123" },
            { type: "xray", id: "xray-456" },
            { type: "treatment_plan", id: "plan-789" },
          ],
          isActive: true,
        },
      });

      expect(recordShare).toBeDefined();
      expect(recordShare.shareMethod).toBe("email");
      expect(recordShare.recipientEmail).toBe("dr.smith@example.com");
      expect(recordShare.sharedRecords).toHaveLength(3);
    });

    it("should create PatientRecordShare with secure link", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const linkExpiry = new Date();
      linkExpiry.setDate(linkExpiry.getDate() + 7); // 7 days

      const recordShare = await db.patientRecordShare.create({
        data: {
          tenantId,
          patientId,
          patientPortalAccessId: portalAccessId,
          recipientName: "Insurance Company",
          shareMethod: "secure_link",
          sharedRecords: [
            { type: "clinical_note", id: "note-123" },
            { type: "treatment_plan", id: "plan-456" },
          ],
          secureToken: `secure_${Date.now()}_${Math.random().toString(36).substring(7)}`,
          linkExpiry,
          linkPassword: "hashed_password",
          maxDownloads: 3,
          downloadCount: 0,
          isActive: true,
        },
      });

      expect(recordShare).toBeDefined();
      expect(recordShare.shareMethod).toBe("secure_link");
      expect(recordShare.secureToken).toBeDefined();
      expect(recordShare.maxDownloads).toBe(3);
      expect(recordShare.linkExpiry).toBeDefined();
    });

    it("should track downloads for secure link", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const recordShares = await db.patientRecordShare.findMany({
        where: {
          patientId,
          shareMethod: "secure_link",
        },
      });

      const updated = await db.patientRecordShare.update({
        where: { id: recordShares[0].id },
        data: {
          downloadCount: 1,
          downloads: [
            {
              timestamp: new Date().toISOString(),
              ipAddress: "203.0.113.45",
              userAgent: "Mozilla/5.0",
            },
          ],
        },
      });

      expect(updated.downloadCount).toBe(1);
      expect(updated.downloads).toHaveLength(1);
    });

    it("should revoke record share", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const recordShares = await db.patientRecordShare.findMany({
        where: { patientId },
      });

      const revoked = await db.patientRecordShare.update({
        where: { id: recordShares[0].id },
        data: {
          isActive: false,
          revokedDate: new Date(),
          revokedBy: "provider-123",
        },
      });

      expect(revoked.isActive).toBe(false);
      expect(revoked.revokedDate).toBeDefined();
      expect(revoked.revokedBy).toBe("provider-123");
    });
  });

  // ============================================
  // PATIENT PORTAL ACTIVITY TESTS
  // ============================================

  describe("Patient Portal Activity Tracking", () => {
    it("should log successful login activity", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const activity = await db.patientPortalActivity.create({
        data: {
          tenantId,
          patientId,
          patientPortalAccessId: portalAccessId,
          activityType: "login",
          description: "Successful login",
          ipAddress: "192.168.1.100",
          userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
          location: "New York, NY",
          isSuspicious: false,
        },
      });

      expect(activity).toBeDefined();
      expect(activity.activityType).toBe("login");
      expect(activity.isSuspicious).toBe(false);
    });

    it("should log failed login attempt", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const activity = await db.patientPortalActivity.create({
        data: {
          tenantId,
          patientId,
          patientPortalAccessId: portalAccessId,
          activityType: "failed_login",
          description: "Failed login attempt - incorrect password",
          ipAddress: "203.0.113.45",
          userAgent: "Mozilla/5.0",
          isSuspicious: true,
          suspicionReason: "Multiple failed attempts from unknown IP",
        },
      });

      expect(activity).toBeDefined();
      expect(activity.activityType).toBe("failed_login");
      expect(activity.isSuspicious).toBe(true);
      expect(activity.suspicionReason).toContain("Multiple failed attempts");
    });

    it("should log record viewing activity", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const activity = await db.patientPortalActivity.create({
        data: {
          tenantId,
          patientId,
          patientPortalAccessId: portalAccessId,
          activityType: "view_record",
          description: "Viewed tooth chart",
          entityType: "tooth_chart",
          entityId: "chart-123",
          ipAddress: "192.168.1.100",
          userAgent: "Mozilla/5.0",
          isSuspicious: false,
        },
      });

      expect(activity).toBeDefined();
      expect(activity.activityType).toBe("view_record");
      expect(activity.entityType).toBe("tooth_chart");
      expect(activity.entityId).toBe("chart-123");
    });

    it("should log appointment booking activity", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const activity = await db.patientPortalActivity.create({
        data: {
          tenantId,
          patientId,
          patientPortalAccessId: portalAccessId,
          activityType: "book_appointment",
          description: "Booked cleaning appointment",
          entityType: "appointment",
          entityId: "appt-456",
          ipAddress: "192.168.1.100",
          userAgent: "Mozilla/5.0",
          isSuspicious: false,
        },
      });

      expect(activity).toBeDefined();
      expect(activity.activityType).toBe("book_appointment");
    });
  });

  // ============================================
  // PATIENT EDUCATION CONTENT TESTS
  // ============================================

  describe("Patient Education Content", () => {
    it("should create PatientEducationContent with video format", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const content = await db.patientEducationContent.create({
        data: {
          tenantId,
          title: "How to Brush Your Teeth Properly",
          description: "A comprehensive guide to proper brushing technique",
          contentFormat: "video",
          language: "en",
          contentUrl: "https://videos.example.com/brushing-guide.mp4",
          thumbnailUrl: "https://videos.example.com/brushing-thumb.jpg",
          duration: 180, // 3 minutes
          readingLevel: "middle_school",
          readabilityScore: 65.5,
          category: "Preventive Care",
          tags: ["brushing", "oral_hygiene", "prevention"],
          procedureCodes: ["D1110", "D1120"],
          isActive: true,
        },
      });

      expect(content).toBeDefined();
      expect(content.contentFormat).toBe("video");
      expect(content.duration).toBe(180);
      expect(content.readingLevel).toBe("middle_school");
      educationContentId = content.id;
    });

    it("should create PatientEducationContent with multi-language support", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const content = await db.patientEducationContent.create({
        data: {
          tenantId,
          title: "Understanding Root Canal Treatment",
          description: "What to expect during root canal therapy",
          contentFormat: "article",
          language: "en",
          translations: {
            es: {
              title: "Comprendiendo el Tratamiento de Conducto",
              description: "Qué esperar durante la terapia de conducto",
              contentUrl: "https://articles.example.com/root-canal-es.html",
            },
            hi: {
              title: "रूट कैनाल उपचार को समझना",
              description: "रूट कैनाल थेरेपी के दौरान क्या उम्मीद करें",
              contentUrl: "https://articles.example.com/root-canal-hi.html",
            },
          },
          contentUrl: "https://articles.example.com/root-canal-en.html",
          readingLevel: "high_school",
          readabilityScore: 58.2,
          category: "Treatment Procedures",
          tags: ["root_canal", "endodontics", "pain_management"],
          procedureCodes: ["D3310", "D3320"],
          isActive: true,
        },
      });

      expect(content).toBeDefined();
      expect(content.translations).toBeDefined();
      expect(content.language).toBe("en");
    });

    it("should track engagement metrics", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const updated = await db.patientEducationContent.update({
        where: { id: educationContentId },
        data: {
          viewCount: 150,
          averageRating: 4.5,
          completionRate: 0.85,
        },
      });

      expect(updated.viewCount).toBe(150);
      expect(updated.averageRating).toBe(4.5);
      expect(updated.completionRate).toBe(0.85);
    });
  });

  // ============================================
  // PATIENT EDUCATION ASSIGNMENT TESTS
  // ============================================

  describe("Patient Education Assignments", () => {
    it("should assign education content to patient", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 7); // 7 days

      const assignment = await db.patientEducationAssignment.create({
        data: {
          tenantId,
          patientId,
          patientEducationContentId: educationContentId,
          assignedBy: "provider-123",
          dueDate,
          reason: "Pre-operative education for upcoming root canal",
          viewed: false,
          completed: false,
          quizTaken: false,
          quizAttempts: 0,
        },
      });

      expect(assignment).toBeDefined();
      expect(assignment.viewed).toBe(false);
      expect(assignment.completed).toBe(false);
      expect(assignment.dueDate).toBeDefined();
    });

    it("should track content viewing", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const assignments = await db.patientEducationAssignment.findMany({
        where: { patientId },
      });

      const updated = await db.patientEducationAssignment.update({
        where: { id: assignments[0].id },
        data: {
          viewed: true,
          viewedDate: new Date(),
          timeSpent: 165, // 2 minutes 45 seconds
        },
      });

      expect(updated.viewed).toBe(true);
      expect(updated.viewedDate).toBeDefined();
      expect(updated.timeSpent).toBe(165);
    });

    it("should track quiz completion and comprehension", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const assignments = await db.patientEducationAssignment.findMany({
        where: { patientId },
      });

      const updated = await db.patientEducationAssignment.update({
        where: { id: assignments[0].id },
        data: {
          completed: true,
          completionDate: new Date(),
          quizTaken: true,
          quizScore: 85.0,
          quizAttempts: 1,
          comprehensionLevel: "high",
          rating: 5,
          feedback: "Very helpful and easy to understand!",
        },
      });

      expect(updated.completed).toBe(true);
      expect(updated.quizTaken).toBe(true);
      expect(updated.quizScore).toBe(85.0);
      expect(updated.comprehensionLevel).toBe("high");
      expect(updated.rating).toBe(5);
    });
  });

  // ============================================
  // PROPERTY-BASED TESTS
  // ============================================

  describe("Property Tests: Patient Engagement", () => {
    it("Property: Portal activity timestamps are chronological", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const activities = await db.patientPortalActivity.findMany({
        where: { patientId },
        orderBy: { activityDate: "asc" },
      });

      for (let i = 1; i < activities.length; i++) {
        expect(activities[i].activityDate.getTime()).toBeGreaterThanOrEqual(
          activities[i - 1].activityDate.getTime(),
        );
      }
    });

    it("Property: Education content ratings are between 1 and 5", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const assignments = await db.patientEducationAssignment.findMany({
        where: {
          tenantId,
          rating: { not: null },
        },
      });

      for (const assignment of assignments) {
        if (assignment.rating !== null) {
          expect(assignment.rating).toBeGreaterThanOrEqual(1);
          expect(assignment.rating).toBeLessThanOrEqual(5);
        }
      }
    });

    it("Property: Quiz scores are between 0 and 100", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const assignments = await db.patientEducationAssignment.findMany({
        where: {
          tenantId,
          quizTaken: true,
        },
      });

      for (const assignment of assignments) {
        if (assignment.quizScore !== null) {
          expect(assignment.quizScore).toBeGreaterThanOrEqual(0);
          expect(assignment.quizScore).toBeLessThanOrEqual(100);
        }
      }
    });

    it("Property: Secure links have expiry dates in the future when created", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const now = new Date();
      const shares = await db.patientRecordShare.findMany({
        where: {
          tenantId,
          shareMethod: "secure_link",
          isActive: true,
        },
      });

      for (const share of shares) {
        if (share.linkExpiry) {
          // Note: This test may fail for old records, but should pass for newly created ones
          // In a real scenario, you'd only test recently created records
          expect(share.linkExpiry.getTime()).toBeGreaterThanOrEqual(
            share.createdAt.getTime(),
          );
        }
      }
    });
  });
});
