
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
  currency: 'currency',
  dateFormat: 'dateFormat',
  systemOfMeasurement: 'systemOfMeasurement',
  cachedLicenses: 'cachedLicenses',
  cachedIntegrations: 'cachedIntegrations',
  lastLicenseSync: 'lastLicenseSync',
  lastIntegrationSync: 'lastIntegrationSync',
  legalName: 'legalName',
  addressLine1: 'addressLine1',
  addressLine2: 'addressLine2',
  city: 'city',
  state: 'state',
  postalCode: 'postalCode',
  gstin: 'gstin',
  phone: 'phone',
  email: 'email',
  logoUrl: 'logoUrl',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.VoiceAgentConfigScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  isActive: 'isActive',
  agentName: 'agentName',
  systemPrompt: 'systemPrompt',
  voiceId: 'voiceId',
  allowedTools: 'allowedTools',
  firstMessage: 'firstMessage',
  updatedAt: 'updatedAt',
  createdAt: 'createdAt'
};

exports.Prisma.AgentScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  name: 'name',
  slug: 'slug',
  description: 'description',
  agentType: 'agentType',
  channels: 'channels',
  voiceConfig: 'voiceConfig',
  chatConfig: 'chatConfig',
  whatsappConfig: 'whatsappConfig',
  emailConfig: 'emailConfig',
  llmConfig: 'llmConfig',
  systemPrompt: 'systemPrompt',
  allowedTools: 'allowedTools',
  isRouter: 'isRouter',
  routingRules: 'routingRules',
  maxTurns: 'maxTurns',
  fallbackMessage: 'fallbackMessage',
  isOutbound: 'isOutbound',
  isActive: 'isActive',
  priority: 'priority',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AgentHandoffScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  fromAgentId: 'fromAgentId',
  toAgentId: 'toAgentId',
  intent: 'intent',
  keywords: 'keywords',
  confidence: 'confidence',
  handoffMessage: 'handoffMessage',
  returnToMaster: 'returnToMaster',
  isActive: 'isActive',
  priority: 'priority',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ConversationScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  channel: 'channel',
  channelId: 'channelId',
  userId: 'userId',
  contactPhone: 'contactPhone',
  contactEmail: 'contactEmail',
  contactName: 'contactName',
  agentId: 'agentId',
  agentPath: 'agentPath',
  campaignId: 'campaignId',
  status: 'status',
  direction: 'direction',
  duration: 'duration',
  messageCount: 'messageCount',
  outcome: 'outcome',
  sentiment: 'sentiment',
  summary: 'summary',
  provider: 'provider',
  providerId: 'providerId',
  estimatedCost: 'estimatedCost',
  metadata: 'metadata',
  startedAt: 'startedAt',
  completedAt: 'completedAt'
};

