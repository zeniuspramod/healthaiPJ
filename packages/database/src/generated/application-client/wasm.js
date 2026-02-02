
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
  cachedLicenses: 'cachedLicenses',
  cachedIntegrations: 'cachedIntegrations',
  lastLicenseSync: 'lastLicenseSync',
  lastIntegrationSync: 'lastIntegrationSync',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.UserScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  email: 'email',
  firstName: 'firstName',
  lastName: 'lastName',
  role: 'role',
  phone: 'phone',
  password: 'password',
  avatar: 'avatar',
  isActive: 'isActive',
  consultationFee: 'consultationFee',
  slotDuration: 'slotDuration',
  bufferTime: 'bufferTime',
  maxDailyAppointments: 'maxDailyAppointments',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.UserSessionScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  userId: 'userId',
  portal: 'portal',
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

exports.Prisma.UserSessionActivityScalarFieldEnum = {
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
  tenantId: 'tenantId',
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

exports.Prisma.PatientScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  mrn: 'mrn',
  firstName: 'firstName',
  lastName: 'lastName',
  dateOfBirth: 'dateOfBirth',
  gender: 'gender',
  email: 'email',
  phone: 'phone',
  address: 'address',
  city: 'city',
  state: 'state',
  country: 'country',
  zipCode: 'zipCode',
  emergencyContactName: 'emergencyContactName',
  emergencyContactRelationship: 'emergencyContactRelationship',
  emergencyContactPhone: 'emergencyContactPhone',
  insuranceProvider: 'insuranceProvider',
  insurancePolicyNumber: 'insurancePolicyNumber',
  insuranceGroupNumber: 'insuranceGroupNumber',
  bloodType: 'bloodType',
  allergies: 'allergies',
  familyHistory: 'familyHistory',
  primaryLanguage: 'primaryLanguage',
  photoUrl: 'photoUrl',
  advanceDirectives: 'advanceDirectives',
  preferredCommunicationMethod: 'preferredCommunicationMethod',
  communicationChannel: 'communicationChannel',
  abhaId: 'abhaId',
  abhaAddress: 'abhaAddress',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ConditionScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  name: 'name',
  code: 'code',
  status: 'status',
  diagnosedDate: 'diagnosedDate',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.InsurancePolicyScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  provider: 'provider',
  policyNumber: 'policyNumber',
  groupNumber: 'groupNumber',
  planName: 'planName',
  coverageType: 'coverageType',
  startDate: 'startDate',
  endDate: 'endDate',
  isPrimary: 'isPrimary',
  status: 'status',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.LifestyleHistoryScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  recordedAt: 'recordedAt',
  dietaryHabits: 'dietaryHabits',
  exerciseFrequency: 'exerciseFrequency',
  sleepDuration: 'sleepDuration',
  smokingStatus: 'smokingStatus',
  alcoholConsumption: 'alcoholConsumption',
  stressLevel: 'stressLevel',
  notes: 'notes',
  recordedBy: 'recordedBy',
  createdAt: 'createdAt'
};

exports.Prisma.ConsentScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  type: 'type',
  title: 'title',
  description: 'description',
  status: 'status',
  grantedDate: 'grantedDate',
  expiryDate: 'expiryDate',
  revokedDate: 'revokedDate',
  witnessName: 'witnessName',
  signatureUrl: 'signatureUrl',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PatientDocumentScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  title: 'title',
  type: 'type',
  fileUrl: 'fileUrl',
  fileType: 'fileType',
  size: 'size',
  uploadDate: 'uploadDate',
  description: 'description',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.WardScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  name: 'name',
  type: 'type',
  floor: 'floor',
  capacity: 'capacity',
  occupiedBeds: 'occupiedBeds',
  nurseInCharge: 'nurseInCharge',
  phone: 'phone',
  defaultDailyRate: 'defaultDailyRate',
  amenities: 'amenities',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.BedScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  wardId: 'wardId',
  bedNumber: 'bedNumber',
  status: 'status',
  features: 'features',
  dailyRate: 'dailyRate',
  isIsolation: 'isIsolation',
  cleaningStartedAt: 'cleaningStartedAt',
  cleaningAssignedTo: 'cleaningAssignedTo',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AdmissionScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  doctorId: 'doctorId',
  bedId: 'bedId',
  admissionDate: 'admissionDate',
  dischargeDate: 'dischargeDate',
  status: 'status',
  admissionType: 'admissionType',
  diagnosis: 'diagnosis',
  symptoms: 'symptoms',
  treatmentPlan: 'treatmentPlan',
  notes: 'notes',
  estimatedDischargeDate: 'estimatedDischargeDate',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AdmissionStatusHistoryScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  admissionId: 'admissionId',
  status: 'status',
  notes: 'notes',
  changedBy: 'changedBy',
  changedAt: 'changedAt'
};

