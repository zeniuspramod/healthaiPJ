/**
 * StaffMember Repository
 * Location: apps/hospital/services/staff-member/staff-member.repository.ts
 *
 * Data access layer for StaffMember domain.
 * CRITICAL: Every query MUST filter by tenantId for tenant isolation.
 */

import { getHospitalTenantContext } from "@healthai/database";
import type {
  CreateStaffMemberRequest,
  UpdateStaffMemberRequest,
  QueryStaffMemberParams,
} from "./staff-member.contract";

// =============================================================================
// TYPES
// =============================================================================

interface PaginatedResult<T> {
  data: T[];
  total: number;
}

interface StaffMemberWithRelations {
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
}

// =============================================================================
// REPOSITORY
// =============================================================================

export class StaffMemberRepository {
  // ---------------------------------------------------------------------------
  // CREATE
  // ---------------------------------------------------------------------------

  static async create(
    tenantId: string,
    data: CreateStaffMemberRequest & { employeeId: string },
  ) {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.staffMember.create({
      data: {
        tenantId,
        employeeId: data.employeeId,
        firstName: data.firstName,
        middleName: data.middleName,
        lastName: data.lastName,
        phone: data.phone,
        email: data.email,
        address: data.address,
        city: data.city,
        state: data.state,
        pincode: data.pincode,
        dateOfBirth: data.dateOfBirth,
        gender: data.gender,
        bloodGroup: data.bloodGroup,
        aadhaarNumber: data.aadhaarNumber,
        panNumber: data.panNumber,
        category: data.category,
        employmentType: data.employmentType,
        designation: data.designation,
        departmentId: data.departmentId,
        qualification: data.qualification,
        specialization: data.specialization,
        registrationNo: data.registrationNo,
        experience: data.experience,
        joiningDate: data.joiningDate,
        salary: data.salary,
        emergencyContactName: data.emergencyContactName,
        emergencyContactPhone: data.emergencyContactPhone,
        emergencyContactRelation: data.emergencyContactRelation,
        status: "active",
      },
      include: { department: { select: { id: true, name: true, code: true } } },
    });
  }

  // ---------------------------------------------------------------------------
  // READ
  // ---------------------------------------------------------------------------

  static async findById(
    tenantId: string,
    id: string,
  ): Promise<StaffMemberWithRelations | null> {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.staffMember.findUnique({
      where: { id, tenantId },
      include: { department: { select: { id: true, name: true, code: true } } },
    });
  }

  static async findByEmployeeId(
    tenantId: string,
    employeeId: string,
  ): Promise<StaffMemberWithRelations | null> {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.staffMember.findFirst({
      where: { tenantId, employeeId },
      include: { department: { select: { id: true, name: true, code: true } } },
    });
  }

  static async findByUserId(
    tenantId: string,
    userId: string,
  ): Promise<StaffMemberWithRelations | null> {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.staffMember.findFirst({
      where: { tenantId, userId },
      include: { department: { select: { id: true, name: true, code: true } } },
    });
  }

  static async findMany(
    tenantId: string,
    params: QueryStaffMemberParams,
  ): Promise<PaginatedResult<StaffMemberWithRelations>> {
    const { db } = await getHospitalTenantContext(tenantId);
    const {
      page = 1,
      pageSize = 20,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = params;

    const where = this.buildWhereClause(tenantId, params);
    const include = {
      department: { select: { id: true, name: true, code: true } },
      user: {
        select: {
          id: true,
          email: true,
          isActive: true,
          userRoles: {
            where: { isActive: true },
            select: {
              role: { select: { id: true, name: true, displayName: true } },
            },
          },
        },
      },
    };

    const [data, total] = await Promise.all([
      db.staffMember.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { [sortBy]: sortOrder },
        include,
      }),
      db.staffMember.count({ where }),
    ]);

