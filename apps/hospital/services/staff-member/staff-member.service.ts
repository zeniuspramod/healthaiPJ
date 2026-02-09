/**
 * StaffMember Service
 * Location: apps/hospital/services/staff-member/staff-member.service.ts
 * Requirements: 2.5, 2.7, 2.8, 2.13, 12.1, 12.7
 */

import { getHospitalTenantContext } from "@healthai/database";
import { StaffMemberRepository } from "./staff-member.repository";
import {
  type CreateStaffMemberRequest,
  type UpdateStaffMemberRequest,
  type QueryStaffMemberParams,
  type StaffMemberResponse,
  type StaffCategory,
  type EmploymentType,
  type StaffStatus,
  validateCreateStaffMemberRequest,
  validateUpdateStaffMemberRequest,
} from "./staff-member.contract";
import {
  staffMemberNotFoundError,
  staffMemberDuplicateError,
  departmentNotFoundError,
  encryptionError,
  StaffMemberError,
  StaffMemberErrorCodes,
} from "./staff-member.errors";
import { AuditLogger, AuditResource } from "@/lib/security";
import { encryptAadhaar, encryptPAN } from "@/lib/security/field-encryption";

interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
}

export class StaffMemberService {
  static async create(
    tenantId: string,
    input: CreateStaffMemberRequest,
    userId: string,
  ): Promise<StaffMemberResponse> {
    const data = validateCreateStaffMemberRequest(input);

    const phoneExists = await StaffMemberRepository.phoneExists(
      tenantId,
      data.phone,
    );
    if (phoneExists) throw staffMemberDuplicateError("phone");

    if (data.email) {
      const emailExists = await StaffMemberRepository.emailExists(
        tenantId,
        data.email,
      );
      if (emailExists) throw staffMemberDuplicateError("email");
    }

    if (data.departmentId) {
      const deptExists = await this.validateDepartmentExists(
        tenantId,
        data.departmentId,
      );
      if (!deptExists) throw departmentNotFoundError(data.departmentId);
    }

    const employeeId = await StaffMemberRepository.getNextEmployeeId(tenantId);
    const encryptedData = await this.encryptSensitiveFields(tenantId, data);

    const created = await StaffMemberRepository.create(tenantId, {
      ...data,
      ...encryptedData,
      employeeId,
    });

    await AuditLogger.logPhiWrite({
      tenantId,
      userId,
      resource: AuditResource.STAFF,
      resourceId: created.id,
      operation: "create",
      newValues: {
        employeeId,
        firstName: data.firstName,
        lastName: data.lastName,
      },
      description: `Created staff member: ${data.firstName} ${data.lastName} (${employeeId})`,
    });

    return this.toResponse(created);
  }

  static async getById(
    tenantId: string,
    id: string,
    userId?: string,
  ): Promise<StaffMemberResponse> {
    const entity = await StaffMemberRepository.findById(tenantId, id);
    if (!entity) throw staffMemberNotFoundError(id);

    if (userId) {
      await AuditLogger.logPhiRead({
        tenantId,
        userId,
        resource: AuditResource.STAFF,
        resourceId: id,
        description: `Read staff member: ${entity.firstName} ${entity.lastName}`,
      });
    }

    return this.toResponse(entity);
  }

  static async list(
    tenantId: string,
    params: QueryStaffMemberParams,
  ): Promise<PaginatedResult<StaffMemberResponse>> {
    const { page = 1, pageSize = 20 } = params;
    const { data, total } = await StaffMemberRepository.findMany(
      tenantId,
      params,
    );
    const totalPages = Math.ceil(total / pageSize);

    return {
      data: data.map((item) => this.toResponse(item)),
      pagination: {
        page,
        pageSize,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrevious: page > 1,
      },
    };
  }

  static async search(tenantId: string, query: string, limit = 10) {
    const results = await StaffMemberRepository.search(tenantId, query, limit);
    return results.map((item) => ({
      id: item.id,
      label: `${item.firstName} ${item.lastName}`,
      employeeId: item.employeeId,
      designation: item.designation,
    }));
  }

  static async update(
    tenantId: string,
    id: string,
    input: UpdateStaffMemberRequest,
    userId?: string,
  ): Promise<StaffMemberResponse> {
    const data = validateUpdateStaffMemberRequest(input);
    const existing = await StaffMemberRepository.findById(tenantId, id);
    if (!existing) throw staffMemberNotFoundError(id);

    if (data.phone && data.phone !== existing.phone) {
      const phoneExists = await StaffMemberRepository.phoneExists(
        tenantId,
        data.phone,
        id,
      );
      if (phoneExists) throw staffMemberDuplicateError("phone");
    }

    if (data.email && data.email !== existing.email) {
      const emailExists = await StaffMemberRepository.emailExists(
        tenantId,
        data.email,
        id,
      );
      if (emailExists) throw staffMemberDuplicateError("email");
    }

    if (data.departmentId && data.departmentId !== existing.departmentId) {
      const deptExists = await this.validateDepartmentExists(
        tenantId,
        data.departmentId,
      );
      if (!deptExists) throw departmentNotFoundError(data.departmentId);
    }

    const encryptedData = await this.encryptSensitiveFields(tenantId, data);
    const updated = await StaffMemberRepository.update(tenantId, id, {
      ...data,
      ...encryptedData,
    });

    if (userId) {
      await AuditLogger.logPhiWrite({
        tenantId,
        userId,
        resource: AuditResource.STAFF,
        resourceId: id,
        operation: "update",
        oldValues: {
          firstName: existing.firstName,
          lastName: existing.lastName,
        },
        newValues: { firstName: updated.firstName, lastName: updated.lastName },
        description: `Updated staff member: ${updated.firstName} ${updated.lastName}`,
      });
    }

    return this.toResponse(updated);
  }