exports.Prisma.BedAssignmentScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  admissionId: 'admissionId',
  bedId: 'bedId',
  assignedDate: 'assignedDate',
  releasedDate: 'releasedDate',
  notes: 'notes'
};

exports.Prisma.OutpatientVisitScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  doctorId: 'doctorId',
  visitDate: 'visitDate',
  visitType: 'visitType',
  status: 'status',
  queueNumber: 'queueNumber',
  checkInTime: 'checkInTime',
  consultationStartTime: 'consultationStartTime',
  consultationEndTime: 'consultationEndTime',
  chiefComplaint: 'chiefComplaint',
  symptoms: 'symptoms',
  diagnosis: 'diagnosis',
  prescription: 'prescription',
  notes: 'notes',
  consultationFee: 'consultationFee',
  paymentMethod: 'paymentMethod',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AppointmentScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  doctorId: 'doctorId',
  appointmentDate: 'appointmentDate',
  duration: 'duration',
  type: 'type',
  status: 'status',
  reasonForVisit: 'reasonForVisit',
  notes: 'notes',
  roomNumber: 'roomNumber',
  cancellationNotes: 'cancellationNotes',
  reminderSent: 'reminderSent',
  reminderSentAt: 'reminderSentAt',
  checkInTime: 'checkInTime',
  checkOutTime: 'checkOutTime',
  metadata: 'metadata',
  slotId: 'slotId',
  paymentStatus: 'paymentStatus',
  paymentRequired: 'paymentRequired',
  bufferTimeAfter: 'bufferTimeAfter',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TelehealthSessionScalarFieldEnum = {
  id: 'id',
  appointmentId: 'appointmentId',
  provider: 'provider',
  roomId: 'roomId',
  roomUrl: 'roomUrl',
  status: 'status',
  startTime: 'startTime',
  endTime: 'endTime',
  recordingUrl: 'recordingUrl',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.DoctorScheduleScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  doctorId: 'doctorId',
  dayOfWeek: 'dayOfWeek',
  startTime: 'startTime',
  endTime: 'endTime',
  slotDuration: 'slotDuration',
  bufferTime: 'bufferTime',
  breakStartTime: 'breakStartTime',
  breakEndTime: 'breakEndTime',
  isActive: 'isActive',
  effectiveFrom: 'effectiveFrom',
  effectiveUntil: 'effectiveUntil',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.DoctorAvailabilityScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  doctorId: 'doctorId',
  date: 'date',
  isAvailable: 'isAvailable',
  startTime: 'startTime',
  endTime: 'endTime',
  reason: 'reason',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AppointmentSlotScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  doctorId: 'doctorId',
  date: 'date',
  startTime: 'startTime',
  endTime: 'endTime',
  duration: 'duration',
  status: 'status',
  appointmentId: 'appointmentId',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AppointmentPaymentScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  appointmentId: 'appointmentId',
  amount: 'amount',
  paidAmount: 'paidAmount',
  balanceAmount: 'balanceAmount',
  paymentMethod: 'paymentMethod',
  paymentStatus: 'paymentStatus',
  transactionId: 'transactionId',
  transactionDate: 'transactionDate',
  consultationFee: 'consultationFee',
  registrationFee: 'registrationFee',
  additionalCharges: 'additionalCharges',
  discount: 'discount',
  insuranceClaimed: 'insuranceClaimed',
  insuranceAmount: 'insuranceAmount',
  refundAmount: 'refundAmount',
  refundDate: 'refundDate',
  refundReason: 'refundReason',
  notes: 'notes',
  receiptNumber: 'receiptNumber',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  createdBy: 'createdBy'
};