exports.Prisma.ConversationMessageScalarFieldEnum = {
  id: 'id',
  conversationId: 'conversationId',
  role: 'role',
  content: 'content',
  contentType: 'contentType',
  channel: 'channel',
  channelData: 'channelData',
  toolCalls: 'toolCalls',
  toolResults: 'toolResults',
  metadata: 'metadata',
  createdAt: 'createdAt'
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

exports.Prisma.PatientScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  mrn: 'mrn',
  firstName: 'firstName',
  lastName: 'lastName',
  dateOfBirth: 'dateOfBirth',
  age: 'age',
  gender: 'gender',
  phone: 'phone',
  email: 'email',
  aadharNumber: 'aadharNumber',
  abhaId: 'abhaId',
  abhaAddress: 'abhaAddress',
  addressLine1: 'addressLine1',
  addressLine2: 'addressLine2',
  city: 'city',
  state: 'state',
  pincode: 'pincode',
  bloodGroup: 'bloodGroup',
  allergies: 'allergies',
  guardianName: 'guardianName',
  guardianPhone: 'guardianPhone',
  guardianRelation: 'guardianRelation',
  whatsappConsent: 'whatsappConsent',
  whatsappConsentDate: 'whatsappConsentDate',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.LabTestScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  code: 'code',
  name: 'name',
  category: 'category',
  subCategory: 'subCategory',
  mrp: 'mrp',
  b2bPrice: 'b2bPrice',
  homeCollectionCharge: 'homeCollectionCharge',
  sampleType: 'sampleType',
  sampleVolume: 'sampleVolume',
  container: 'container',
  turnaroundTime: 'turnaroundTime',
  methodology: 'methodology',
  normalRangeMale: 'normalRangeMale',
  normalRangeFemale: 'normalRangeFemale',
  normalRangeChild: 'normalRangeChild',
  unit: 'unit',
  criticalValueMin: 'criticalValueMin',
  criticalValueMax: 'criticalValueMax',
  nablAccredited: 'nablAccredited',
  nablScopeNumber: 'nablScopeNumber',
  capAccredited: 'capAccredited',
  ayushmanEligible: 'ayushmanEligible',
  gstRate: 'gstRate',
  hsnCode: 'hsnCode',
  requiresFasting: 'requiresFasting',
  fastingHours: 'fastingHours',
  morningOnly: 'morningOnly',
  requiresConsent: 'requiresConsent',
  isActive: 'isActive',
  testingDuration: 'testingDuration',
  capacityWeight: 'capacityWeight',
  equipmentId: 'equipmentId',
  instructions: 'instructions',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TestParameterScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  testId: 'testId',
  code: 'code',
  name: 'name',
  displayOrder: 'displayOrder',
  dataType: 'dataType',
  unit: 'unit',
  minValue: 'minValue',
  maxValue: 'maxValue',
  decimalPlaces: 'decimalPlaces',
  allowedValues: 'allowedValues',
  groupName: 'groupName',
  isMandatory: 'isMandatory',
  isCritical: 'isCritical',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TestParameterReferenceRangeScalarFieldEnum = {
  id: 'id',
  parameterId: 'parameterId',
  gender: 'gender',
  ageMin: 'ageMin',
  ageMax: 'ageMax',
  minValue: 'minValue',
  maxValue: 'maxValue',
  textValue: 'textValue',
  interpretation: 'interpretation',
  createdAt: 'createdAt'
};

exports.Prisma.TestPackageScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  code: 'code',
  name: 'name',
  description: 'description',
  category: 'category',
  mrp: 'mrp',
  individualPrice: 'individualPrice',
  discountedPrice: 'discountedPrice',
  discountPercent: 'discountPercent',
  b2bPrice: 'b2bPrice',
  isActive: 'isActive',
  isCorporate: 'isCorporate',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TestPackageItemScalarFieldEnum = {
  id: 'id',
  packageId: 'packageId',
  testId: 'testId'
};

exports.Prisma.AppointmentSlotScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  serviceType: 'serviceType',
  doctorId: 'doctorId',
  roomId: 'roomId',
  date: 'date',
  startTime: 'startTime',
  endTime: 'endTime',
  duration: 'duration',
  maxBookings: 'maxBookings',
  currentBookings: 'currentBookings',
  generatedFrom: 'generatedFrom',
  templateId: 'templateId',
  userId: 'userId',
  isOverride: 'isOverride',
  isActive: 'isActive'
};

exports.Prisma.CapacityBlockScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  serviceType: 'serviceType',
  date: 'date',
  hourBlock: 'hourBlock',
  totalCapacity: 'totalCapacity',
  scheduledCount: 'scheduledCount',
  walkinCount: 'walkinCount',
  availableCapacity: 'availableCapacity',
  equipmentId: 'equipmentId',
  roomId: 'roomId',
  status: 'status',
  blockReason: 'blockReason',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.HomeCollectionSlotScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  areaCode: 'areaCode',
  areaName: 'areaName',
  date: 'date',
  timeWindow: 'timeWindow',
  maxCollections: 'maxCollections',
  bookedCount: 'bookedCount',
  routeId: 'routeId',
  phlebotomistId: 'phlebotomistId',
  routeStatus: 'routeStatus',
  estimatedStartTime: 'estimatedStartTime',
  estimatedEndTime: 'estimatedEndTime',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ServiceableAreaScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  pincode: 'pincode',
  areaName: 'areaName',
  city: 'city',
  state: 'state',
  isActive: 'isActive',
  homeCollectionFee: 'homeCollectionFee',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AppointmentScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  appointmentNumber: 'appointmentNumber',
  patientId: 'patientId',
  patientPhone: 'patientPhone',
  bookingType: 'bookingType',
  capacityBlockId: 'capacityBlockId',
  capacityWeight: 'capacityWeight',
  appointmentDate: 'appointmentDate',
  appointmentTime: 'appointmentTime',
  homeCollectionSlotId: 'homeCollectionSlotId',
  collectionAddress: 'collectionAddress',
  collectionLandmark: 'collectionLandmark',
  collectionPincode: 'collectionPincode',
  appointmentType: 'appointmentType',
  serviceType: 'serviceType',
  serviceId: 'serviceId',
  bookingSource: 'bookingSource',
  testsConfirmed: 'testsConfirmed',
  paymentRequired: 'paymentRequired',
  patientNotes: 'patientNotes',
  totalAmount: 'totalAmount',
  advanceAmount: 'advanceAmount',
  paidAmount: 'paidAmount',
  balanceAmount: 'balanceAmount',
  paymentStatus: 'paymentStatus',
  paymentTiming: 'paymentTiming',
  doctorId: 'doctorId',
  technicianId: 'technicianId',
  status: 'status',
  chiefComplaint: 'chiefComplaint',
  clinicalNotes: 'clinicalNotes',
  reminderSent: 'reminderSent',
  reminderSentAt: 'reminderSentAt',
  checkedInAt: 'checkedInAt',
  completedAt: 'completedAt',
  cancelledAt: 'cancelledAt',
  cancellationReason: 'cancellationReason',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  appointmentSlotId: 'appointmentSlotId'
};

