import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  getDentalTenantContext,
  sharedDentalDb,
} from "../src/factories/dental-client";
import { managementDb } from "../src/factories/client-factory";

describe("Dental Client Factory - Infrastructure Checkpoint", () => {
  let testTenantId: string;

  beforeAll(async () => {
    // Create a test tenant in management DB for testing
    const testTenant = await managementDb.tenant.create({
      data: {
        name: "Test Dental Practice",
        type: "dental",
        email: "test-dental-checkpoint@example.com",
        phone: "+1234567890",
        subdomain: "test-dental-checkpoint",
        deploymentModel: "shared",
        status: "active",
      },
    });
    testTenantId = testTenant.id;
  });

  afterAll(async () => {
    // Cleanup test tenant
    if (testTenantId) {
      await managementDb.tenant.delete({
        where: { id: testTenantId },
      });
    }
  });

  describe("Tenant Context Creation", () => {
    it("should create tenant context for shared deployment model", async () => {
      const context = await getDentalTenantContext(testTenantId);

      expect(context).toBeDefined();
      expect(context.db).toBeDefined();
      expect(context.management).toBeDefined();
      expect(context.tenantId).toBe(testTenantId);
      expect(context.isIsolated).toBe(false);
    });

    it("should return shared dental DB for shared deployment", async () => {
      const context = await getDentalTenantContext(testTenantId);

      // Verify it's using the shared client
      expect(context.db).toBe(sharedDentalDb);
    });

    it("should throw error for non-existent tenant", async () => {
      await expect(
        getDentalTenantContext("non-existent-tenant-id"),
      ).rejects.toThrow(/Tenant .* not found in management database/);
    });

    it("should provide access to management DB", async () => {
      const context = await getDentalTenantContext(testTenantId);

      // Verify we can query management DB
      const tenant = await context.management.tenant.findUnique({
        where: { id: testTenantId },
      });

      expect(tenant).toBeDefined();
      expect(tenant?.id).toBe(testTenantId);
    });
  });

  describe("Database Connection", () => {
    it("should have valid database connection", async () => {
      const context = await getDentalTenantContext(testTenantId);

      // Test connection by executing a simple query
      const result = await context.db.$queryRaw`SELECT 1 as value`;

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });
  });
});