exports.Prisma.PaymentMethodConfigScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  method: 'method',
  displayName: 'displayName',
  isEnabled: 'isEnabled',
  requiresAdvance: 'requiresAdvance',
  minAdvancePercent: 'minAdvancePercent',
  gatewayProvider: 'gatewayProvider',
  gatewayKey: 'gatewayKey',
  gatewaySecret: 'gatewaySecret',
  allowPartialPayment: 'allowPartialPayment',
  cancellationPolicy: 'cancellationPolicy',
  refundPolicy: 'refundPolicy',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.MedicalRecordScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  doctorId: 'doctorId',
  visitDate: 'visitDate',
  chiefComplaint: 'chiefComplaint',
  symptoms: 'symptoms',
  diagnosis: 'diagnosis',
  prescription: 'prescription',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TreatmentPlanScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  doctorId: 'doctorId',
  diagnosis: 'diagnosis',
  goals: 'goals',
  medications: 'medications',
  procedures: 'procedures',
  followUp: 'followUp',
  startDate: 'startDate',
  endDate: 'endDate',
  status: 'status',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.LabTestScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  code: 'code',
  name: 'name',
  category: 'category',
  description: 'description',
  price: 'price',
  turnaround: 'turnaround',
  sampleType: 'sampleType',
  normalRange: 'normalRange',
  unit: 'unit',
  requiresFasting: 'requiresFasting',
  instructions: 'instructions',
  durationMinutes: 'durationMinutes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.LabPackageScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  name: 'name',
  description: 'description',
  price: 'price',
  durationMinutes: 'durationMinutes',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ReferringProviderScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  name: 'name',
  phone: 'phone',
  email: 'email',
  clinicName: 'clinicName',
  address: 'address',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.CommissionRuleScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  referringProviderId: 'referringProviderId',
  testId: 'testId',
  packageId: 'packageId',
  type: 'type',
  value: 'value',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.CommissionLedgerScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  referringProviderId: 'referringProviderId',
  invoiceId: 'invoiceId',
  amount: 'amount',
  status: 'status',
  paidAt: 'paidAt',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ChatSessionScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  userPhone: 'userPhone',
  channel: 'channel',
  state: 'state',
  metadata: 'metadata',
  lastActive: 'lastActive'
};

exports.Prisma.LabOrderScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  orderNumber: 'orderNumber',
  clinicalNotes: 'clinicalNotes',
  expectedCompletionDate: 'expectedCompletionDate',
  patientId: 'patientId',
  doctorId: 'doctorId',
  testCode: 'testCode',
  testName: 'testName',
  status: 'status',
  priority: 'priority',
  orderDate: 'orderDate',
  collectionDate: 'collectionDate',
  resultDate: 'resultDate',
  result: 'result',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.LabResultScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  labOrderId: 'labOrderId',
  testId: 'testId',
  testName: 'testName',
  patientId: 'patientId',
  resultDate: 'resultDate',
  status: 'status',
  interpretation: 'interpretation',
  criticalValues: 'criticalValues',
  reportedBy: 'reportedBy',
  reportedDate: 'reportedDate',
  reviewedBy: 'reviewedBy',
  reviewedDate: 'reviewedDate',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.LabResultItemScalarFieldEnum = {
  id: 'id',
  labResultId: 'labResultId',
  parameter: 'parameter',
  value: 'value',
  unit: 'unit',
  normalRange: 'normalRange',
  flag: 'flag',
  notes: 'notes'
};