exports.Prisma.LabOrderScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  orderNumber: 'orderNumber',
  patientId: 'patientId',
  sourceType: 'sourceType',
  referringProviderId: 'referringProviderId',
  referringHospitalId: 'referringHospitalId',
  corporateId: 'corporateId',
  collectionMode: 'collectionMode',
  collectionAddress: 'collectionAddress',
  collectionDate: 'collectionDate',
  collectionTimeSlot: 'collectionTimeSlot',
  phlebotomistId: 'phlebotomistId',
  routeId: 'routeId',
  barcodeNumber: 'barcodeNumber',
  sampleCollectedAt: 'sampleCollectedAt',
  sampleReceivedAt: 'sampleReceivedAt',
  status: 'status',
  priority: 'priority',
  consentSigned: 'consentSigned',
  aadharVerified: 'aadharVerified',
  totalAmount: 'totalAmount',
  discountAmount: 'discountAmount',
  gstAmount: 'gstAmount',
  netAmount: 'netAmount',
  paymentStatus: 'paymentStatus',
  queueToken: 'queueToken',
  queueDate: 'queueDate',
  checkedInAt: 'checkedInAt',
  queueJoinedAt: 'queueJoinedAt',
  sampleCollectionStartedAt: 'sampleCollectionStartedAt',
  processingStartedAt: 'processingStartedAt',
  processingCompletedAt: 'processingCompletedAt',
  resultsVerifiedAt: 'resultsVerifiedAt',
  resultsReleasedAt: 'resultsReleasedAt',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
  packageId: 'packageId'
};

exports.Prisma.LabOrderItemScalarFieldEnum = {
  id: 'id',
  orderId: 'orderId',
  itemType: 'itemType',
  testId: 'testId',
  packageId: 'packageId',
  name: 'name',
  price: 'price'
};

exports.Prisma.SampleTrackingScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  orderId: 'orderId',
  barcodeNumber: 'barcodeNumber',
  sampleType: 'sampleType',
  containerType: 'containerType',
  collectedAt: 'collectedAt',
  collectedBy: 'collectedBy',
  receivedAt: 'receivedAt',
  receivedBy: 'receivedBy',
  processedAt: 'processedAt',
  processedBy: 'processedBy',
  status: 'status',
  rejectionReason: 'rejectionReason',
  temperature: 'temperature',
  storageLocation: 'storageLocation',
  chainOfCustody: 'chainOfCustody',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.QualityControlScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  testId: 'testId',
  qcDate: 'qcDate',
  qcLevel: 'qcLevel',
  lotNumber: 'lotNumber',
  expectedValue: 'expectedValue',
  observedValue: 'observedValue',
  unit: 'unit',
  withinRange: 'withinRange',
  deviation: 'deviation',
  performedBy: 'performedBy',
  instrumentId: 'instrumentId',
  notes: 'notes'
};

exports.Prisma.LabResultScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  orderId: 'orderId',
  patientId: 'patientId',
  reportNumber: 'reportNumber',
  reportDate: 'reportDate',
  status: 'status',
  enteredBy: 'enteredBy',
  verifiedBy: 'verifiedBy',
  verifiedAt: 'verifiedAt',
  deliveryMode: 'deliveryMode',
  deliveredAt: 'deliveredAt',
  hasCriticalValues: 'hasCriticalValues',
  criticalNotifiedAt: 'criticalNotifiedAt',
  pdfUrl: 'pdfUrl',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.LabResultItemScalarFieldEnum = {
  id: 'id',
  resultId: 'resultId',
  testId: 'testId',
  parameterId: 'parameterId',
  testName: 'testName',
  parameter: 'parameter',
  value: 'value',
  unit: 'unit',
  normalRange: 'normalRange',
  flag: 'flag',
  isCritical: 'isCritical'
};

