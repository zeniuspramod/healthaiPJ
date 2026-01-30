
Object.defineProperty(exports, "__esModule", { value: true });

const {
  Decimal,
  objectEnumValues,
  makeStrictEnum,
  Public,
  getRuntime,
  skip
} = require('./runtime/index-browser.js')


const Prisma = {}

exports.Prisma = Prisma
exports.$Enums = {}

/**
 * Prisma Client JS version: 5.22.0
 * Query Engine version: 605197351a3c8bdd595af2d2a9bc3025bca48ea2
 */
Prisma.prismaVersion = {
  client: "5.22.0",
  engine: "605197351a3c8bdd595af2d2a9bc3025bca48ea2"
}

Prisma.PrismaClientKnownRequestError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientKnownRequestError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)};
Prisma.PrismaClientUnknownRequestError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientUnknownRequestError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.PrismaClientRustPanicError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientRustPanicError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.PrismaClientInitializationError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientInitializationError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.PrismaClientValidationError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientValidationError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.NotFoundError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`NotFoundError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.Decimal = Decimal

/**
 * Re-export of sql-template-tag
 */
Prisma.sql = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`sqltag is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.empty = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`empty is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.join = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`join is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.raw = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`raw is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.validator = Public.validator

/**
* Extensions
*/
Prisma.getExtensionContext = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`Extensions.getExtensionContext is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.defineExtension = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`Extensions.defineExtension is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}

/**
 * Shorthand utilities for JSON filtering
 */
Prisma.DbNull = objectEnumValues.instances.DbNull
Prisma.JsonNull = objectEnumValues.instances.JsonNull
Prisma.AnyNull = objectEnumValues.instances.AnyNull

Prisma.NullTypes = {
  DbNull: objectEnumValues.classes.DbNull,
  JsonNull: objectEnumValues.classes.JsonNull,
  AnyNull: objectEnumValues.classes.AnyNull
}



/**
 * Enums
 */

exports.Prisma.TransactionIsolationLevel = makeStrictEnum({
  ReadUncommitted: 'ReadUncommitted',
  ReadCommitted: 'ReadCommitted',
  RepeatableRead: 'RepeatableRead',
  Serializable: 'Serializable'
});

exports.Prisma.OrganizationTypeScalarFieldEnum = {
  id: 'id',
  code: 'code',
  name: 'name',
  description: 'description',
  defaultModules: 'defaultModules',
  defaultSettings: 'defaultSettings',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TimezoneScalarFieldEnum = {
  id: 'id',
  identifier: 'identifier',
  label: 'label',
  utcOffset: 'utcOffset',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.CountryScalarFieldEnum = {
  id: 'id',
  code: 'code',
  name: 'name',
  phoneCode: 'phoneCode',
  currency: 'currency',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.StateScalarFieldEnum = {
  id: 'id',
  code: 'code',
  name: 'name',
  countryCode: 'countryCode',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TenantConfigScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  tenantName: 'tenantName',
  deploymentModel: 'deploymentModel',
  databaseConnectionString: 'databaseConnectionString',
  superAdminApiUrl: 'superAdminApiUrl',
  superAdminApiKey: 'superAdminApiKey',
  timezone: 'timezone',
  workingHoursStart: 'workingHoursStart',
  workingHoursEnd: 'workingHoursEnd',
  appointmentDuration: 'appointmentDuration',
  moduleOverrides: 'moduleOverrides',
  cachedLicenses: 'cachedLicenses',
  cachedIntegrations: 'cachedIntegrations',
  lastLicenseSync: 'lastLicenseSync',
  lastIntegrationSync: 'lastIntegrationSync',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SuperAdminScalarFieldEnum = {
  id: 'id',
  email: 'email',
  firstName: 'firstName',
  lastName: 'lastName',
  role: 'role',
  phone: 'phone',
  avatar: 'avatar',
  isActive: 'isActive',
  lastLoginAt: 'lastLoginAt',
  passwordChangedAt: 'passwordChangedAt',
  createdBy: 'createdBy',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SuperAdminSessionScalarFieldEnum = {
  id: 'id',
  userId: 'userId',
  sessionToken: 'sessionToken',
  refreshToken: 'refreshToken',
  ipAddress: 'ipAddress',
  userAgent: 'userAgent',
  deviceFingerprint: 'deviceFingerprint',
  isActive: 'isActive',
  isRevoked: 'isRevoked',
  revokedAt: 'revokedAt',
  revokedBy: 'revokedBy',
  revokedReason: 'revokedReason',
  createdAt: 'createdAt',
  lastActivityAt: 'lastActivityAt',
  expiresAt: 'expiresAt'
};

exports.Prisma.SuperAdminSessionActivityScalarFieldEnum = {
  id: 'id',
  sessionId: 'sessionId',
  action: 'action',
  endpoint: 'endpoint',
  method: 'method',
  ipAddress: 'ipAddress',
  userAgent: 'userAgent',
  statusCode: 'statusCode',
  timestamp: 'timestamp'
};

exports.Prisma.SecurityEventScalarFieldEnum = {
  id: 'id',
  userId: 'userId',
  portal: 'portal',
  eventType: 'eventType',
  severity: 'severity',
  description: 'description',
  metadata: 'metadata',
  ipAddress: 'ipAddress',
  userAgent: 'userAgent',
  resolved: 'resolved',
  resolvedAt: 'resolvedAt',
  resolvedBy: 'resolvedBy',
  timestamp: 'timestamp'
};

exports.Prisma.AuthIdentityScalarFieldEnum = {
  id: 'id',
  email: 'email',
  passwordHash: 'passwordHash',
  isEmailVerified: 'isEmailVerified',
  isPhoneVerified: 'isPhoneVerified',
  phone: 'phone',
  mfaEnabled: 'mfaEnabled',
  mfaSecret: 'mfaSecret',
  mfaMethod: 'mfaMethod',
  backupCodes: 'backupCodes',
  ssoProvider: 'ssoProvider',
  ssoSubject: 'ssoSubject',
  userId: 'userId',
  tenantId: 'tenantId',
  portal: 'portal',
  role: 'role',
  isActive: 'isActive',
  lastLoginAt: 'lastLoginAt',
  failedLoginAttempts: 'failedLoginAttempts',
  lockedUntil: 'lockedUntil',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.CrossPortalSessionScalarFieldEnum = {
  id: 'id',
  sessionToken: 'sessionToken',
  userId: 'userId',
  email: 'email',
  role: 'role',
  tenantId: 'tenantId',
  tenantType: 'tenantType',
  deploymentModel: 'deploymentModel',
  databaseUrl: 'databaseUrl',
  targetPortal: 'targetPortal',
  firstName: 'firstName',
  lastName: 'lastName',
  tenantName: 'tenantName',
  ipAddress: 'ipAddress',
  userAgent: 'userAgent',
  deviceFingerprint: 'deviceFingerprint',
  expiresAt: 'expiresAt',
  lastActivityAt: 'lastActivityAt',
  createdAt: 'createdAt'
};

exports.Prisma.TenantScalarFieldEnum = {
  id: 'id',
  name: 'name',
  type: 'type',
  status: 'status',
  email: 'email',
  phone: 'phone',
  primaryContactName: 'primaryContactName',
  primaryContactEmail: 'primaryContactEmail',
  primaryContactPhone: 'primaryContactPhone',
  primaryContactTitle: 'primaryContactTitle',
  adminContactName: 'adminContactName',
  adminContactEmail: 'adminContactEmail',
  adminContactPhone: 'adminContactPhone',
  adminContactTitle: 'adminContactTitle',
  billingContactName: 'billingContactName',
  billingContactEmail: 'billingContactEmail',
  billingContactPhone: 'billingContactPhone',
  billingContactTitle: 'billingContactTitle',
  street: 'street',
  city: 'city',
  state: 'state',
  zipCode: 'zipCode',
  country: 'country',
  currency: 'currency',
  dateFormat: 'dateFormat',
  systemOfMeasurement: 'systemOfMeasurement',
  timezone: 'timezone',
  workingHoursStart: 'workingHoursStart',
  workingHoursEnd: 'workingHoursEnd',
  appointmentDuration: 'appointmentDuration',
  maxUsers: 'maxUsers',
  currentUserCount: 'currentUserCount',
  storageQuotaMB: 'storageQuotaMB',
  apiRateLimit: 'apiRateLimit',
  trialEndsAt: 'trialEndsAt',
  parentTenantId: 'parentTenantId',
  deploymentModel: 'deploymentModel',
  dedicatedDatabaseUrl: 'dedicatedDatabaseUrl',
  tenantPortalUrl: 'tenantPortalUrl',
  patientPortalUrl: 'patientPortalUrl',
  tenantApiUrl: 'tenantApiUrl',
  tenantApiKey: 'tenantApiKey',
  orgCode: 'orgCode',
  subdomain: 'subdomain',
  subdomainStatus: 'subdomainStatus',
  subdomainReservedAt: 'subdomainReservedAt',
  databaseHost: 'databaseHost',
  databasePort: 'databasePort',
  databaseName: 'databaseName',
  databaseUsername: 'databaseUsername',
  databasePassword: 'databasePassword',
  databaseSSL: 'databaseSSL',
  tenantApiKeyHash: 'tenantApiKeyHash',
  tenantApiKeyLabel: 'tenantApiKeyLabel',
  tenantApiKeyCreatedAt: 'tenantApiKeyCreatedAt',
  tenantApiKeyLastUsedAt: 'tenantApiKeyLastUsedAt',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SubscriptionPlanScalarFieldEnum = {
  id: 'id',
  name: 'name',
  description: 'description',
  planType: 'planType',
  price: 'price',
  currency: 'currency',
  billingCycle: 'billingCycle',
  organizationTypeId: 'organizationTypeId',
  includedModules: 'includedModules',
  featureFlags: 'featureFlags',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SubscriptionPlanPricingScalarFieldEnum = {
  id: 'id',
  planId: 'planId',
  countryCode: 'countryCode',
  currency: 'currency',
  price: 'price',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SubscriptionScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  planId: 'planId',
  planName: 'planName',
  planType: 'planType',
  status: 'status',
  billingCycle: 'billingCycle',
  price: 'price',
  currency: 'currency',
  startDate: 'startDate',
  endDate: 'endDate',
  renewalDate: 'renewalDate',
  autoRenew: 'autoRenew',
  paymentMethod: 'paymentMethod',
  lastPaymentDate: 'lastPaymentDate',
  nextPaymentDate: 'nextPaymentDate',
  cancellationDate: 'cancellationDate',
  cancellationReason: 'cancellationReason',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.LicenseTypeScalarFieldEnum = {
  id: 'id',
  key: 'key',
  name: 'name',
  description: 'description',
  category: 'category',
  hasQuantity: 'hasQuantity',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SubscriptionPlanLicenseScalarFieldEnum = {
  id: 'id',
  planId: 'planId',
  licenseTypeId: 'licenseTypeId',
  quantity: 'quantity'
};

exports.Prisma.SubscriptionLicenseScalarFieldEnum = {
  id: 'id',
  subscriptionId: 'subscriptionId',
  licenseTypeId: 'licenseTypeId',
  quantity: 'quantity',
  isActive: 'isActive',
  activatedAt: 'activatedAt',
  expiresAt: 'expiresAt',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.LicenseUsageLogScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  licenseTypeId: 'licenseTypeId',
  usageCount: 'usageCount',
  timestamp: 'timestamp',
  metadata: 'metadata'
};

exports.Prisma.IntegrationTemplateScalarFieldEnum = {
  id: 'id',
  name: 'name',
  provider: 'provider',
  category: 'category',
  description: 'description',
  configSchema: 'configSchema',
  isPopular: 'isPopular',
  documentation: 'documentation',
  isDeprecated: 'isDeprecated',
  deprecatedAt: 'deprecatedAt',
  deprecationReason: 'deprecationReason',
  recommendedAlternative: 'recommendedAlternative',
  endOfLifeDate: 'endOfLifeDate',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  createdBy: 'createdBy'
};

exports.Prisma.IntegrationAssignmentScalarFieldEnum = {
  id: 'id',
  templateId: 'templateId',
  tenantId: 'tenantId',
  isShared: 'isShared',
  requestsPerDay: 'requestsPerDay',
  requestsPerMonth: 'requestsPerMonth',
  rateLimit: 'rateLimit',
  enforcementPolicy: 'enforcementPolicy',
  assignedAt: 'assignedAt',
  assignedBy: 'assignedBy',
  revokedAt: 'revokedAt',
  revokedBy: 'revokedBy',
  revocationReason: 'revocationReason'
};

exports.Prisma.SpecialtyScalarFieldEnum = {
  id: 'id',
  name: 'name',
  description: 'description',
  code: 'code',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TenantSpecialtyScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  specialtyId: 'specialtyId',
  assignedAt: 'assignedAt'
};

exports.Prisma.AuditLogScalarFieldEnum = {
  id: 'id',
  adminId: 'adminId',
  adminType: 'adminType',
  action: 'action',
  entityType: 'entityType',
  entityId: 'entityId',
  beforeState: 'beforeState',
  afterState: 'afterState',
  ipAddress: 'ipAddress',
  userAgent: 'userAgent',
  severity: 'severity',
  createdAt: 'createdAt'
};

exports.Prisma.TenantMetricsScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  activeUsers: 'activeUsers',
  totalUsers: 'totalUsers',
  storageUsedMB: 'storageUsedMB',
  apiCallsToday: 'apiCallsToday',
  lastActivityAt: 'lastActivityAt',
  lastSyncAt: 'lastSyncAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TenantActivityLogScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  userId: 'userId',
  userName: 'userName',
  action: 'action',
  entityType: 'entityType',
  entityId: 'entityId',
  entityName: 'entityName',
  details: 'details',
  ipAddress: 'ipAddress',
  userAgent: 'userAgent',
  createdAt: 'createdAt'
};

exports.Prisma.DatabaseInstanceScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  host: 'host',
  port: 'port',
  database: 'database',
  username: 'username',
  password: 'password',
  status: 'status',
  version: 'version',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.DatabaseBackupScheduleScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  frequency: 'frequency',
  time: 'time',
  dayOfWeek: 'dayOfWeek',
  dayOfMonth: 'dayOfMonth',
  incrementalEnabled: 'incrementalEnabled',
  incrementalFrequency: 'incrementalFrequency',
  location: 'location',
  retentionDays: 'retentionDays',
  isActive: 'isActive',
  lastBackupAt: 'lastBackupAt',
  nextBackupAt: 'nextBackupAt',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SuperAdminAPIKeyScalarFieldEnum = {
  id: 'id',
  label: 'label',
  hashedKey: 'hashedKey',
  createdBy: 'createdBy',
  createdAt: 'createdAt',
  lastUsedAt: 'lastUsedAt',
  expiresAt: 'expiresAt',
  isActive: 'isActive',
  usageCount: 'usageCount'
};

exports.Prisma.APIKeyUsageLogScalarFieldEnum = {
  id: 'id',
  apiKeyId: 'apiKeyId',
  endpoint: 'endpoint',
  method: 'method',
  statusCode: 'statusCode',
  ipAddress: 'ipAddress',
  userAgent: 'userAgent',
  timestamp: 'timestamp'
};

exports.Prisma.DatabaseConfigHistoryScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  changedBy: 'changedBy',
  action: 'action',
  changes: 'changes',
  metadata: 'metadata',
  timestamp: 'timestamp'
};

exports.Prisma.VerificationTokenScalarFieldEnum = {
  id: 'id',
  identifier: 'identifier',
  token: 'token',
  expires: 'expires',
  type: 'type',
  tenantId: 'tenantId',
  userId: 'userId',
  isUsed: 'isUsed',
  usedAt: 'usedAt',
  createdAt: 'createdAt',
  createdBy: 'createdBy'
};

exports.Prisma.PlatformIntegrationScalarFieldEnum = {
  id: 'id',
  name: 'name',
  provider: 'provider',
  category: 'category',
  status: 'status',
  isPrimary: 'isPrimary',
  priority: 'priority',
  config: 'config',
  metadata: 'metadata',
  healthStatus: 'healthStatus',
  lastHealthCheck: 'lastHealthCheck',
  usageStats: 'usageStats',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  createdBy: 'createdBy'
};

exports.Prisma.MessagingProviderConfigScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  channels: 'channels',
  preferredChannel: 'preferredChannel',
  providers: 'providers',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.BillingProfileScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  legalName: 'legalName',
  taxId: 'taxId',
  addressLine1: 'addressLine1',
  addressLine2: 'addressLine2',
  city: 'city',
  state: 'state',
  postalCode: 'postalCode',
  country: 'country',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PlatformInvoiceScalarFieldEnum = {
  id: 'id',
  invoiceNumber: 'invoiceNumber',
  tenantId: 'tenantId',
  billingPeriod: 'billingPeriod',
  dateIssued: 'dateIssued',
  dueDate: 'dueDate',
  subtotal: 'subtotal',
  taxTotal: 'taxTotal',
  totalAmount: 'totalAmount',
  currency: 'currency',
  taxBreakdown: 'taxBreakdown',
  status: 'status',
  pdfUrl: 'pdfUrl',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PlatformInvoiceItemScalarFieldEnum = {
  id: 'id',
  invoiceId: 'invoiceId',
  description: 'description',
  quantity: 'quantity',
  unitPrice: 'unitPrice',
  totalPrice: 'totalPrice',
  taxRate: 'taxRate'
};

exports.Prisma.PlatformSettingsScalarFieldEnum = {
  id: 'id',
  companyName: 'companyName',
  taxId: 'taxId',
  addressLine1: 'addressLine1',
  city: 'city',
  state: 'state',
  postalCode: 'postalCode',
  country: 'country',
  updatedAt: 'updatedAt'
};

exports.Prisma.PlatformBankingDetailScalarFieldEnum = {
  id: 'id',
  countryCode: 'countryCode',
  bankName: 'bankName',
  accountNumber: 'accountNumber',
  routingCode: 'routingCode',
  swiftCode: 'swiftCode',
  beneficiaryName: 'beneficiaryName',
  platformSettingsId: 'platformSettingsId',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PlatformCampaignScalarFieldEnum = {
  id: 'id',
  name: 'name',
  description: 'description',
  type: 'type',
  status: 'status',
  targetType: 'targetType',
  targetAudience: 'targetAudience',
  channels: 'channels',
  startDate: 'startDate',
  endDate: 'endDate',
  emailSubject: 'emailSubject',
  emailContent: 'emailContent',
  inAppMessage: 'inAppMessage',
  ctaText: 'ctaText',
  ctaUrl: 'ctaUrl',
  sentCount: 'sentCount',
  openedCount: 'openedCount',
  clickedCount: 'clickedCount',
  convertedCount: 'convertedCount',
  createdBy: 'createdBy',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  triggerType: 'triggerType',
  triggerEvent: 'triggerEvent',
  isActive: 'isActive'
};

exports.Prisma.PlatformCampaignStepScalarFieldEnum = {
  id: 'id',
  campaignId: 'campaignId',
  stepOrder: 'stepOrder',
  delayMinutes: 'delayMinutes',
  type: 'type',
  subject: 'subject',
  content: 'content',
  templateId: 'templateId',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PlatformCampaignEnrollmentScalarFieldEnum = {
  id: 'id',
  campaignId: 'campaignId',
  tenantId: 'tenantId',
  leadId: 'leadId',
  currentStep: 'currentStep',
  nextStepDueAt: 'nextStepDueAt',
  status: 'status',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PlatformCampaignMessageScalarFieldEnum = {
  id: 'id',
  campaignId: 'campaignId',
  tenantId: 'tenantId',
  leadId: 'leadId',
  recipientEmail: 'recipientEmail',
  recipientName: 'recipientName',
  channel: 'channel',
  subject: 'subject',
  content: 'content',
  status: 'status',
  sentAt: 'sentAt',
  deliveredAt: 'deliveredAt',
  openedAt: 'openedAt',
  clickedAt: 'clickedAt',
  failedAt: 'failedAt',
  errorMessage: 'errorMessage',
  createdAt: 'createdAt'
};

exports.Prisma.PlatformLeadScalarFieldEnum = {
  id: 'id',
  organizationName: 'organizationName',
  contactName: 'contactName',
  email: 'email',
  phone: 'phone',
  type: 'type',
  city: 'city',
  state: 'state',
  country: 'country',
  source: 'source',
  sourceDetails: 'sourceDetails',
  status: 'status',
  score: 'score',
  interestedPlan: 'interestedPlan',
  estimatedBudget: 'estimatedBudget',
  timeline: 'timeline',
  assignedTo: 'assignedTo',
  assignedAt: 'assignedAt',
  convertedToTenant: 'convertedToTenant',
  tenantId: 'tenantId',
  convertedAt: 'convertedAt',
  lastContactedAt: 'lastContactedAt',
  nextFollowUpAt: 'nextFollowUpAt',
  notes: 'notes',
  importBatchId: 'importBatchId',
  importedAt: 'importedAt',
  importedBy: 'importedBy',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PlatformLeadActivityScalarFieldEnum = {
  id: 'id',
  leadId: 'leadId',
  type: 'type',
  outcome: 'outcome',
  notes: 'notes',
  performedBy: 'performedBy',
  createdAt: 'createdAt'
};

exports.Prisma.LeadImportBatchScalarFieldEnum = {
  id: 'id',
  fileName: 'fileName',
  totalRows: 'totalRows',
  successCount: 'successCount',
  errorCount: 'errorCount',
  duplicateCount: 'duplicateCount',
  errors: 'errors',
  importedBy: 'importedBy',
  createdAt: 'createdAt'
};

exports.Prisma.CommunicationTemplateScalarFieldEnum = {
  id: 'id',
  name: 'name',
  type: 'type',
  category: 'category',
  language: 'language',
  subject: 'subject',
  content: 'content',
  header: 'header',
  footer: 'footer',
  metadata: 'metadata',
  variables: 'variables',
  description: 'description',
  isSystem: 'isSystem',
  isShared: 'isShared',
  isRecommended: 'isRecommended',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SortOrder = {
  asc: 'asc',
  desc: 'desc'
};

exports.Prisma.JsonNullValueInput = {
  JsonNull: Prisma.JsonNull
};

exports.Prisma.NullableJsonNullValueInput = {
  DbNull: Prisma.DbNull,
  JsonNull: Prisma.JsonNull
};

exports.Prisma.QueryMode = {
  default: 'default',
  insensitive: 'insensitive'
};

exports.Prisma.JsonNullValueFilter = {
  DbNull: Prisma.DbNull,
  JsonNull: Prisma.JsonNull,
  AnyNull: Prisma.AnyNull
};

exports.Prisma.NullsOrder = {
  first: 'first',
  last: 'last'
};


exports.Prisma.ModelName = {
  OrganizationType: 'OrganizationType',
  Timezone: 'Timezone',
  Country: 'Country',
  State: 'State',
  TenantConfig: 'TenantConfig',
  SuperAdmin: 'SuperAdmin',
  SuperAdminSession: 'SuperAdminSession',
  SuperAdminSessionActivity: 'SuperAdminSessionActivity',
  SecurityEvent: 'SecurityEvent',
  AuthIdentity: 'AuthIdentity',
  CrossPortalSession: 'CrossPortalSession',
  Tenant: 'Tenant',
  SubscriptionPlan: 'SubscriptionPlan',
  SubscriptionPlanPricing: 'SubscriptionPlanPricing',
  Subscription: 'Subscription',
  LicenseType: 'LicenseType',
  SubscriptionPlanLicense: 'SubscriptionPlanLicense',
  SubscriptionLicense: 'SubscriptionLicense',
  LicenseUsageLog: 'LicenseUsageLog',
  IntegrationTemplate: 'IntegrationTemplate',
  IntegrationAssignment: 'IntegrationAssignment',
  Specialty: 'Specialty',
  TenantSpecialty: 'TenantSpecialty',
  AuditLog: 'AuditLog',
  TenantMetrics: 'TenantMetrics',
  TenantActivityLog: 'TenantActivityLog',
  DatabaseInstance: 'DatabaseInstance',
  DatabaseBackupSchedule: 'DatabaseBackupSchedule',
  SuperAdminAPIKey: 'SuperAdminAPIKey',
  APIKeyUsageLog: 'APIKeyUsageLog',
  DatabaseConfigHistory: 'DatabaseConfigHistory',
  VerificationToken: 'VerificationToken',
  PlatformIntegration: 'PlatformIntegration',
  MessagingProviderConfig: 'MessagingProviderConfig',
  BillingProfile: 'BillingProfile',
  PlatformInvoice: 'PlatformInvoice',
  PlatformInvoiceItem: 'PlatformInvoiceItem',
  PlatformSettings: 'PlatformSettings',
  PlatformBankingDetail: 'PlatformBankingDetail',
  PlatformCampaign: 'PlatformCampaign',
  PlatformCampaignStep: 'PlatformCampaignStep',
  PlatformCampaignEnrollment: 'PlatformCampaignEnrollment',
  PlatformCampaignMessage: 'PlatformCampaignMessage',
  PlatformLead: 'PlatformLead',
  PlatformLeadActivity: 'PlatformLeadActivity',
  LeadImportBatch: 'LeadImportBatch',
  CommunicationTemplate: 'CommunicationTemplate'
};

/**
 * This is a stub Prisma Client that will error at runtime if called.
 */
class PrismaClient {
  constructor() {
    return new Proxy(this, {
      get(target, prop) {
        let message
        const runtime = getRuntime()
        if (runtime.isEdge) {
          message = `PrismaClient is not configured to run in ${runtime.prettyName}. In order to run Prisma Client on edge runtime, either:
- Use Prisma Accelerate: https://pris.ly/d/accelerate
- Use Driver Adapters: https://pris.ly/d/driver-adapters
`;
        } else {
          message = 'PrismaClient is unable to run in this browser environment, or has been bundled for the browser (running in `' + runtime.prettyName + '`).'
        }
        
        message += `
If this is unexpected, please open an issue: https://pris.ly/prisma-prisma-bug-report`

        throw new Error(message)
      }
    })
  }
}

exports.PrismaClient = PrismaClient

Object.assign(exports, Prisma)