exports.Prisma.LabSampleScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  sampleNumber: 'sampleNumber',
  labOrderId: 'labOrderId',
  sampleType: 'sampleType',
  status: 'status',
  collectionDate: 'collectionDate',
  collectedBy: 'collectedBy',
  receivedDate: 'receivedDate',
  receivedBy: 'receivedBy',
  rejectionReason: 'rejectionReason',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ImagingOrderScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  doctorId: 'doctorId',
  status: 'status',
  orderDate: 'orderDate',
  orderNumber: 'orderNumber',
  imagingType: 'imagingType',
  bodyPart: 'bodyPart',
  priority: 'priority',
  clinicalIndication: 'clinicalIndication',
  findings: 'findings',
  impression: 'impression',
  radiologistNotes: 'radiologistNotes',
  scheduledDate: 'scheduledDate',
  completedDate: 'completedDate',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.QueueTokenScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  visitId: 'visitId',
  invoiceId: 'invoiceId',
  tokenNumber: 'tokenNumber',
  series: 'series',
  sequence: 'sequence',
  status: 'status',
  station: 'station',
  generatedAt: 'generatedAt',
  calledAt: 'calledAt',
  completedAt: 'completedAt'
};

exports.Prisma.MedicationScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  code: 'code',
  name: 'name',
  genericName: 'genericName',
  category: 'category',
  dosageForm: 'dosageForm',
  strength: 'strength',
  manufacturer: 'manufacturer',
  price: 'price',
  stock: 'stock',
  reorderLevel: 'reorderLevel',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PrescriptionOrderScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  doctorId: 'doctorId',
  medicationCode: 'medicationCode',
  medicationName: 'medicationName',
  medicationId: 'medicationId',
  dosage: 'dosage',
  frequency: 'frequency',
  duration: 'duration',
  quantity: 'quantity',
  refills: 'refills',
  instructions: 'instructions',
  status: 'status',
  prescribedDate: 'prescribedDate',
  dispensedDate: 'dispensedDate',
  dispensedBy: 'dispensedBy',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.StockMovementScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  medicationId: 'medicationId',
  movementType: 'movementType',
  quantity: 'quantity',
  previousStock: 'previousStock',
  newStock: 'newStock',
  notes: 'notes',
  createdAt: 'createdAt'
};

exports.Prisma.RateListScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  name: 'name',
  type: 'type',
  isDefault: 'isDefault',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.RateListItemScalarFieldEnum = {
  id: 'id',
  rateListId: 'rateListId',
  itemId: 'itemId',
  itemType: 'itemType',
  price: 'price',
  discount: 'discount'
};

exports.Prisma.InvoiceScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  invoiceNumber: 'invoiceNumber',
  invoiceDate: 'invoiceDate',
  dueDate: 'dueDate',
  totalAmount: 'totalAmount',
  paidAmount: 'paidAmount',
  status: 'status',
  items: 'items',
  notes: 'notes',
  paymentMode: 'paymentMode',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PaymentScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  invoiceId: 'invoiceId',
  amount: 'amount',
  currency: 'currency',
  method: 'method',
  status: 'status',
  transactionId: 'transactionId',
  paymentDate: 'paymentDate',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.DepartmentScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  name: 'name',
  head: 'head',
  phone: 'phone',
  email: 'email',
  location: 'location',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.StaffMemberScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  departmentId: 'departmentId',
  employeeId: 'employeeId',
  firstName: 'firstName',
  lastName: 'lastName',
  role: 'role',
  position: 'position',
  specialization: 'specialization',
  licenseNumber: 'licenseNumber',
  licenseExpiry: 'licenseExpiry',
  qualifications: 'qualifications',
  experience: 'experience',
  joinDate: 'joinDate',
  employmentType: 'employmentType',
  salary: 'salary',
  emergencyContactName: 'emergencyContactName',
  emergencyContactRelationship: 'emergencyContactRelationship',
  emergencyContactPhone: 'emergencyContactPhone',
  address: 'address',
  dateOfBirth: 'dateOfBirth',
  bloodType: 'bloodType',
  skills: 'skills',
  languages: 'languages',
  phone: 'phone',
  email: 'email',
  status: 'status',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  userId: 'userId'
};

