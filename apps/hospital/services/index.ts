/**
 * Hospital Services - Barrel Exports
 *
 * Central export point for all hospital-specific services.
 * Services in this directory are specific to the hospital portal
 * and should NOT be in @healthai/services.
 *
 * Architecture:
 * - Hospital-specific services: apps/hospital/services/
 * - Cross-portal shared services: @healthai/services
 */

// Shared utilities
export * from "./shared";

// User Preferences
export * from "./user-preferences";

// Department domain
export {
  createDepartmentRequestSchema,
  updateDepartmentRequestSchema,
  queryDepartmentSchema,
  departmentResponseSchema,
  departmentListResponseSchema,
  validateCreateDepartmentRequest,
  validateUpdateDepartmentRequest,
  validateQueryDepartmentParams,
  type CreateDepartmentRequest,
  type UpdateDepartmentRequest,
  type QueryDepartmentParams,
  type DepartmentResponse,
  type DepartmentListResponse,
} from "./department/department.contract";

export {
  DepartmentErrorCodes,
  DepartmentError,
  departmentNotFoundError,
  departmentDuplicateCodeError,
  departmentHasStaffError,
  departmentHeadNotFoundError,
  isDepartmentError,
} from "./department/department.errors";

// DO NOT export DepartmentRepository or DepartmentService here!
// Import them directly in API routes:
// import { DepartmentService } from '@/services/department/department.service'
// import { DepartmentRepository } from '@/services/department/department.repository'

// Staff Member domain
export {
  createStaffMemberRequestSchema,
  updateStaffMemberRequestSchema,
  queryStaffMemberSchema,
  staffMemberResponseSchema,
  staffMemberListResponseSchema,
  staffCategoryEnum,
  employmentTypeEnum,
  staffStatusEnum,
  accessStatusEnum,
  validateCreateStaffMemberRequest,
  validateUpdateStaffMemberRequest,
  validateQueryStaffMemberParams,
  type CreateStaffMemberRequest,
  type UpdateStaffMemberRequest,
  type QueryStaffMemberParams,
  type StaffMemberResponse,
  type StaffMemberListResponse,
  type StaffCategory,
  type EmploymentType,
  type StaffStatus,
  type AccessStatus,
} from "./staff-member/staff-member.contract";

export {
  StaffMemberErrorCodes,
  StaffMemberError,
  staffMemberNotFoundError,
  staffMemberDuplicateError,
  staffMemberValidationError,
  departmentNotFoundError as staffDepartmentNotFoundError,
  encryptionError,
  isStaffMemberError,
} from "./staff-member/staff-member.errors";

// DO NOT export StaffMemberRepository or StaffMemberService here!
// Import them directly in API routes:
// import { StaffMemberService } from '@/services/staff-member/staff-member.service'
// import { StaffMemberRepository } from '@/services/staff-member/staff-member.repository'

// Future domain services will be added here as they are implemented
// export * from './shifts'
// export * from './leave'
// export * from './roles'
// export * from './hospital-config'
// export * from './service-catalog'
// export * from './consent-templates'

// Attendance domain
export {
  attendanceStatusEnum,
  approvalStatusEnum,
  createAttendanceRequestSchema,
  updateAttendanceRequestSchema,
  checkInRequestSchema,
  checkOutRequestSchema,
  approveAttendanceRequestSchema,
  queryAttendanceSchema,
  attendanceSummaryQuerySchema,
  attendanceExportQuerySchema,
  attendanceResponseSchema,
  attendanceListResponseSchema,
  attendanceSummaryResponseSchema,
  validateCreateAttendanceRequest,
  validateUpdateAttendanceRequest,
  validateCheckInRequest,
  validateCheckOutRequest,
  validateApproveAttendanceRequest,
  validateQueryAttendanceParams,
  validateAttendanceSummaryQuery,
  validateAttendanceExportQuery,
  ATTENDANCE_STATUS_LABELS,
  STANDARD_WORK_HOURS,
  HALF_DAY_HOURS,
  LATE_THRESHOLD_MINUTES,
  EARLY_DEPARTURE_THRESHOLD_MINUTES,
  type AttendanceStatus,
  type ApprovalStatus,
  type CreateAttendanceRequest,
  type UpdateAttendanceRequest,
  type CheckInRequest,
  type CheckOutRequest,
  type ApproveAttendanceRequest,
  type QueryAttendanceParams,
  type AttendanceSummaryQuery,
  type AttendanceExportQuery,
  type AttendanceResponse,
  type AttendanceListResponse,
  type AttendanceSummaryResponse,
} from "./attendance/attendance.contract";

