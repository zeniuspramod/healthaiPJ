import { BedManagementAgent } from "@/lib/ai/agents/bed-management-agent";
import { AgentContext } from "@/lib/ai/types";
import { dbConnectionManager } from '@/lib/services/database-connection-manager'

export interface BedAllocationRequest {
  tenantId: string;
  patientId: string;
  admissionId: string;
  wardType?: string; // general, icu, emergency, maternity, pediatric, surgical
  requiresIsolation?: boolean;
  patientTags?: string[]; // e.g., ["infectious", "high-risk"]
}

export interface BedAllocationResult {
  success: boolean;
  bedId?: string;
  bedNumber?: string;
  wardName?: string;
  error?: string;
  recommendation?: any;
}

export class BedAllocationService {
  private bedManagementAgent = new BedManagementAgent();

  /**
   * Automatically allocate a bed for a patient admission
   * Uses AI Bed Management Agent to find the best available bed
   * 
   * CRITICAL: ALL queries include tenantId filter regardless of deployment model
   */
  async allocateBed(request: BedAllocationRequest): Promise<BedAllocationResult> {
    try {
      // 1. Find available beds matching criteria
      const availableBeds = await this.findAvailableBeds(
        request.tenantId,
        request.wardType,
        request.requiresIsolation
      );

      if (availableBeds.length === 0) {
        return {
          success: false,
          error: request.requiresIsolation
            ? "No isolation beds available"
            : request.wardType
            ? `No available beds in ${request.wardType} ward`
            : "No available beds",
        };
      }

      // 2. Use AI agent to select the best bed
      const selectedBed = await this.selectBestBed(
        availableBeds,
        request.patientTags || [],
        request.patientId,
        request.tenantId
      );

      if (!selectedBed) {
        return {
          success: false,
          error: "AI agent could not recommend a suitable bed",
        };
      }

      return {
        success: true,
        bedId: selectedBed.id,
        bedNumber: selectedBed.bedNumber,
        wardName: selectedBed.ward.name,
      };
    } catch (error: any) {
      console.error("[BED_ALLOCATION_SERVICE]", error);
      return {
        success: false,
        error: error.message || "Failed to allocate bed",
      };
    }
  }

  /**
   * Find available beds matching the criteria
   * CRITICAL: ALL queries MUST include tenantId filter regardless of deployment model
   */
  private async findAvailableBeds(
    tenantId: string,
    wardType?: string,
    requiresIsolation?: boolean
  ) {
    // Get database connection for this tenant
    const connection = await dbConnectionManager.getConnection(tenantId)
    const prisma = connection.client

    // CRITICAL: ALL queries MUST include tenantId filter regardless of deployment model
    const where: any = {
      tenantId, // REQUIRED: Tenant isolation for both shared and isolated deployments
      status: "available",
    };

    if (requiresIsolation) {
      where.isIsolation = true;
    }

    if (wardType) {
      where.ward = {
        type: wardType,
        tenantId, // REQUIRED: Ensure ward also belongs to this tenant
      };
    }

    return await prisma.bed.findMany({
      where,
      include: {
        ward: true,
      },
      orderBy: [
        { ward: { type: "asc" } },
        { bedNumber: "asc" },
      ],
    });
  }

  /**
   * Use AI agent to select the best bed from available options
   */
  private async selectBestBed(
    availableBeds: any[],
    patientTags: string[],
    patientId: string,
    tenantId: string
  ): Promise<any | null> {
    // Try each bed until we find one that passes AI safety checks
    for (const bed of availableBeds) {
      const context: AgentContext = {
        patientId,
        tenantId,
        patientTags,
        targetBed: {
          id: bed.id,
          isIsolation: bed.isIsolation,
          wardType: bed.ward.type,
        },
      };

      const result = await this.bedManagementAgent.evaluate(context);

      // If recommendation is allowed, return this bed
      if (result.recommendation?.allowed) {
        return bed;
      }
    }

    // No suitable bed found
    return null;
  }

  /**
   * Assign a bed to an admission within a transaction
   * This should be called within a Prisma transaction
   * CRITICAL: ALL queries MUST include tenantId filter regardless of deployment model
   */
  async assignBedInTransaction(
    tx: any,
    tenantId: string,
    admissionId: string,
    bedId: string
  ) {
    // CRITICAL: ALL queries MUST include tenantId filter regardless of deployment model
    
    // Create bed assignment
    await tx.bedAssignment.create({
      data: {
        tenantId, // REQUIRED: Tenant isolation
        admissionId,
        bedId,
        assignedDate: new Date(),
      },
    });

    // Update bed status to occupied - ensure bed belongs to tenant
    const bed = await tx.bed.update({
      where: { 
        id: bedId,
        tenantId, // REQUIRED: Ensure bed belongs to this tenant
      },
      data: { status: "occupied" },
    });

    // Update ward occupied count - ensure ward belongs to tenant
    await tx.ward.update({
      where: { 
        id: bed.wardId,
        tenantId, // REQUIRED: Ensure ward belongs to this tenant
      },
      data: { occupiedBeds: { increment: 1 } },
    });

    return bed;
  }
}