exports.Prisma.CertificationScalarFieldEnum = {
  id: 'id',
  staffId: 'staffId',
  name: 'name',
  issuingBody: 'issuingBody',
  issueDate: 'issueDate',
  expiryDate: 'expiryDate',
  licenseNumber: 'licenseNumber',
  status: 'status',
  verificationUrl: 'verificationUrl',
  attachments: 'attachments',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.LeaveRequestScalarFieldEnum = {
  id: 'id',
  staffId: 'staffId',
  type: 'type',
  startDate: 'startDate',
  endDate: 'endDate',
  reason: 'reason',
  status: 'status',
  approvedBy: 'approvedBy',
  approvedAt: 'approvedAt',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AttendanceScalarFieldEnum = {
  id: 'id',
  staffId: 'staffId',
  date: 'date',
  status: 'status',
  checkIn: 'checkIn',
  checkOut: 'checkOut',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ShiftScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  staffId: 'staffId',
  shiftDate: 'shiftDate',
  startTime: 'startTime',
  endTime: 'endTime',
  shiftType: 'shiftType',
  status: 'status',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TriageAssessmentScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  arrivalTime: 'arrivalTime',
  chiefComplaint: 'chiefComplaint',
  vitalSigns: 'vitalSigns',
  painLevel: 'painLevel',
  consciousLevel: 'consciousLevel',
  priority: 'priority',
  assignedArea: 'assignedArea',
  triageNurse: 'triageNurse',
  notes: 'notes',
  status: 'status',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ReferralScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  referringDoctorId: 'referringDoctorId',
  referringProviderId: 'referringProviderId',
  specialistId: 'specialistId',
  specialtyRequired: 'specialtyRequired',
  reason: 'reason',
  urgency: 'urgency',
  status: 'status',
  referralDate: 'referralDate',
  appointmentDate: 'appointmentDate',
  notes: 'notes',
  specialistNotes: 'specialistNotes',
  attachments: 'attachments',
  commissionAmount: 'commissionAmount',
  commissionStatus: 'commissionStatus',
  commissionPaidDate: 'commissionPaidDate',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.MessageScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  senderId: 'senderId',
  senderType: 'senderType',
  receiverId: 'receiverId',
  receiverType: 'receiverType',
  channel: 'channel',
  status: 'status',
  subject: 'subject',
  content: 'content',
  attachments: 'attachments',
  threadId: 'threadId',
  sentAt: 'sentAt',
  deliveredAt: 'deliveredAt',
  readAt: 'readAt',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SurveyScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  title: 'title',
  description: 'description',
  targetAudience: 'targetAudience',
  status: 'status',
  startDate: 'startDate',
  endDate: 'endDate',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SurveyQuestionScalarFieldEnum = {
  id: 'id',
  surveyId: 'surveyId',
  questionText: 'questionText',
  questionType: 'questionType',
  options: 'options',
  isRequired: 'isRequired',
  order: 'order'
};

exports.Prisma.SurveyResponseScalarFieldEnum = {
  id: 'id',
  surveyId: 'surveyId',
  patientId: 'patientId',
  submittedAt: 'submittedAt'
};

exports.Prisma.SurveyAnswerScalarFieldEnum = {
  id: 'id',
  responseId: 'responseId',
  questionId: 'questionId',
  answer: 'answer'
};

exports.Prisma.SurgeryScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  surgeonId: 'surgeonId',
  operationTheaterId: 'operationTheaterId',
  surgeryType: 'surgeryType',
  procedure: 'procedure',
  scheduledDate: 'scheduledDate',
  startTime: 'startTime',
  endTime: 'endTime',
  status: 'status',
  priority: 'priority',
  estimatedDuration: 'estimatedDuration',
  actualDuration: 'actualDuration',
  anesthesiaType: 'anesthesiaType',
  preOpNotes: 'preOpNotes',
  postOpNotes: 'postOpNotes',
  complications: 'complications',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.OperationTheaterScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  name: 'name',
  location: 'location',
  status: 'status',
  capacity: 'capacity',
  equipment: 'equipment',
  specialization: 'specialization',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SurgeryTeamMemberScalarFieldEnum = {
  id: 'id',
  surgeryId: 'surgeryId',
  userId: 'userId',
  role: 'role',
  createdAt: 'createdAt'
};

exports.Prisma.PatientLifestyleScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  dietaryHabits: 'dietaryHabits',
  exerciseFrequency: 'exerciseFrequency',
  sleepDuration: 'sleepDuration',
  smokingStatus: 'smokingStatus',
  alcoholConsumption: 'alcoholConsumption',
  stressLevel: 'stressLevel',
  updatedAt: 'updatedAt'
};

exports.Prisma.SocialDeterminantScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  housingStatus: 'housingStatus',
  financialStability: 'financialStability',
  transportationAccess: 'transportationAccess',
  foodSecurity: 'foodSecurity',
  socialSupport: 'socialSupport',
  educationLevel: 'educationLevel',
  updatedAt: 'updatedAt'
};

exports.Prisma.MentalHealthAssessmentScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  assessmentDate: 'assessmentDate',
  type: 'type',
  score: 'score',
  interpretation: 'interpretation',
  notes: 'notes',
  createdAt: 'createdAt'
};