export {
  AttendanceErrorCodes,
  AttendanceError,
  attendanceNotFoundError,
  attendanceDuplicateError,
  staffNotFoundError,
  alreadyCheckedInError,
  alreadyCheckedOutError,
  notCheckedInError,
  checkoutBeforeCheckinError,
  futureDateError,
  alreadyApprovedError,
  cannotModifyApprovedError,
  cannotApproveOwnError,
  invalidDateRangeError,
  isAttendanceError,
} from "./attendance/attendance.errors";

// DO NOT export AttendanceRepository, AttendanceService, or AttendanceExportService here!
// Import them directly in API routes:
// import { AttendanceService } from '@/services/attendance/attendance.service'
// import { AttendanceExportService } from '@/services/attendance/attendance-export.service'
// import { AttendanceRepository } from '@/services/attendance/attendance.repository'

// Leave domain
export {
  leaveTypeEnum,
  leaveStatusEnum,
  applyLeaveRequestSchema,
  updateLeaveRequestSchema,
  approveLeaveRequestSchema,
  cancelLeaveRequestSchema,
  queryLeaveSchema,
  leaveBalanceQuerySchema,
  leaveCalendarQuerySchema,
  leaveResponseSchema,
  leaveListResponseSchema,
  leaveBalanceResponseSchema,
  leaveCalendarResponseSchema,
  validateApplyLeaveRequest,
  validateUpdateLeaveRequest,
  validateApproveLeaveRequest,
  validateCancelLeaveRequest,
  validateQueryLeaveParams,
  validateLeaveBalanceQuery,
  validateLeaveCalendarQuery,
  LEAVE_TYPE_LABELS,
  LEAVE_STATUS_LABELS,
  DEFAULT_LEAVE_BALANCE,
  MEDICAL_CERTIFICATE_REQUIRED_TYPES,
  UNLIMITED_LEAVE_TYPES,
  LONG_LEAVE_THRESHOLD_DAYS,
  calculateLeaveDays,
  requiresMedicalCertificate,
  hasUnlimitedBalance,
  isLongLeave,
  formatLeaveDate,
  type LeaveType,
  type LeaveStatus,
  type ApplyLeaveRequest,
  type UpdateLeaveRequest,
  type ApproveLeaveRequest,
  type CancelLeaveRequest,
  type QueryLeaveParams,
  type LeaveBalanceQuery,
  type LeaveCalendarQuery,
  type LeaveResponse,
  type LeaveListResponse,
  type LeaveBalanceResponse,
  type LeaveBalanceItem,
  type LeaveCalendarResponse,
  type LeaveCalendarEntry,
} from "./leave/leave.contract";

export {
  LeaveErrorCodes,
  LeaveError,
  leaveNotFoundError,
  staffNotFoundError as leaveStaffNotFoundError,
  handoverStaffNotFoundError,
  leaveOverlapError,
  insufficientBalanceError,
  invalidDateRangeError as leaveInvalidDateRangeError,
  pastDateError,
  medicalCertificateRequiredError,
  handoverRequiredError,
  alreadyApprovedError as leaveAlreadyApprovedError,
  alreadyCancelledError,
  cannotModifyApprovedError as leaveCannotModifyApprovedError,
  cannotCancelPastLeaveError,
  cannotApproveOwnLeaveError,
  rejectionReasonRequiredError,
  leaveAlreadyStartedError,
  invalidStatusTransitionError,
  isLeaveError,
} from "./leave/leave.errors";

// DO NOT export LeaveRepository or LeaveService here!
// Import them directly in API routes:
// import { LeaveService } from '@/services/leave/leave.service'
// import { LeaveRepository } from '@/services/leave/leave.repository'