exports.Prisma.LabResultHistoryScalarFieldEnum = {
  id: 'id',
  resultId: 'resultId',
  status: 'status',
  previousStatus: 'previousStatus',
  changedBy: 'changedBy',
  reason: 'reason',
  createdAt: 'createdAt'
};

exports.Prisma.ImagingServiceScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  code: 'code',
  name: 'name',
  category: 'category',
  subCategory: 'subCategory',
  mrp: 'mrp',
  b2bPrice: 'b2bPrice',
  gstRate: 'gstRate',
  hsnCode: 'hsnCode',
  testingDuration: 'testingDuration',
  requiresAppointment: 'requiresAppointment',
  requiresContrast: 'requiresContrast',
  requiresFasting: 'requiresFasting',
  morningOnly: 'morningOnly',
  preparation: 'preparation',
  requiresConsent: 'requiresConsent',
  radiationExposure: 'radiationExposure',
  equipmentId: 'equipmentId',
  turnaroundTime: 'turnaroundTime',
  capacityWeight: 'capacityWeight',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ImagingOrderScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  orderNumber: 'orderNumber',
  patientId: 'patientId',
  serviceId: 'serviceId',
  serviceName: 'serviceName',
  category: 'category',
  clinicalIndication: 'clinicalIndication',
  referringProviderId: 'referringProviderId',
  appointmentId: 'appointmentId',
  scheduledDate: 'scheduledDate',
  status: 'status',
  priority: 'priority',
  findings: 'findings',
  impression: 'impression',
  radiologistId: 'radiologistId',
  reportedAt: 'reportedAt',
  dicomUrl: 'dicomUrl',
  imageUrls: 'imageUrls',
  reportPdfUrl: 'reportPdfUrl',
  amount: 'amount',
  paymentStatus: 'paymentStatus',
  queueToken: 'queueToken',
  queueDate: 'queueDate',
  checkedInAt: 'checkedInAt',
  queueJoinedAt: 'queueJoinedAt',
  imagingStartedAt: 'imagingStartedAt',
  imagingCompletedAt: 'imagingCompletedAt',
  reportStartedAt: 'reportStartedAt',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ImagingOrderItemScalarFieldEnum = {
  id: 'id',
  imagingOrderId: 'imagingOrderId',
  serviceId: 'serviceId',
  serviceName: 'serviceName',
  category: 'category',
  price: 'price'
};

exports.Prisma.ImagingOrderHistoryScalarFieldEnum = {
  id: 'id',
  orderId: 'orderId',
  status: 'status',
  previousStatus: 'previousStatus',
  changedBy: 'changedBy',
  reason: 'reason',
  createdAt: 'createdAt'
};

exports.Prisma.ConsultationServiceScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  name: 'name',
  specialty: 'specialty',
  consultationFee: 'consultationFee',
  followUpFee: 'followUpFee',
  duration: 'duration',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ConsultationScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  consultationNumber: 'consultationNumber',
  patientId: 'patientId',
  serviceId: 'serviceId',
  doctorId: 'doctorId',
  consultationType: 'consultationType',
  appointmentId: 'appointmentId',
  consultationDate: 'consultationDate',
  chiefComplaint: 'chiefComplaint',
  history: 'history',
  examination: 'examination',
  diagnosis: 'diagnosis',
  treatment: 'treatment',
  height: 'height',
  weight: 'weight',
  temperature: 'temperature',
  bloodPressure: 'bloodPressure',
  followUpRequired: 'followUpRequired',
  followUpDate: 'followUpDate',
  fee: 'fee',
  paymentStatus: 'paymentStatus',
  status: 'status',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PrescriptionScalarFieldEnum = {
  id: 'id',
  consultationId: 'consultationId',
  medicationName: 'medicationName',
  dosage: 'dosage',
  frequency: 'frequency',
  duration: 'duration',
  instructions: 'instructions'
};

