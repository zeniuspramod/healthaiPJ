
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
  requiresConsent: 'requiresConsent',
  isActive: 'isActive',
  equipmentId: 'equipmentId',
  instructions: 'instructions',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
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

exports.Prisma.AppointmentScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  appointmentNumber: 'appointmentNumber',
  patientId: 'patientId',
  slotId: 'slotId',
  appointmentDate: 'appointmentDate',
  appointmentTime: 'appointmentTime',
  serviceType: 'serviceType',
  serviceId: 'serviceId',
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
  updatedAt: 'updatedAt'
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
  testName: 'testName',
  parameter: 'parameter',
  value: 'value',
  unit: 'unit',
  normalRange: 'normalRange',
  flag: 'flag',
  isCritical: 'isCritical'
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
  duration: 'duration',
  requiresAppointment: 'requiresAppointment',
  requiresContrast: 'requiresContrast',
  requiresFasting: 'requiresFasting',
  preparation: 'preparation',
  requiresConsent: 'requiresConsent',
  radiationExposure: 'radiationExposure',
  equipmentId: 'equipmentId',
  turnaroundTime: 'turnaroundTime',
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
  referringDoctorId: 'referringDoctorId',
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
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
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
  password: 'password',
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

exports.Prisma.SessionScalarFieldEnum = {
  id: 'id',
  userId: 'userId',
  sessionToken: 'sessionToken',
  expires: 'expires',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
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
  Patient: 'Patient',
  LabTest: 'LabTest',
  TestPackage: 'TestPackage',
  TestPackageItem: 'TestPackageItem',
  AppointmentSlot: 'AppointmentSlot',
  Appointment: 'Appointment',
  LabOrder: 'LabOrder',
  LabOrderItem: 'LabOrderItem',
  SampleTracking: 'SampleTracking',
  QualityControl: 'QualityControl',
  LabResult: 'LabResult',
  LabResultItem: 'LabResultItem',
  ImagingService: 'ImagingService',
  ImagingOrder: 'ImagingOrder',
  ConsultationService: 'ConsultationService',
  Consultation: 'Consultation',
  Prescription: 'Prescription',
  Discount: 'Discount',
  DiscountApplication: 'DiscountApplication',
  Payment: 'Payment',
  Equipment: 'Equipment',
  SlotAvailability: 'SlotAvailability',
  ReferringProvider: 'ReferringProvider',
  CommissionLedger: 'CommissionLedger',
  User: 'User',
  Session: 'Session',
  UserSchedule: 'UserSchedule',
  Holiday: 'Holiday',
  SlotTemplate: 'SlotTemplate'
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