// Role domain
export {
  SYSTEM_ROLE_NAMES,
  PERMISSION_CATEGORIES,
  paginationSchema,
  createRoleRequestSchema,
  updateRoleRequestSchema,
  cloneRoleRequestSchema,
  permissionAssignmentSchema,
  queryRoleSchema,
  queryPermissionsSchema,
  validateCreateRoleRequest,
  validateUpdateRoleRequest,
  validateCloneRoleRequest,
  validatePermissionAssignment,
  validateQueryRoleParams,
  validateQueryPermissionsParams,
  type CreateRoleRequest,
  type UpdateRoleRequest,
  type CloneRoleRequest,
  type PermissionAssignment,
  type QueryRoleParams,
  type QueryPermissionsParams,
  type RoleResponse,
  type RoleDetailResponse,
  type PermissionResponse,
  type PermissionsByCategory,
  type UserWithRoleResponse,
} from "./role/role.contract";

export {
  RoleErrorCodes,
  RoleError,
  roleNotFoundError,
  roleDuplicateNameError,
  systemRoleDeleteError,
  systemRoleModifyError,
  roleHasUsersError,
  permissionNotFoundError,
  sourceRoleNotFoundError,
  cannotCloneInactiveRoleError,
  isRoleError,
} from "./role/role.errors";

// DO NOT export RoleRepository or RoleService here!
// Import them directly in API routes:
// import { RoleService } from '@/services/role/role.service'
// import { RoleRepository } from '@/services/role/role.repository'

// UserRole domain
export {
  USER_ROLE_SORT_FIELDS,
  paginationSchema as userRolePaginationSchema,
  assignUserRoleRequestSchema,
  revokeUserRoleRequestSchema,
  queryUserRoleSchema,
  userRoleResponseSchema,
  userRoleListResponseSchema,
  validateAssignUserRoleRequest,
  validateRevokeUserRoleRequest,
  validateQueryUserRoleParams,
  safeValidateAssignUserRoleRequest,
  safeValidateRevokeUserRoleRequest,
  type AssignUserRoleRequest,
  type RevokeUserRoleRequest,
  type QueryUserRoleParams,
  type UserRoleResponse,
  type UserRoleListResponse,
} from "./user-role/user-role.contract";

export {
  UserRoleErrorCodes,
  UserRoleError,
  userRoleNotFoundError,
  userRoleAlreadyExistsError,
  invalidRoleError,
  invalidUserError,
  userRoleExpiredError,
  isUserRoleError,
} from "./user-role/user-role.errors";

// DO NOT export UserRoleRepository or UserRoleService here!
// Import them directly in API routes:
// import { UserRoleService } from '@/services/user-role/user-role.service'
// import { UserRoleRepository } from '@/services/user-role/user-role.repository'

// Staff Provisioning domain
export {
  MINIMAL_DATA_DEFAULTS,
  provisionStaffRequestSchema,
  grantAccessRequestSchema,
  linkOrphanedUserRequestSchema,
  revokeAccessRequestSchema,
  updateRolesRequestSchema,
  validateProvisionStaffRequest,
  validateGrantAccessRequest,
  validateLinkOrphanedUserRequest,
  validateRevokeAccessRequest,
  validateUpdateRolesRequest,
  type ProvisionStaffRequest,
  type GrantAccessRequest,
  type LinkOrphanedUserRequest,
  type RevokeAccessRequest,
  type UpdateRolesRequest,
} from "./staff-provisioning/staff-provisioning.contract";

export {
  StaffProvisioningErrorCodes,
  StaffProvisioningError,
  isStaffProvisioningError,
} from "./staff-provisioning/staff-provisioning.errors";

// DO NOT export StaffProvisioningService here!
// Import it directly in API routes:
// import { StaffProvisioningService } from '@/services/staff-provisioning/staff-provisioning.service'

// OPD Management domain (namespaced re-exports — client-safe only)
// Each OPD sub-domain is exported as a namespace to avoid naming collisions.
// Repositories and services must be imported directly in API routes:
// import { QueueService } from '@/services/opd/queue/queue.service'
// import { AnalyticsService } from '@/services/opd/analytics/analytics.service'
export {
  OpdQueue,
  OpdVitals,
  OpdConsultation,
  OpdPrescription,
  OpdScheduling,
  OpdOrders,
  OpdFollowUp,
  OpdReferral,
  OpdAnalytics,
} from "./opd";