exports.Prisma.DiscountScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  name: 'name',
  code: 'code',
  type: 'type',
  value: 'value',
  minOrderValue: 'minOrderValue',
  applicableTests: 'applicableTests',
  validFrom: 'validFrom',
  validTo: 'validTo',
  isActive: 'isActive',
  maxUsagePerPatient: 'maxUsagePerPatient',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.DiscountApplicationScalarFieldEnum = {
  id: 'id',
  discountId: 'discountId',
  orderId: 'orderId',
  patientId: 'patientId',
  amountSaved: 'amountSaved',
  appliedAt: 'appliedAt'
};

exports.Prisma.PaymentScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  orderId: 'orderId',
  appointmentId: 'appointmentId',
  patientId: 'patientId',
  totalAmount: 'totalAmount',
  paidAmount: 'paidAmount',
  balanceAmount: 'balanceAmount',
  paymentMethod: 'paymentMethod',
  paymentStatus: 'paymentStatus',
  upiTransactionId: 'upiTransactionId',
  upiId: 'upiId',
  cardLast4: 'cardLast4',
  cardType: 'cardType',
  cashReceived: 'cashReceived',
  changeGiven: 'changeGiven',
  collectedBy: 'collectedBy',
  collectedAt: 'collectedAt',
  receiptNumber: 'receiptNumber',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.EquipmentScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  name: 'name',
  code: 'code',
  type: 'type',
  manufacturer: 'manufacturer',
  model: 'model',
  serialNumber: 'serialNumber',
  availableFrom: 'availableFrom',
  availableTo: 'availableTo',
  maintenanceSlots: 'maintenanceSlots',
  maxCapacity: 'maxCapacity',
  currentLoad: 'currentLoad',
  status: 'status',
  purchaseDate: 'purchaseDate',
  warrantyExpiry: 'warrantyExpiry',
  lastServiceDate: 'lastServiceDate',
  nextServiceDate: 'nextServiceDate',
  location: 'location',
  department: 'department',
  requiresCalibration: 'requiresCalibration',
  calibrationFrequency: 'calibrationFrequency',
  lastCalibrationDate: 'lastCalibrationDate',
  notes: 'notes',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.InventoryItemScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  name: 'name',
  sku: 'sku',
  category: 'category',
  subcategory: 'subcategory',
  description: 'description',
  currentStock: 'currentStock',
  minStock: 'minStock',
  maxStock: 'maxStock',
  unit: 'unit',
  unitPrice: 'unitPrice',
  gstRate: 'gstRate',
  hsnCode: 'hsnCode',
  batchTracking: 'batchTracking',
  expiryTracking: 'expiryTracking',
  isActive: 'isActive',
  vendorId: 'vendorId',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.InventoryBatchScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  inventoryItemId: 'inventoryItemId',
  batchNumber: 'batchNumber',
  lotNumber: 'lotNumber',
  quantity: 'quantity',
  remainingQuantity: 'remainingQuantity',
  manufacturingDate: 'manufacturingDate',
  expiryDate: 'expiryDate',
  unitCost: 'unitCost',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.StockMovementScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  inventoryItemId: 'inventoryItemId',
  batchId: 'batchId',
  type: 'type',
  quantity: 'quantity',
  referenceType: 'referenceType',
  referenceId: 'referenceId',
  reason: 'reason',
  notes: 'notes',
  performedBy: 'performedBy',
  createdAt: 'createdAt'
};