exports.Prisma.AIInsightScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  type: 'type',
  title: 'title',
  description: 'description',
  confidenceScore: 'confidenceScore',
  agentVersion: 'agentVersion',
  modelVersion: 'modelVersion',
  status: 'status',
  generatedAt: 'generatedAt',
  isDismissed: 'isDismissed'
};

exports.Prisma.CareGapScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  title: 'title',
  description: 'description',
  status: 'status',
  dueDate: 'dueDate',
  closedAt: 'closedAt',
  createdAt: 'createdAt'
};

exports.Prisma.PatientJourneyScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  stage: 'stage',
  status: 'status',
  startDate: 'startDate',
  endDate: 'endDate',
  description: 'description',
  createdAt: 'createdAt'
};

exports.Prisma.SymptomLogScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  symptom: 'symptom',
  severity: 'severity',
  onset: 'onset',
  duration: 'duration',
  triggers: 'triggers',
  notes: 'notes',
  status: 'status',
  loggedAt: 'loggedAt'
};

exports.Prisma.ReminderScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  title: 'title',
  description: 'description',
  type: 'type',
  priority: 'priority',
  channel: 'channel',
  recurrence: 'recurrence',
  dueDate: 'dueDate',
  status: 'status',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.VitalSignScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  recordedAt: 'recordedAt',
  bloodPressureSystolic: 'bloodPressureSystolic',
  bloodPressureDiastolic: 'bloodPressureDiastolic',
  heartRate: 'heartRate',
  temperature: 'temperature',
  weight: 'weight',
  height: 'height',
  bmi: 'bmi',
  oxygenSaturation: 'oxygenSaturation',
  painLevel: 'painLevel',
  respiratoryRate: 'respiratoryRate',
  recordedBy: 'recordedBy',
  recordedByName: 'recordedByName',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ClinicalDecisionScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  agentType: 'agentType',
  agentVersion: 'agentVersion',
  modelVersion: 'modelVersion',
  patientId: 'patientId',
  encounterId: 'encounterId',
  recommendation: 'recommendation',
  confidenceScore: 'confidenceScore',
  rationale: 'rationale',
  riskLevel: 'riskLevel',
  clinicianId: 'clinicianId',
  decision: 'decision',
  overrideReason: 'overrideReason',
  modificationDetails: 'modificationDetails',
  createdAt: 'createdAt',
  decisionMadeAt: 'decisionMadeAt'
};

exports.Prisma.AgentSystemScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  name: 'name',
  key: 'key',
  status: 'status',
  version: 'version',
  configuration: 'configuration',
  lastHeartbeat: 'lastHeartbeat',
  updatedAt: 'updatedAt'
};