    return { data, total };
  }

  static async search(tenantId: string, query: string, limit = 10) {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.staffMember.findMany({
      where: {
        tenantId,
        status: "active",
        OR: [
          { firstName: { contains: query, mode: "insensitive" } },
          { lastName: { contains: query, mode: "insensitive" } },
          { employeeId: { contains: query, mode: "insensitive" } },
          { phone: { contains: query } },
          { email: { contains: query, mode: "insensitive" } },
        ],
      },
      take: limit,
      select: {
        id: true,
        employeeId: true,
        firstName: true,
        lastName: true,
        designation: true,
        category: true,
      },
    });
  }

  static async exists(tenantId: string, id: string): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId);
    const count = await db.staffMember.count({ where: { id, tenantId } });
    return count > 0;
  }

  static async phoneExists(
    tenantId: string,
    phone: string,
    excludeId?: string,
  ): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId);
    const where: Record<string, unknown> = { tenantId, phone };
    if (excludeId) where.id = { not: excludeId };
    const count = await db.staffMember.count({ where });
    return count > 0;
  }

  static async emailExists(
    tenantId: string,
    email: string,
    excludeId?: string,
  ): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId);
    const where: Record<string, unknown> = { tenantId, email };
    if (excludeId) where.id = { not: excludeId };
    const count = await db.staffMember.count({ where });
    return count > 0;
  }

  static async employeeIdExists(
    tenantId: string,
    employeeId: string,
    excludeId?: string,
  ): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId);
    const where: Record<string, unknown> = { tenantId, employeeId };
    if (excludeId) where.id = { not: excludeId };
    const count = await db.staffMember.count({ where });
    return count > 0;
  }

  static async userIdExists(
    tenantId: string,
    userId: string,
    excludeId?: string,
  ): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId);
    const where: Record<string, unknown> = { tenantId, userId };
    if (excludeId) where.id = { not: excludeId };
    const count = await db.staffMember.count({ where });
    return count > 0;
  }

  // ---------------------------------------------------------------------------
  // UPDATE
  // ---------------------------------------------------------------------------

  static async update(
    tenantId: string,
    id: string,
    data: UpdateStaffMemberRequest,
  ) {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.staffMember.update({
      where: { id, tenantId },
      data: { ...data, updatedAt: new Date() },
      include: { department: { select: { id: true, name: true, code: true } } },
    });
  }

  static async linkUserAccount(tenantId: string, id: string, userId: string) {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.staffMember.update({
      where: { id, tenantId },
      data: { userId, updatedAt: new Date() },
      include: { department: { select: { id: true, name: true, code: true } } },
    });
  }

  static async unlinkUserAccount(tenantId: string, id: string) {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.staffMember.update({
      where: { id, tenantId },
      data: { userId: null, updatedAt: new Date() },
      include: { department: { select: { id: true, name: true, code: true } } },
    });
  }

  static async updateStatus(
    tenantId: string,
    id: string,
    status: string,
    leavingDate?: Date,
  ) {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.staffMember.update({
      where: { id, tenantId },
      data: { status, leavingDate, updatedAt: new Date() },
      include: { department: { select: { id: true, name: true, code: true } } },
    });
  }

  // ---------------------------------------------------------------------------
  // DELETE
  // ---------------------------------------------------------------------------

  static async softDelete(tenantId: string, id: string) {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.staffMember.update({
      where: { id, tenantId },
      data: {
        status: "terminated",
        leavingDate: new Date(),
        updatedAt: new Date(),
      },
    });
  }

  // ---------------------------------------------------------------------------
  // EMPLOYEE ID GENERATION
  // ---------------------------------------------------------------------------

  static async getNextEmployeeId(
    tenantId: string,
    prefix = "EMP",
  ): Promise<string> {
    const { db } = await getHospitalTenantContext(tenantId);
    const year = new Date().getFullYear();
    const pattern = `${prefix}-${year}-%`;

    const lastEmployee = await db.staffMember.findFirst({
      where: { tenantId, employeeId: { startsWith: `${prefix}-${year}-` } },
      orderBy: { employeeId: "desc" },
      select: { employeeId: true },
    });

    let nextNumber = 1;
    if (lastEmployee?.employeeId) {
      const parts = lastEmployee.employeeId.split("-");
      const lastNumber = parseInt(parts[parts.length - 1], 10);
      if (!isNaN(lastNumber)) {
        nextNumber = lastNumber + 1;
      }
    }

    return `${prefix}-${year}-${String(nextNumber).padStart(4, "0")}`;
  }

  // ---------------------------------------------------------------------------
  // QUERY BUILDER
  // ---------------------------------------------------------------------------

  private static buildWhereClause(
    tenantId: string,
    params: QueryStaffMemberParams,
  ): Record<string, unknown> {
    const where: Record<string, unknown> = { tenantId };

    if (params.status) where.status = params.status;
    if (params.category) where.category = params.category;
    if (params.employmentType) where.employmentType = params.employmentType;
    if (params.departmentId) where.departmentId = params.departmentId;

    if (params.accessStatus === "has_access") {
      where.userId = { not: null };
      where.user = { isActive: true };
    } else if (params.accessStatus === "no_access") {
      where.OR = [{ userId: null }, { user: { isActive: false } }];
    }

    if (params.search) {
      const searchConditions = [
        { firstName: { contains: params.search, mode: "insensitive" } },
        { lastName: { contains: params.search, mode: "insensitive" } },
        { employeeId: { contains: params.search, mode: "insensitive" } },
        { phone: { contains: params.search } },
        { email: { contains: params.search, mode: "insensitive" } },
        { designation: { contains: params.search, mode: "insensitive" } },
      ];

      if (where.OR) {
        // accessStatus already set OR conditions — wrap with AND
        where.AND = [
          { OR: where.OR as Record<string, unknown>[] },
          { OR: searchConditions },
        ];
        delete where.OR;
      } else {
        where.OR = searchConditions;
      }
    }

    if (params.fromDate || params.toDate) {
      where.joiningDate = {};
      if (params.fromDate)
        (where.joiningDate as Record<string, unknown>).gte = params.fromDate;
      if (params.toDate)
        (where.joiningDate as Record<string, unknown>).lte = params.toDate;
    }

    return where;
  }
}