exports.Prisma.VendorScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  name: 'name',
  code: 'code',
  contactPerson: 'contactPerson',
  email: 'email',
  phone: 'phone',
  address: 'address',
  city: 'city',
  state: 'state',
  pincode: 'pincode',
  gstNumber: 'gstNumber',
  panNumber: 'panNumber',
  creditDays: 'creditDays',
  paymentTerms: 'paymentTerms',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PurchaseOrderScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  poNumber: 'poNumber',
  vendorId: 'vendorId',
  orderDate: 'orderDate',
  expectedDeliveryDate: 'expectedDeliveryDate',
  status: 'status',
  subtotal: 'subtotal',
  cgst: 'cgst',
  sgst: 'sgst',
  igst: 'igst',
  total: 'total',
  deliveryAddress: 'deliveryAddress',
  approvedBy: 'approvedBy',
  approvedAt: 'approvedAt',
  receivedBy: 'receivedBy',
  receivedAt: 'receivedAt',
  grnNumber: 'grnNumber',
  notes: 'notes',
  createdBy: 'createdBy',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PurchaseOrderItemScalarFieldEnum = {
  id: 'id',
  purchaseOrderId: 'purchaseOrderId',
  inventoryItemId: 'inventoryItemId',
  quantity: 'quantity',
  unitPrice: 'unitPrice',
  gstRate: 'gstRate',
  amount: 'amount',
  gstAmount: 'gstAmount',
  totalAmount: 'totalAmount',
  receivedQuantity: 'receivedQuantity',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SlotAvailabilityScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  date: 'date',
  startTime: 'startTime',
  endTime: 'endTime',
  machineId: 'machineId',
  maxCapacity: 'maxCapacity',
  currentBookings: 'currentBookings',
  isAvailable: 'isAvailable',
  requiresFasting: 'requiresFasting',
  testTypes: 'testTypes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ReferringProviderScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  type: 'type',
  name: 'name',
  phone: 'phone',
  email: 'email',
  hospitalName: 'hospitalName',
  hospitalId: 'hospitalId',
  address: 'address',
  city: 'city',
  state: 'state',
  commissionType: 'commissionType',
  commissionValue: 'commissionValue',
  bankName: 'bankName',
  accountNumber: 'accountNumber',
  ifscCode: 'ifscCode',
  panNumber: 'panNumber',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.CommissionLedgerScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  providerId: 'providerId',
  orderId: 'orderId',
  month: 'month',
  orderAmount: 'orderAmount',
  commissionAmount: 'commissionAmount',
  tdsAmount: 'tdsAmount',
  netPayable: 'netPayable',
  status: 'status',
  paidAt: 'paidAt',
  paymentMode: 'paymentMode',
  transactionRef: 'transactionRef',
  createdAt: 'createdAt'
};

exports.Prisma.UserScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  email: 'email',
  firstName: 'firstName',
  lastName: 'lastName',
  phone: 'phone',
  avatar: 'avatar',
  role: 'role',
  isActive: 'isActive',
  staffType: 'staffType',
  specialty: 'specialty',
  qualification: 'qualification',
  registrationNo: 'registrationNo',
  workingDays: 'workingDays',
  workingHours: 'workingHours',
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

exports.Prisma.UserScheduleScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  userId: 'userId',
  scheduleType: 'scheduleType',
  effectiveFrom: 'effectiveFrom',
  effectiveTo: 'effectiveTo',
  dayOfWeek: 'dayOfWeek',
  startTime: 'startTime',
  endTime: 'endTime',
  breaks: 'breaks',
  serviceTypes: 'serviceTypes',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.HolidayScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  name: 'name',
  description: 'description',
  startDate: 'startDate',
  endDate: 'endDate',
  holidayType: 'holidayType',
  isRecurring: 'isRecurring',
  recurrencePattern: 'recurrencePattern',
  affectedServices: 'affectedServices',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SlotTemplateScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  name: 'name',
  description: 'description',
  serviceType: 'serviceType',
  duration: 'duration',
  bufferTime: 'bufferTime',
  maxBookings: 'maxBookings',
  timeRanges: 'timeRanges',
  daysOfWeek: 'daysOfWeek',
  autoGenerate: 'autoGenerate',
  generateDaysAhead: 'generateDaysAhead',
  isActive: 'isActive',
  isDefault: 'isDefault',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.CampaignScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  name: 'name',
  description: 'description',
  type: 'type',
  objective: 'objective',
  targetAudience: 'targetAudience',
  estimatedReach: 'estimatedReach',
  channels: 'channels',
  agentId: 'agentId',
  startDate: 'startDate',
  endDate: 'endDate',
  status: 'status',
  whatsappTemplate: 'whatsappTemplate',
  smsTemplate: 'smsTemplate',
  emailSubject: 'emailSubject',
  emailTemplate: 'emailTemplate',
  voiceScript: 'voiceScript',
  offerType: 'offerType',
  offerValue: 'offerValue',
  offerCode: 'offerCode',
  sentCount: 'sentCount',
  deliveredCount: 'deliveredCount',
  openedCount: 'openedCount',
  clickedCount: 'clickedCount',
  convertedCount: 'convertedCount',
  revenue: 'revenue',
  voiceCallCount: 'voiceCallCount',
  voiceAnswered: 'voiceAnswered',
  voiceCompleted: 'voiceCompleted',
  voiceDuration: 'voiceDuration',
  createdBy: 'createdBy',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.CampaignMessageScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  campaignId: 'campaignId',
  recipientType: 'recipientType',
  recipientId: 'recipientId',
  recipientName: 'recipientName',
  phone: 'phone',
  email: 'email',
  channel: 'channel',
  content: 'content',
  status: 'status',
  scheduledAt: 'scheduledAt',
  sentAt: 'sentAt',
  deliveredAt: 'deliveredAt',
  readAt: 'readAt',
  clickedAt: 'clickedAt',
  failedAt: 'failedAt',
  errorMessage: 'errorMessage',
  externalId: 'externalId',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.LeadScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  firstName: 'firstName',
  lastName: 'lastName',
  phone: 'phone',
  email: 'email',
  whatsappNumber: 'whatsappNumber',
  age: 'age',
  gender: 'gender',
  city: 'city',
  pincode: 'pincode',
  source: 'source',
  sourceDetails: 'sourceDetails',
  status: 'status',
  score: 'score',
  interestedTests: 'interestedTests',
  interestedPackages: 'interestedPackages',
  preferredDate: 'preferredDate',
  preferredTime: 'preferredTime',
  budget: 'budget',
  assignedTo: 'assignedTo',
  assignedAt: 'assignedAt',
  convertedToPatient: 'convertedToPatient',
  patientId: 'patientId',
  convertedAt: 'convertedAt',
  whatsappConsent: 'whatsappConsent',
  smsConsent: 'smsConsent',
  emailConsent: 'emailConsent',
  lastContactedAt: 'lastContactedAt',
  nextFollowUpAt: 'nextFollowUpAt',
  notes: 'notes',
  importBatchId: 'importBatchId',
  importedAt: 'importedAt',
  importedBy: 'importedBy',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.LeadActivityScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  leadId: 'leadId',
  type: 'type',
  direction: 'direction',
  content: 'content',
  outcome: 'outcome',
  performedBy: 'performedBy',
  createdAt: 'createdAt'
};