exports.Prisma.IntegrationScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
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
  assignmentId: 'assignmentId',
  isOverride: 'isOverride',
  overridesIntegrationId: 'overridesIntegrationId',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.IntegrationLogScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  integrationId: 'integrationId',
  provider: 'provider',
  category: 'category',
  action: 'action',
  status: 'status',
  requestData: 'requestData',
  responseData: 'responseData',
  errorMessage: 'errorMessage',
  duration: 'duration',
  createdAt: 'createdAt'
};

exports.Prisma.SortOrder = {
  asc: 'asc',
  desc: 'desc'
};

exports.Prisma.NullableJsonNullValueInput = {
  DbNull: Prisma.DbNull,
  JsonNull: Prisma.JsonNull
};

exports.Prisma.JsonNullValueInput = {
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
  TenantConfig: 'TenantConfig',
  User: 'User',
  UserSession: 'UserSession',
  UserSessionActivity: 'UserSessionActivity',
  SecurityEvent: 'SecurityEvent',
  Patient: 'Patient',
  Condition: 'Condition',
  InsurancePolicy: 'InsurancePolicy',
  LifestyleHistory: 'LifestyleHistory',
  Consent: 'Consent',
  PatientDocument: 'PatientDocument',
  Ward: 'Ward',
  Bed: 'Bed',
  Admission: 'Admission',
  AdmissionStatusHistory: 'AdmissionStatusHistory',
  BedAssignment: 'BedAssignment',
  OutpatientVisit: 'OutpatientVisit',
  Appointment: 'Appointment',
  TelehealthSession: 'TelehealthSession',
  DoctorSchedule: 'DoctorSchedule',
  DoctorAvailability: 'DoctorAvailability',
  AppointmentSlot: 'AppointmentSlot',
  AppointmentPayment: 'AppointmentPayment',
  PaymentMethodConfig: 'PaymentMethodConfig',
  MedicalRecord: 'MedicalRecord',
  TreatmentPlan: 'TreatmentPlan',
  LabTest: 'LabTest',
  LabPackage: 'LabPackage',
  ReferringProvider: 'ReferringProvider',
  CommissionRule: 'CommissionRule',
  CommissionLedger: 'CommissionLedger',
  ChatSession: 'ChatSession',
  LabOrder: 'LabOrder',
  LabResult: 'LabResult',
  LabResultItem: 'LabResultItem',
  LabSample: 'LabSample',
  ImagingOrder: 'ImagingOrder',
  QueueToken: 'QueueToken',
  Medication: 'Medication',
  PrescriptionOrder: 'PrescriptionOrder',
  StockMovement: 'StockMovement',
  RateList: 'RateList',
  RateListItem: 'RateListItem',
  Invoice: 'Invoice',
  Payment: 'Payment',
  Department: 'Department',
  StaffMember: 'StaffMember',
  Certification: 'Certification',
  LeaveRequest: 'LeaveRequest',
  Attendance: 'Attendance',
  Shift: 'Shift',
  TriageAssessment: 'TriageAssessment',
  Referral: 'Referral',
  Message: 'Message',
  Survey: 'Survey',
  SurveyQuestion: 'SurveyQuestion',
  SurveyResponse: 'SurveyResponse',
  SurveyAnswer: 'SurveyAnswer',
  Surgery: 'Surgery',
  OperationTheater: 'OperationTheater',
  SurgeryTeamMember: 'SurgeryTeamMember',
  PatientLifestyle: 'PatientLifestyle',
  SocialDeterminant: 'SocialDeterminant',
  MentalHealthAssessment: 'MentalHealthAssessment',
  AIInsight: 'AIInsight',
  CareGap: 'CareGap',
  PatientJourney: 'PatientJourney',
  SymptomLog: 'SymptomLog',
  Reminder: 'Reminder',
  VitalSign: 'VitalSign',
  ClinicalDecision: 'ClinicalDecision',
  AgentSystem: 'AgentSystem',
  Integration: 'Integration',
  IntegrationLog: 'IntegrationLog'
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