  static async delete(
    tenantId: string,
    id: string,
    userId?: string,
  ): Promise<void> {
    const existing = await StaffMemberRepository.findById(tenantId, id);
    if (!existing) throw staffMemberNotFoundError(id);

    const hasRecords = await this.hasRelatedRecords(tenantId, id);
    if (hasRecords) {
      throw new StaffMemberError(
        StaffMemberErrorCodes.BIZ_CANNOT_DELETE_WITH_RECORDS,
        "Cannot delete staff member with existing records",
      );
    }

    await StaffMemberRepository.softDelete(tenantId, id);

    if (userId) {
      await AuditLogger.logPhiWrite({
        tenantId,
        userId,
        resource: AuditResource.STAFF,
        resourceId: id,
        operation: "delete",
        oldValues: {
          firstName: existing.firstName,
          lastName: existing.lastName,
          employeeId: existing.employeeId,
        },
        description: `Deleted staff member: ${existing.firstName} ${existing.lastName}`,
      });
    }
  }

  private static async validateDepartmentExists(
    tenantId: string,
    departmentId: string,
  ): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId);
    const count = await db.department.count({
      where: { id: departmentId, tenantId },
    });
    return count > 0;
  }

  private static async hasRelatedRecords(
    tenantId: string,
    staffId: string,
  ): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId);
    const [attendanceCount, leaveCount] = await Promise.all([
      db.attendance.count({ where: { staffMemberId: staffId, tenantId } }),
      db.leave.count({ where: { staffMemberId: staffId, tenantId } }),
    ]);
    return attendanceCount > 0 || leaveCount > 0;
  }

  private static async encryptSensitiveFields(
    tenantId: string,
    data: Partial<CreateStaffMemberRequest>,
  ) {
    const result: { aadhaarNumber?: string; panNumber?: string } = {};
    try {
      if (data.aadhaarNumber)
        result.aadhaarNumber = encryptAadhaar(
          data.aadhaarNumber,
          tenantId,
        ).encrypted;
      if (data.panNumber)
        result.panNumber = encryptPAN(data.panNumber, tenantId).encrypted;
    } catch {
      throw encryptionError();
    }
    return result;
  }

  private static maskAadhaar(encrypted: string | null): string | null {
    return encrypted ? "XXXX-XXXX-****" : null;
  }

  private static maskPAN(encrypted: string | null): string | null {
    return encrypted ? "XXXXX****X" : null;
  }

  private static toResponse(entity: {
    id: string;
    tenantId: string;
    userId: string | null;
    employeeId: string;
    firstName: string;
    middleName: string | null;
    lastName: string;
    phone: string;
    email: string | null;
    address: string | null;
    city: string | null;
    state: string | null;
    pincode: string | null;
    dateOfBirth: Date | null;
    gender: string | null;
    bloodGroup: string | null;
    aadhaarNumber: string | null;
    panNumber: string | null;
    category: string;
    employmentType: string;
    designation: string;
    departmentId: string | null;
    qualification: string | null;
    specialization: string | null;
    registrationNo: string | null;
    experience: number | null;
    joiningDate: Date;
    leavingDate: Date | null;
    salary: number | null;
    emergencyContactName: string | null;
    emergencyContactPhone: string | null;
    emergencyContactRelation: string | null;
    status: string;
    createdAt: Date;
    updatedAt: Date;
    department?: { id: string; name: string; code: string } | null;
    user?: {
      id: string;
      email: string;
      isActive: boolean;
      userRoles: Array<{
        role: { id: string; name: string; displayName: string };
      }>;
    } | null;
  }): StaffMemberResponse {
    const hasSystemAccess =
      entity.userId !== null && (entity.user?.isActive ?? false);
    const roles = entity.user?.userRoles?.map((ur) => ur.role) ?? [];

    return {
      id: entity.id,
      tenantId: entity.tenantId,
      userId: entity.userId,
      employeeId: entity.employeeId,
      firstName: entity.firstName,
      middleName: entity.middleName,
      lastName: entity.lastName,
      fullName: [entity.firstName, entity.middleName, entity.lastName]
        .filter(Boolean)
        .join(" "),
      phone: entity.phone,
      email: entity.email,
      address: entity.address,
      city: entity.city,
      state: entity.state,
      pincode: entity.pincode,
      dateOfBirth: entity.dateOfBirth,
      gender: entity.gender,
      bloodGroup: entity.bloodGroup,
      aadhaarMasked: this.maskAadhaar(entity.aadhaarNumber),
      panMasked: this.maskPAN(entity.panNumber),
      category: entity.category as StaffCategory,
      employmentType: entity.employmentType as EmploymentType,
      designation: entity.designation,
      departmentId: entity.departmentId,
      departmentName: entity.department?.name ?? null,
      qualification: entity.qualification,
      specialization: entity.specialization,
      registrationNo: entity.registrationNo,
      experience: entity.experience,
      joiningDate: entity.joiningDate,
      leavingDate: entity.leavingDate,
      salary: entity.salary,
      emergencyContactName: entity.emergencyContactName,
      emergencyContactPhone: entity.emergencyContactPhone,
      emergencyContactRelation: entity.emergencyContactRelation,
      hasSystemAccess,
      userEmail: entity.user?.email ?? null,
      roles,
      status: entity.status as StaffStatus,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }
}