exports.Prisma.LeadImportBatchScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  fileName: 'fileName',
  totalRows: 'totalRows',
  successCount: 'successCount',
  errorCount: 'errorCount',
  duplicateCount: 'duplicateCount',
  errors: 'errors',
  importedBy: 'importedBy',
  createdAt: 'createdAt'
};

exports.Prisma.WhatsAppConversationScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  phoneNumber: 'phoneNumber',
  patientId: 'patientId',
  leadId: 'leadId',
  sessionId: 'sessionId',
  state: 'state',
  context: 'context',
  isActive: 'isActive',
  lastMessageAt: 'lastMessageAt',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.WhatsAppMessageScalarFieldEnum = {
  id: 'id',
  conversationId: 'conversationId',
  direction: 'direction',
  messageType: 'messageType',
  content: 'content',
  mediaUrl: 'mediaUrl',
  waMessageId: 'waMessageId',
  waStatus: 'waStatus',
  detectedIntent: 'detectedIntent',
  confidence: 'confidence',
  entities: 'entities',
  timestamp: 'timestamp'
};

exports.Prisma.WhatsAppTemplateScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  name: 'name',
  category: 'category',
  language: 'language',
  header: 'header',
  body: 'body',
  footer: 'footer',
  buttons: 'buttons',
  buttonType: 'buttonType',
  useRichFormatting: 'useRichFormatting',
  globalTemplateId: 'globalTemplateId',
  isCustom: 'isCustom',
  variables: 'variables',
  waTemplateId: 'waTemplateId',
  waStatus: 'waStatus',
  includeClinicName: 'includeClinicName',
  includeLocation: 'includeLocation',
  customSignature: 'customSignature',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ScheduledReminderScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  patientId: 'patientId',
  type: 'type',
  title: 'title',
  channels: 'channels',
  whatsappContent: 'whatsappContent',
  smsContent: 'smsContent',
  emailSubject: 'emailSubject',
  emailContent: 'emailContent',
  scheduledAt: 'scheduledAt',
  sentAt: 'sentAt',
  status: 'status',
  deliveryStatus: 'deliveryStatus',
  appointmentId: 'appointmentId',
  labOrderId: 'labOrderId',
  imagingOrderId: 'imagingOrderId',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.MessageQueueScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  recipientType: 'recipientType',
  recipientId: 'recipientId',
  phone: 'phone',
  email: 'email',
  channel: 'channel',
  messageType: 'messageType',
  subject: 'subject',
  content: 'content',
  priority: 'priority',
  scheduledAt: 'scheduledAt',
  status: 'status',
  attempts: 'attempts',
  maxAttempts: 'maxAttempts',
  sentAt: 'sentAt',
  deliveredAt: 'deliveredAt',
  failedAt: 'failedAt',
  errorMessage: 'errorMessage',
  externalId: 'externalId',
  campaignId: 'campaignId',
  createdAt: 'createdAt',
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

exports.Prisma.NotificationScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  userId: 'userId',
  type: 'type',
  title: 'title',
  message: 'message',
  isRead: 'isRead',
  readAt: 'readAt',
  metadata: 'metadata',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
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
exports.DiscountType = exports.$Enums.DiscountType = {
  PERCENTAGE: 'PERCENTAGE',
  FLAT: 'FLAT',
  PACKAGE: 'PACKAGE',
  REFERRAL: 'REFERRAL',
  SEASONAL: 'SEASONAL'
};

exports.PaymentMethod = exports.$Enums.PaymentMethod = {
  CASH: 'CASH',
  CARD: 'CARD',
  UPI: 'UPI',
  PARTIAL: 'PARTIAL'
};

exports.PaymentStatus = exports.$Enums.PaymentStatus = {
  PENDING: 'PENDING',
  PARTIAL: 'PARTIAL',
  PAID: 'PAID',
  REFUNDED: 'REFUNDED'
};

exports.EquipmentStatus = exports.$Enums.EquipmentStatus = {
  ACTIVE: 'ACTIVE',
  MAINTENANCE: 'MAINTENANCE',
  OFFLINE: 'OFFLINE'
};

exports.Prisma.ModelName = {
  TenantConfig: 'TenantConfig',
  VoiceAgentConfig: 'VoiceAgentConfig',
  Agent: 'Agent',
  AgentHandoff: 'AgentHandoff',
  Conversation: 'Conversation',
  ConversationMessage: 'ConversationMessage',
  Country: 'Country',
  State: 'State',
  Patient: 'Patient',
  LabTest: 'LabTest',
  TestParameter: 'TestParameter',
  TestParameterReferenceRange: 'TestParameterReferenceRange',
  TestPackage: 'TestPackage',
  TestPackageItem: 'TestPackageItem',
  AppointmentSlot: 'AppointmentSlot',
  CapacityBlock: 'CapacityBlock',
  HomeCollectionSlot: 'HomeCollectionSlot',
  ServiceableArea: 'ServiceableArea',
  Appointment: 'Appointment',
  LabOrder: 'LabOrder',
  LabOrderItem: 'LabOrderItem',
  SampleTracking: 'SampleTracking',
  QualityControl: 'QualityControl',
  LabResult: 'LabResult',
  LabResultItem: 'LabResultItem',
  LabResultHistory: 'LabResultHistory',
  ImagingService: 'ImagingService',
  ImagingOrder: 'ImagingOrder',
  ImagingOrderItem: 'ImagingOrderItem',
  ImagingOrderHistory: 'ImagingOrderHistory',
  ConsultationService: 'ConsultationService',
  Consultation: 'Consultation',
  Prescription: 'Prescription',
  Discount: 'Discount',
  DiscountApplication: 'DiscountApplication',
  Payment: 'Payment',
  Equipment: 'Equipment',
  InventoryItem: 'InventoryItem',
  InventoryBatch: 'InventoryBatch',
  StockMovement: 'StockMovement',
  Vendor: 'Vendor',
  PurchaseOrder: 'PurchaseOrder',
  PurchaseOrderItem: 'PurchaseOrderItem',
  SlotAvailability: 'SlotAvailability',
  ReferringProvider: 'ReferringProvider',
  CommissionLedger: 'CommissionLedger',
  User: 'User',
  UserSession: 'UserSession',
  UserSessionActivity: 'UserSessionActivity',
  SecurityEvent: 'SecurityEvent',
  UserSchedule: 'UserSchedule',
  Holiday: 'Holiday',
  SlotTemplate: 'SlotTemplate',
  Campaign: 'Campaign',
  CampaignMessage: 'CampaignMessage',
  Lead: 'Lead',
  LeadActivity: 'LeadActivity',
  LeadImportBatch: 'LeadImportBatch',
  WhatsAppConversation: 'WhatsAppConversation',
  WhatsAppMessage: 'WhatsAppMessage',
  WhatsAppTemplate: 'WhatsAppTemplate',
  ScheduledReminder: 'ScheduledReminder',
  MessageQueue: 'MessageQueue',
  Integration: 'Integration',
  IntegrationLog: 'IntegrationLog',
  Notification: 'Notification'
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
