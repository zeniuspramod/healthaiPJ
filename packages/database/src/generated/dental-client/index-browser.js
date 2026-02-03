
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
  legalName: 'legalName',
  addressLine1: 'addressLine1',
  addressLine2: 'addressLine2',
  city: 'city',
  state: 'state',
  postalCode: 'postalCode',
  country: 'country',
  phone: 'phone',
  email: 'email',
  website: 'website',
  logoUrl: 'logoUrl',
  region: 'region',
  currency: 'currency',
  language: 'language',
  timezone: 'timezone',
  hipaaCompliant: 'hipaaCompliant',
  gdprCompliant: 'gdprCompliant',
  dishaCompliant: 'dishaCompliant',
  dciCompliant: 'dciCompliant',
  workingHoursStart: 'workingHoursStart',
  workingHoursEnd: 'workingHoursEnd',
  appointmentDuration: 'appointmentDuration',
  operatoryCount: 'operatoryCount',
  defaultLanguage: 'defaultLanguage',
  dateFormat: 'dateFormat',
  toothNotation: 'toothNotation',
  taxRate: 'taxRate',
  gstEnabled: 'gstEnabled',
  gstin: 'gstin',
  hsnCode: 'hsnCode',
  aiEnabled: 'aiEnabled',
  voiceDocumentation: 'voiceDocumentation',
  patientPortalEnabled: 'patientPortalEnabled',
  onlineBookingEnabled: 'onlineBookingEnabled',
  teledentalEnabled: 'teledentalEnabled',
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
  licenseNumber: 'licenseNumber',
  licenseState: 'licenseState',
  licenseExpiry: 'licenseExpiry',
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

exports.Prisma.RegionalComplianceScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  region: 'region',
  country: 'country',
  regulationType: 'regulationType',
  regulationName: 'regulationName',
  complianceStatus: 'complianceStatus',
  requiredActions: 'requiredActions',
  completedActions: 'completedActions',
  pendingActions: 'pendingActions',
  lastAuditDate: 'lastAuditDate',
  nextAuditDate: 'nextAuditDate',
  auditorName: 'auditorName',
  certifications: 'certifications',
  certificateExpiry: 'certificateExpiry',
  violations: 'violations',
  remediationPlan: 'remediationPlan',
  responsiblePerson: 'responsiblePerson',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.LocalizationContentScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  contentKey: 'contentKey',
  contentType: 'contentType',
  language: 'language',
  region: 'region',
  content: 'content',
  variables: 'variables',
  isRtl: 'isRtl',
  translatedBy: 'translatedBy',
  translationQuality: 'translationQuality',
  lastReviewed: 'lastReviewed',
  reviewedBy: 'reviewedBy',
  version: 'version',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PatientScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  firstName: 'firstName',
  middleName: 'middleName',
  lastName: 'lastName',
  dateOfBirth: 'dateOfBirth',
  age: 'age',
  gender: 'gender',
  phone: 'phone',
  email: 'email',
  addressLine1: 'addressLine1',
  addressLine2: 'addressLine2',
  city: 'city',
  state: 'state',
  postalCode: 'postalCode',
  country: 'country',
  emergencyContactName: 'emergencyContactName',
  emergencyContactRelationship: 'emergencyContactRelationship',
  emergencyContactPhone: 'emergencyContactPhone',
  emergencyContactEmail: 'emergencyContactEmail',
  preferredContactMethod: 'preferredContactMethod',
  preferredLanguage: 'preferredLanguage',
  appointmentReminders: 'appointmentReminders',
  marketingConsent: 'marketingConsent',
  region: 'region',
  currency: 'currency',
  timezone: 'timezone',
  status: 'status',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.MedicalHistoryScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  chiefComplaints: 'chiefComplaints',
  medicalConditions: 'medicalConditions',
  allergies: 'allergies',
  currentMedications: 'currentMedications',
  previousDentalTreatments: 'previousDentalTreatments',
  dentalTrauma: 'dentalTrauma',
  orthodonticHistory: 'orthodonticHistory',
  contraindications: 'contraindications',
  smokingStatus: 'smokingStatus',
  alcoholUse: 'alcoholUse',
  substanceUse: 'substanceUse',
  dietaryHabits: 'dietaryHabits',
  isPregnant: 'isPregnant',
  pregnancyDueDate: 'pregnancyDueDate',
  isNursing: 'isNursing',
  lastUpdatedBy: 'lastUpdatedBy',
  lastReviewDate: 'lastReviewDate',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PatientComfortPreferencesScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  dentalAnxietyLevel: 'dentalAnxietyLevel',
  anxietyTriggers: 'anxietyTriggers',
  previousBadExperience: 'previousBadExperience',
  copingStrategies: 'copingStrategies',
  sedationPreference: 'sedationPreference',
  sedationHistory: 'sedationHistory',
  sedationAllergies: 'sedationAllergies',
  preferredMusicGenre: 'preferredMusicGenre',
  prefersHeadphones: 'prefersHeadphones',
  prefersWeightedBlanket: 'prefersWeightedBlanket',
  prefersDimLights: 'prefersDimLights',
  prefersBreaksDuring: 'prefersBreaksDuring',
  breakFrequencyMinutes: 'breakFrequencyMinutes',
  wantsDetailedExplanations: 'wantsDetailedExplanations',
  prefersVisualAids: 'prefersVisualAids',
  needsInterpreter: 'needsInterpreter',
  interpreterLanguage: 'interpreterLanguage',
  hasSpecialNeeds: 'hasSpecialNeeds',
  specialNeedsDetails: 'specialNeedsDetails',
  wheelchairAccess: 'wheelchairAccess',
  hearingImpaired: 'hearingImpaired',
  visuallyImpaired: 'visuallyImpaired',
  culturalConsiderations: 'culturalConsiderations',
  religiousRestrictions: 'religiousRestrictions',
  genderPreference: 'genderPreference',
  additionalNotes: 'additionalNotes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ToothChartScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  chartDate: 'chartDate',
  dentitionType: 'dentitionType',
  createdBy: 'createdBy',
  isActive: 'isActive',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ToothStatusScalarFieldEnum = {
  id: 'id',
  toothChartId: 'toothChartId',
  tenantId: 'tenantId',
  toothNumber: 'toothNumber',
  fdiNotation: 'fdiNotation',
  universalNotation: 'universalNotation',
  toothStatus: 'toothStatus',
  conditions: 'conditions',
  restorations: 'restorations',
  mobility: 'mobility',
  percussion: 'percussion',
  palpation: 'palpation',
  thermalTest: 'thermalTest',
  electricTest: 'electricTest',
  lastModified: 'lastModified',
  lastModifiedBy: 'lastModifiedBy',
  changeReason: 'changeReason',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PeriodontalChartScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  examDate: 'examDate',
  examiner: 'examiner',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PeriodontalMeasurementScalarFieldEnum = {
  id: 'id',
  periodontalChartId: 'periodontalChartId',
  tenantId: 'tenantId',
  toothNumber: 'toothNumber',
  probingDepths: 'probingDepths',
  bleeding: 'bleeding',
  plaque: 'plaque',
  suppuration: 'suppuration',
  mobility: 'mobility',
  furcation: 'furcation',
  recession: 'recession',
  clinicalAttachmentLevel: 'clinicalAttachmentLevel',
  boneLossPercentage: 'boneLossPercentage',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PeriodontalDiseaseStagingScalarFieldEnum = {
  id: 'id',
  periodontalChartId: 'periodontalChartId',
  tenantId: 'tenantId',
  stage: 'stage',
  stageRationale: 'stageRationale',
  grade: 'grade',
  gradeRationale: 'gradeRationale',
  extent: 'extent',
  maxCAL: 'maxCAL',
  maxProbingDepth: 'maxProbingDepth',
  boneLoss: 'boneLoss',
  toothLoss: 'toothLoss',
  complexity: 'complexity',
  riskFactors: 'riskFactors',
  diagnosedDate: 'diagnosedDate',
  diagnosedBy: 'diagnosedBy',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.EndodonticTreatmentScalarFieldEnum = {
  id: 'id',
  treatmentProcedureId: 'treatmentProcedureId',
  patientId: 'patientId',
  tenantId: 'tenantId',
  toothNumber: 'toothNumber',
  pulpalDiagnosis: 'pulpalDiagnosis',
  periapicalDiagnosis: 'periapicalDiagnosis',
  diagnosisNotes: 'diagnosisNotes',
  numberOfCanals: 'numberOfCanals',
  canalDetails: 'canalDetails',
  workingLengthMethod: 'workingLengthMethod',
  masterConeType: 'masterConeType',
  obturationTechnique: 'obturationTechnique',
  sealer: 'sealer',
  sealerBatch: 'sealerBatch',
  postSpacePreparation: 'postSpacePreparation',
  postSpaceLength: 'postSpaceLength',
  temporaryRestoration: 'temporaryRestoration',
  complications: 'complications',
  complicationDate: 'complicationDate',
  complicationNotes: 'complicationNotes',
  radiographs: 'radiographs',
  followUpRequired: 'followUpRequired',
  followUpDate: 'followUpDate',
  followUpNotes: 'followUpNotes',
  treatmentDate: 'treatmentDate',
  completedBy: 'completedBy',
  visitNumber: 'visitNumber',
  isComplete: 'isComplete',
  completionDate: 'completionDate',
  outcomeStatus: 'outcomeStatus',
  outcomeDate: 'outcomeDate',
  outcomeNotes: 'outcomeNotes',
  clinicalNotes: 'clinicalNotes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.OrthodonticTreatmentScalarFieldEnum = {
  id: 'id',
  treatmentPlanId: 'treatmentPlanId',
  patientId: 'patientId',
  tenantId: 'tenantId',
  chiefComplaint: 'chiefComplaint',
  diagnosis: 'diagnosis',
  treatmentGoals: 'treatmentGoals',
  estimatedDuration: 'estimatedDuration',
  startDate: 'startDate',
  expectedEndDate: 'expectedEndDate',
  actualEndDate: 'actualEndDate',
  status: 'status',
  applianceType: 'applianceType',
  upperArchWire: 'upperArchWire',
  lowerArchWire: 'lowerArchWire',
  elasticConfiguration: 'elasticConfiguration',
  iprRequired: 'iprRequired',
  iprPlan: 'iprPlan',
  extractionPlan: 'extractionPlan',
  anchorageType: 'anchorageType',
  retentionPlan: 'retentionPlan',
  treatingOrthodontist: 'treatingOrthodontist',
  clinicalNotes: 'clinicalNotes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.OrthodonticAppointmentScalarFieldEnum = {
  id: 'id',
  orthodonticTreatmentId: 'orthodonticTreatmentId',
  appointmentId: 'appointmentId',
  tenantId: 'tenantId',
  visitNumber: 'visitNumber',
  visitDate: 'visitDate',
  adjustmentsMade: 'adjustmentsMade',
  wireChange: 'wireChange',
  upperArchWire: 'upperArchWire',
  lowerArchWire: 'lowerArchWire',
  bracketsPlaced: 'bracketsPlaced',
  bracketsRemoved: 'bracketsRemoved',
  bracketsRebonded: 'bracketsRebonded',
  elasticsChanged: 'elasticsChanged',
  iprPerformed: 'iprPerformed',
  nextAppointmentInterval: 'nextAppointmentInterval',
  progressNotes: 'progressNotes',
  progressPhotos: 'progressPhotos',
  performedBy: 'performedBy',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.CephalometricAnalysisScalarFieldEnum = {
  id: 'id',
  orthodonticTreatmentId: 'orthodonticTreatmentId',
  dentalImageId: 'dentalImageId',
  tenantId: 'tenantId',
  analysisDate: 'analysisDate',
  analysisType: 'analysisType',
  measurements: 'measurements',
  skeletalPattern: 'skeletalPattern',
  growthPattern: 'growthPattern',
  aiAssisted: 'aiAssisted',
  aiPredictions: 'aiPredictions',
  manualAdjustments: 'manualAdjustments',
  interpretation: 'interpretation',
  analyzedBy: 'analyzedBy',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TreatmentPlanScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  planName: 'planName',
  description: 'description',
  status: 'status',
  totalCost: 'totalCost',
  insuranceCoverage: 'insuranceCoverage',
  patientResponsibility: 'patientResponsibility',
  currency: 'currency',
  proposedDate: 'proposedDate',
  approvedDate: 'approvedDate',
  approvedBy: 'approvedBy',
  consentSigned: 'consentSigned',
  consentDate: 'consentDate',
  consentFormUrl: 'consentFormUrl',
  createdBy: 'createdBy',
  isAiGenerated: 'isAiGenerated',
  aiModelVersion: 'aiModelVersion',
  aiConfidence: 'aiConfidence',
  clinicalNotes: 'clinicalNotes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TreatmentPhaseScalarFieldEnum = {
  id: 'id',
  treatmentPlanId: 'treatmentPlanId',
  tenantId: 'tenantId',
  phaseNumber: 'phaseNumber',
  phaseName: 'phaseName',
  description: 'description',
  status: 'status',
  startDate: 'startDate',
  estimatedEndDate: 'estimatedEndDate',
  actualEndDate: 'actualEndDate',
  dependsOnPhase: 'dependsOnPhase',
  phaseCost: 'phaseCost',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TreatmentProcedureScalarFieldEnum = {
  id: 'id',
  treatmentPlanId: 'treatmentPlanId',
  treatmentPhaseId: 'treatmentPhaseId',
  tenantId: 'tenantId',
  procedureCode: 'procedureCode',
  procedureName: 'procedureName',
  description: 'description',
  toothNumber: 'toothNumber',
  surfaces: 'surfaces',
  status: 'status',
  scheduledDate: 'scheduledDate',
  completedDate: 'completedDate',
  appointmentId: 'appointmentId',
  fee: 'fee',
  insuranceCoverage: 'insuranceCoverage',
  patientCost: 'patientCost',
  alternatives: 'alternatives',
  requiresLabWork: 'requiresLabWork',
  labOrderId: 'labOrderId',
  assignedProvider: 'assignedProvider',
  completedBy: 'completedBy',
  clinicalNotes: 'clinicalNotes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SmartTreatmentPlanScalarFieldEnum = {
  id: 'id',
  treatmentPlanId: 'treatmentPlanId',
  tenantId: 'tenantId',
  aiModelVersion: 'aiModelVersion',
  generatedDate: 'generatedDate',
  clinicalReasoning: 'clinicalReasoning',
  financialOptions: 'financialOptions',
  successPredictions: 'successPredictions',
  reviewedBy: 'reviewedBy',
  reviewedDate: 'reviewedDate',
  providerAction: 'providerAction',
  reviewNotes: 'reviewNotes',
  providerModifications: 'providerModifications',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ClinicalNoteScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  noteType: 'noteType',
  noteDate: 'noteDate',
  subjective: 'subjective',
  objective: 'objective',
  assessment: 'assessment',
  plan: 'plan',
  isAiGenerated: 'isAiGenerated',
  aiModelVersion: 'aiModelVersion',
  aiConfidence: 'aiConfidence',
  hasAudioRecording: 'hasAudioRecording',
  audioRecordingUrl: 'audioRecordingUrl',
  audioDuration: 'audioDuration',
  voiceNoteId: 'voiceNoteId',
  createdBy: 'createdBy',
  signedBy: 'signedBy',
  signedAt: 'signedAt',
  appointmentId: 'appointmentId',
  isAddendum: 'isAddendum',
  originalNoteId: 'originalNoteId',
  addendumReason: 'addendumReason',
  additionalNotes: 'additionalNotes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ProcedureNoteScalarFieldEnum = {
  id: 'id',
  treatmentProcedureId: 'treatmentProcedureId',
  patientId: 'patientId',
  tenantId: 'tenantId',
  procedureCode: 'procedureCode',
  procedureName: 'procedureName',
  procedureDate: 'procedureDate',
  toothNumber: 'toothNumber',
  surfaces: 'surfaces',
  preOpCondition: 'preOpCondition',
  procedureSteps: 'procedureSteps',
  postOpCondition: 'postOpCondition',
  materialsUsed: 'materialsUsed',
  anesthesia: 'anesthesia',
  complications: 'complications',
  adverseEvents: 'adverseEvents',
  signedBy: 'signedBy',
  signedAt: 'signedAt',
  digitalSignature: 'digitalSignature',
  performedBy: 'performedBy',
  assistedBy: 'assistedBy',
  images: 'images',
  additionalNotes: 'additionalNotes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.VoiceNoteScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  audioUrl: 'audioUrl',
  audioDuration: 'audioDuration',
  audioFormat: 'audioFormat',
  audioSize: 'audioSize',
  transcriptionStatus: 'transcriptionStatus',
  rawTranscript: 'rawTranscript',
  processedTranscript: 'processedTranscript',
  extractedData: 'extractedData',
  generatedSoapNote: 'generatedSoapNote',
  soapNoteQuality: 'soapNoteQuality',
  reviewStatus: 'reviewStatus',
  reviewedBy: 'reviewedBy',
  reviewedAt: 'reviewedAt',
  reviewNotes: 'reviewNotes',
  clinicalNoteId: 'clinicalNoteId',
  aiModelVersion: 'aiModelVersion',
  transcriptionTime: 'transcriptionTime',
  extractionTime: 'extractionTime',
  recordedBy: 'recordedBy',
  recordedAt: 'recordedAt',
  appointmentId: 'appointmentId',
  errorMessage: 'errorMessage',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.DentalLabOrderScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  laboratoryId: 'laboratoryId',
  orderNumber: 'orderNumber',
  workType: 'workType',
  description: 'description',
  toothNumber: 'toothNumber',
  surfaces: 'surfaces',
  shadeSystem: 'shadeSystem',
  shadeGuide: 'shadeGuide',
  customShade: 'customShade',
  shadePhotoUrl: 'shadePhotoUrl',
  material: 'material',
  materialDetails: 'materialDetails',
  hasDigitalScan: 'hasDigitalScan',
  scanFileUrl: 'scanFileUrl',
  scannerType: 'scannerType',
  scanDate: 'scanDate',
  impressionType: 'impressionType',
  impressionDate: 'impressionDate',
  orderDate: 'orderDate',
  expectedDelivery: 'expectedDelivery',
  actualDelivery: 'actualDelivery',
  tryInScheduled: 'tryInScheduled',
  tryInDate: 'tryInDate',
  tryInAppointmentId: 'tryInAppointmentId',
  status: 'status',
  hasQualityIssue: 'hasQualityIssue',
  qualityIssueDate: 'qualityIssueDate',
  qualityIssueDescription: 'qualityIssueDescription',
  qualityIssueResolution: 'qualityIssueResolution',
  remakeRequired: 'remakeRequired',
  labFee: 'labFee',
  rushFee: 'rushFee',
  totalCost: 'totalCost',
  currency: 'currency',
  orderedBy: 'orderedBy',
  approvedBy: 'approvedBy',
  approvedAt: 'approvedAt',
  treatmentProcedureId: 'treatmentProcedureId',
  communicationLog: 'communicationLog',
  specialInstructions: 'specialInstructions',
  internalNotes: 'internalNotes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.DentalLaboratoryScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  labName: 'labName',
  contactName: 'contactName',
  phone: 'phone',
  email: 'email',
  website: 'website',
  addressLine1: 'addressLine1',
  addressLine2: 'addressLine2',
  city: 'city',
  state: 'state',
  postalCode: 'postalCode',
  country: 'country',
  specialties: 'specialties',
  turnaroundTimes: 'turnaroundTimes',
  acceptsDigitalScans: 'acceptsDigitalScans',
  scannerCompatibility: 'scannerCompatibility',
  hasDigitalDesign: 'hasDigitalDesign',
  has3dPrinting: 'has3dPrinting',
  hasCadCam: 'hasCadCam',
  performanceMetrics: 'performanceMetrics',
  pricingStructure: 'pricingStructure',
  isActive: 'isActive',
  isPreferred: 'isPreferred',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AppointmentScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  appointmentDate: 'appointmentDate',
  startTime: 'startTime',
  endTime: 'endTime',
  duration: 'duration',
  providerId: 'providerId',
  operatoryId: 'operatoryId',
  appointmentType: 'appointmentType',
  appointmentReason: 'appointmentReason',
  status: 'status',
  noShowPrediction: 'noShowPrediction',
  noShowRiskFactors: 'noShowRiskFactors',
  aiModelVersion: 'aiModelVersion',
  confirmationRequired: 'confirmationRequired',
  confirmationStatus: 'confirmationStatus',
  lastConfirmationAttempt: 'lastConfirmationAttempt',
  treatmentProcedureIds: 'treatmentProcedureIds',
  checkedInAt: 'checkedInAt',
  checkedOutAt: 'checkedOutAt',
  cancelledAt: 'cancelledAt',
  cancelledBy: 'cancelledBy',
  cancellationReason: 'cancellationReason',
  rescheduledFrom: 'rescheduledFrom',
  rescheduledTo: 'rescheduledTo',
  rescheduledAt: 'rescheduledAt',
  rescheduledBy: 'rescheduledBy',
  appointmentNotes: 'appointmentNotes',
  internalNotes: 'internalNotes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AppointmentWaitlistScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  requestedDate: 'requestedDate',
  requestedTimeOfDay: 'requestedTimeOfDay',
  preferredDays: 'preferredDays',
  appointmentType: 'appointmentType',
  appointmentReason: 'appointmentReason',
  priority: 'priority',
  priorityReason: 'priorityReason',
  preferredProviderId: 'preferredProviderId',
  anyProviderOk: 'anyProviderOk',
  status: 'status',
  scheduledAppointmentId: 'scheduledAppointmentId',
  autoBookEnabled: 'autoBookEnabled',
  notificationSent: 'notificationSent',
  notificationSentAt: 'notificationSentAt',
  expiresAt: 'expiresAt',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AppointmentConfirmationScalarFieldEnum = {
  id: 'id',
  appointmentId: 'appointmentId',
  tenantId: 'tenantId',
  attemptNumber: 'attemptNumber',
  attemptDate: 'attemptDate',
  attemptMethod: 'attemptMethod',
  responseReceived: 'responseReceived',
  responseDate: 'responseDate',
  responseMethod: 'responseMethod',
  responseStatus: 'responseStatus',
  messageSent: 'messageSent',
  messageDelivered: 'messageDelivered',
  messageDeliveryStatus: 'messageDeliveryStatus',
  followUpRequired: 'followUpRequired',
  followUpDate: 'followUpDate',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.EmergencySlotPoolScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  slotDate: 'slotDate',
  startTime: 'startTime',
  endTime: 'endTime',
  duration: 'duration',
  providerId: 'providerId',
  operatoryId: 'operatoryId',
  status: 'status',
  reservedFor: 'reservedFor',
  reservedAt: 'reservedAt',
  bookedAppointmentId: 'bookedAppointmentId',
  autoReleaseAt: 'autoReleaseAt',
  autoReleaseEnabled: 'autoReleaseEnabled',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PatientAppointmentPreferenceScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  preferredProviderId: 'preferredProviderId',
  alternateProviderIds: 'alternateProviderIds',
  anyProviderOk: 'anyProviderOk',
  preferredDays: 'preferredDays',
  preferredTimeOfDay: 'preferredTimeOfDay',
  avoidDays: 'avoidDays',
  avoidTimeOfDay: 'avoidTimeOfDay',
  reminderPreference: 'reminderPreference',
  reminderTiming: 'reminderTiming',
  confirmationMethod: 'confirmationMethod',
  preferredLocationId: 'preferredLocationId',
  willingToTravel: 'willingToTravel',
  maxTravelDistance: 'maxTravelDistance',
  minimumNotice: 'minimumNotice',
  bufferBetweenAppointments: 'bufferBetweenAppointments',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PatientSelfSchedulingScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  onlineBookingEnabled: 'onlineBookingEnabled',
  allowedAppointmentTypes: 'allowedAppointmentTypes',
  maxAdvanceBookingDays: 'maxAdvanceBookingDays',
  minAdvanceBookingHours: 'minAdvanceBookingHours',
  canCancelOnline: 'canCancelOnline',
  canRescheduleOnline: 'canRescheduleOnline',
  cancellationDeadlineHours: 'cancellationDeadlineHours',
  rescheduleDeadlineHours: 'rescheduleDeadlineHours',
  maxCancellationsPerMonth: 'maxCancellationsPerMonth',
  maxReschedulesPerMonth: 'maxReschedulesPerMonth',
  cancellationsThisMonth: 'cancellationsThisMonth',
  reschedulesThisMonth: 'reschedulesThisMonth',
  lastResetDate: 'lastResetDate',
  isRestricted: 'isRestricted',
  restrictionReason: 'restrictionReason',
  restrictionUntil: 'restrictionUntil',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.RecallScheduleScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  recallType: 'recallType',
  recallReason: 'recallReason',
  intervalMonths: 'intervalMonths',
  riskLevel: 'riskLevel',
  riskFactors: 'riskFactors',
  lastVisitDate: 'lastVisitDate',
  nextDueDate: 'nextDueDate',
  scheduledAppointmentId: 'scheduledAppointmentId',
  status: 'status',
  campaignEnabled: 'campaignEnabled',
  lastCampaignDate: 'lastCampaignDate',
  campaignAttempts: 'campaignAttempts',
  maxCampaignAttempts: 'maxCampaignAttempts',
  missedRecallDate: 'missedRecallDate',
  missedRecallReason: 'missedRecallReason',
  followUpRequired: 'followUpRequired',
  assignedProviderId: 'assignedProviderId',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.OperatoryScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  operatoryNumber: 'operatoryNumber',
  operatoryName: 'operatoryName',
  description: 'description',
  locationId: 'locationId',
  floor: 'floor',
  roomNumber: 'roomNumber',
  equipment: 'equipment',
  capabilities: 'capabilities',
  status: 'status',
  isActive: 'isActive',
  defaultProviderIds: 'defaultProviderIds',
  allowOnlineBooking: 'allowOnlineBooking',
  lastMaintenanceDate: 'lastMaintenanceDate',
  nextMaintenanceDate: 'nextMaintenanceDate',
  maintenanceNotes: 'maintenanceNotes',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.DentalInsuranceScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  insuranceProvider: 'insuranceProvider',
  providerName: 'providerName',
  policyNumber: 'policyNumber',
  groupNumber: 'groupNumber',
  subscriberName: 'subscriberName',
  subscriberDateOfBirth: 'subscriberDateOfBirth',
  subscriberRelationship: 'subscriberRelationship',
  subscriberEmployer: 'subscriberEmployer',
  annualMaximum: 'annualMaximum',
  annualMaximumUsed: 'annualMaximumUsed',
  annualMaximumRemaining: 'annualMaximumRemaining',
  deductible: 'deductible',
  deductibleMet: 'deductibleMet',
  deductibleRemaining: 'deductibleRemaining',
  preventiveCoverage: 'preventiveCoverage',
  basicCoverage: 'basicCoverage',
  majorCoverage: 'majorCoverage',
  orthodonticCoverage: 'orthodonticCoverage',
  planEffectiveDate: 'planEffectiveDate',
  planExpirationDate: 'planExpirationDate',
  planRenewalDate: 'planRenewalDate',
  lastVerificationDate: 'lastVerificationDate',
  verificationStatus: 'verificationStatus',
  verificationMethod: 'verificationMethod',
  requiresPreAuth: 'requiresPreAuth',
  preAuthProcedures: 'preAuthProcedures',
  insurancePhone: 'insurancePhone',
  insuranceWebsite: 'insuranceWebsite',
  claimsAddress: 'claimsAddress',
  isPrimary: 'isPrimary',
  isActive: 'isActive',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.InsuranceVerificationLogScalarFieldEnum = {
  id: 'id',
  dentalInsuranceId: 'dentalInsuranceId',
  tenantId: 'tenantId',
  verificationDate: 'verificationDate',
  verificationMethod: 'verificationMethod',
  verifiedBy: 'verifiedBy',
  verificationStatus: 'verificationStatus',
  responseData: 'responseData',
  responseTime: 'responseTime',
  benefitsRetrieved: 'benefitsRetrieved',
  annualMaximum: 'annualMaximum',
  annualMaximumUsed: 'annualMaximumUsed',
  deductible: 'deductible',
  deductibleMet: 'deductibleMet',
  errorMessage: 'errorMessage',
  errorCode: 'errorCode',
  cacheExpiry: 'cacheExpiry',
  isCached: 'isCached',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PatientInsuranceEstimateScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  dentalInsuranceId: 'dentalInsuranceId',
  treatmentProcedureId: 'treatmentProcedureId',
  tenantId: 'tenantId',
  procedureCode: 'procedureCode',
  procedureName: 'procedureName',
  toothNumber: 'toothNumber',
  procedureFee: 'procedureFee',
  insuranceCoverage: 'insuranceCoverage',
  patientResponsibility: 'patientResponsibility',
  deductibleApplied: 'deductibleApplied',
  copayAmount: 'copayAmount',
  alternativeProcedures: 'alternativeProcedures',
  estimateDate: 'estimateDate',
  estimateValidUntil: 'estimateValidUntil',
  isPreAuthorized: 'isPreAuthorized',
  preAuthNumber: 'preAuthNumber',
  isAccurate: 'isAccurate',
  accuracyConfidence: 'accuracyConfidence',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PatientCostComparisonScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  procedureCode: 'procedureCode',
  procedureName: 'procedureName',
  practiceFee: 'practiceFee',
  marketAverage: 'marketAverage',
  marketLow: 'marketLow',
  marketHigh: 'marketHigh',
  marketPercentile: 'marketPercentile',
  dataSource: 'dataSource',
  dataDate: 'dataDate',
  zipCode: 'zipCode',
  comparisonDate: 'comparisonDate',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.InsuranceClaimScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  dentalInsuranceId: 'dentalInsuranceId',
  tenantId: 'tenantId',
  claimNumber: 'claimNumber',
  claimDate: 'claimDate',
  serviceDate: 'serviceDate',
  status: 'status',
  submittedDate: 'submittedDate',
  paidDate: 'paidDate',
  totalCharges: 'totalCharges',
  insurancePayment: 'insurancePayment',
  patientPayment: 'patientPayment',
  adjustments: 'adjustments',
  balance: 'balance',
  isAiOptimized: 'isAiOptimized',
  aiModelVersion: 'aiModelVersion',
  aiSuggestions: 'aiSuggestions',
  rejectionProbability: 'rejectionProbability',
  submissionMethod: 'submissionMethod',
  clearinghouseId: 'clearinghouseId',
  trackingNumber: 'trackingNumber',
  isRejected: 'isRejected',
  rejectionDate: 'rejectionDate',
  rejectionReason: 'rejectionReason',
  rejectionCode: 'rejectionCode',
  isAppealed: 'isAppealed',
  appealDate: 'appealDate',
  appealNotes: 'appealNotes',
  providerId: 'providerId',
  billingProviderId: 'billingProviderId',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ClaimLineItemScalarFieldEnum = {
  id: 'id',
  insuranceClaimId: 'insuranceClaimId',
  tenantId: 'tenantId',
  procedureCode: 'procedureCode',
  procedureName: 'procedureName',
  toothNumber: 'toothNumber',
  surfaces: 'surfaces',
  serviceDate: 'serviceDate',
  fee: 'fee',
  insurancePayment: 'insurancePayment',
  patientPayment: 'patientPayment',
  adjustment: 'adjustment',
  isApproved: 'isApproved',
  isDenied: 'isDenied',
  denialReason: 'denialReason',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PaymentScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  paymentDate: 'paymentDate',
  paymentMethod: 'paymentMethod',
  amount: 'amount',
  referenceNumber: 'referenceNumber',
  cardLast4: 'cardLast4',
  cardBrand: 'cardBrand',
  cardToken: 'cardToken',
  upiId: 'upiId',
  upiTransactionId: 'upiTransactionId',
  status: 'status',
  processedDate: 'processedDate',
  allocations: 'allocations',
  isRefunded: 'isRefunded',
  refundDate: 'refundDate',
  refundAmount: 'refundAmount',
  refundReason: 'refundReason',
  paymentPlanId: 'paymentPlanId',
  isAutomated: 'isAutomated',
  automatedPaymentDate: 'automatedPaymentDate',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PaymentPlanScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  planName: 'planName',
  totalAmount: 'totalAmount',
  downPayment: 'downPayment',
  financedAmount: 'financedAmount',
  numberOfPayments: 'numberOfPayments',
  paymentAmount: 'paymentAmount',
  paymentFrequency: 'paymentFrequency',
  interestRate: 'interestRate',
  totalInterest: 'totalInterest',
  setupFee: 'setupFee',
  lateFee: 'lateFee',
  startDate: 'startDate',
  endDate: 'endDate',
  nextPaymentDate: 'nextPaymentDate',
  status: 'status',
  paymentsCompleted: 'paymentsCompleted',
  amountPaid: 'amountPaid',
  amountRemaining: 'amountRemaining',
  autoPayEnabled: 'autoPayEnabled',
  autoPayCardToken: 'autoPayCardToken',
  autoPayDay: 'autoPayDay',
  missedPayments: 'missedPayments',
  lastMissedPaymentDate: 'lastMissedPaymentDate',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PaymentPlanScheduleScalarFieldEnum = {
  id: 'id',
  paymentPlanId: 'paymentPlanId',
  tenantId: 'tenantId',
  paymentNumber: 'paymentNumber',
  dueDate: 'dueDate',
  amount: 'amount',
  isPaid: 'isPaid',
  paidDate: 'paidDate',
  paidAmount: 'paidAmount',
  paymentId: 'paymentId',
  reminderSent: 'reminderSent',
  reminderSentDate: 'reminderSentDate',
  reminderCount: 'reminderCount',
  isLate: 'isLate',
  lateFeeApplied: 'lateFeeApplied',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.CollectionActionScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  paymentPlanId: 'paymentPlanId',
  tenantId: 'tenantId',
  actionDate: 'actionDate',
  actionType: 'actionType',
  actionTaken: 'actionTaken',
  escalationLevel: 'escalationLevel',
  nextEscalationDate: 'nextEscalationDate',
  responseReceived: 'responseReceived',
  responseDate: 'responseDate',
  responseNotes: 'responseNotes',
  isResolved: 'isResolved',
  resolutionDate: 'resolutionDate',
  resolutionNotes: 'resolutionNotes',
  performedBy: 'performedBy',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PatientFinancialProfileScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  totalPaid: 'totalPaid',
  totalOwed: 'totalOwed',
  onTimePayments: 'onTimePayments',
  latePayments: 'latePayments',
  missedPayments: 'missedPayments',
  creditScore: 'creditScore',
  creditScoreDate: 'creditScoreDate',
  paymentReliability: 'paymentReliability',
  collectionStatus: 'collectionStatus',
  daysOverdue: 'daysOverdue',
  inCollections: 'inCollections',
  collectionsDate: 'collectionsDate',
  requiresDepositForAppointments: 'requiresDepositForAppointments',
  requiresPaymentPlan: 'requiresPaymentPlan',
  maxCreditLimit: 'maxCreditLimit',
  lastCalculated: 'lastCalculated',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.IndiaInsuranceSchemeScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  schemeType: 'schemeType',
  schemeName: 'schemeName',
  ayushmanBharatCardNumber: 'ayushmanBharatCardNumber',
  ayushmanBharatStatus: 'ayushmanBharatStatus',
  familyId: 'familyId',
  coverageAmount: 'coverageAmount',
  aadhaarLinked: 'aadhaarLinked',
  aadhaarNumber: 'aadhaarNumber',
  cghsBeneficiaryId: 'cghsBeneficiaryId',
  cghsCardNumber: 'cghsCardNumber',
  cghsCategory: 'cghsCategory',
  esicNumber: 'esicNumber',
  esicDispensary: 'esicDispensary',
  esicCoverageType: 'esicCoverageType',
  stateSchemeId: 'stateSchemeId',
  stateName: 'stateName',
  stateSchemeName: 'stateSchemeName',
  insuranceCompany: 'insuranceCompany',
  policyNumber: 'policyNumber',
  policyStartDate: 'policyStartDate',
  policyEndDate: 'policyEndDate',
  tpaName: 'tpaName',
  tpaId: 'tpaId',
  tpaContactNumber: 'tpaContactNumber',
  tpaEmail: 'tpaEmail',
  preAuthRequired: 'preAuthRequired',
  preAuthNumber: 'preAuthNumber',
  preAuthDate: 'preAuthDate',
  preAuthAmount: 'preAuthAmount',
  preAuthStatus: 'preAuthStatus',
  dentalCoverageIncluded: 'dentalCoverageIncluded',
  coveredProcedures: 'coveredProcedures',
  annualLimit: 'annualLimit',
  utilizationAmount: 'utilizationAmount',
  lastVerifiedDate: 'lastVerifiedDate',
  verifiedBy: 'verifiedBy',
  verificationNotes: 'verificationNotes',
  isActive: 'isActive',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.IndiaGSTInvoiceScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  invoiceNumber: 'invoiceNumber',
  invoiceDate: 'invoiceDate',
  invoiceType: 'invoiceType',
  patientId: 'patientId',
  customerName: 'customerName',
  customerGSTIN: 'customerGSTIN',
  customerAddress: 'customerAddress',
  customerState: 'customerState',
  customerPAN: 'customerPAN',
  practiceGSTIN: 'practiceGSTIN',
  practiceState: 'practiceState',
  lineItems: 'lineItems',
  taxableAmount: 'taxableAmount',
  cgstAmount: 'cgstAmount',
  sgstAmount: 'sgstAmount',
  igstAmount: 'igstAmount',
  totalTax: 'totalTax',
  totalAmount: 'totalAmount',
  eInvoiceRequired: 'eInvoiceRequired',
  irn: 'irn',
  ackNumber: 'ackNumber',
  ackDate: 'ackDate',
  qrCode: 'qrCode',
  gstr1Filed: 'gstr1Filed',
  gstr1Period: 'gstr1Period',
  gstr1FileDate: 'gstr1FileDate',
  paymentId: 'paymentId',
  paymentStatus: 'paymentStatus',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.IndiaTaxConfigurationScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  gstin: 'gstin',
  gstRegisteredDate: 'gstRegisteredDate',
  gstStatus: 'gstStatus',
  gstType: 'gstType',
  legalBusinessName: 'legalBusinessName',
  tradeName: 'tradeName',
  businessAddress: 'businessAddress',
  stateCode: 'stateCode',
  panNumber: 'panNumber',
  hsnSacCodes: 'hsnSacCodes',
  defaultGSTRate: 'defaultGSTRate',
  exemptedServices: 'exemptedServices',
  itcEnabled: 'itcEnabled',
  itcRules: 'itcRules',
  eInvoicingEnabled: 'eInvoicingEnabled',
  eInvoiceThreshold: 'eInvoiceThreshold',
  irpUsername: 'irpUsername',
  irpApiKey: 'irpApiKey',
  eInvoiceProvider: 'eInvoiceProvider',
  gstr1FilingFrequency: 'gstr1FilingFrequency',
  gstr3bFilingDay: 'gstr3bFilingDay',
  gstPortalUsername: 'gstPortalUsername',
  gstPortalApiKey: 'gstPortalApiKey',
  tdsApplicable: 'tdsApplicable',
  tdsRate: 'tdsRate',
  tanNumber: 'tanNumber',
  professionalTaxApplicable: 'professionalTaxApplicable',
  professionalTaxAmount: 'professionalTaxAmount',
  ptRegistrationNumber: 'ptRegistrationNumber',
  lastGSTR1Filed: 'lastGSTR1Filed',
  lastGSTR3BFiled: 'lastGSTR3BFiled',
  nextFilingDue: 'nextFilingDue',
  penalties: 'penalties',
  notices: 'notices',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.IndiaPaymentIntegrationScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  paymentMethod: 'paymentMethod',
  providerName: 'providerName',
  merchantId: 'merchantId',
  merchantKey: 'merchantKey',
  apiKey: 'apiKey',
  apiSecret: 'apiSecret',
  webhookSecret: 'webhookSecret',
  callbackUrl: 'callbackUrl',
  webhookUrl: 'webhookUrl',
  upiId: 'upiId',
  upiQRCode: 'upiQRCode',
  emiEnabled: 'emiEnabled',
  emiProviders: 'emiProviders',
  minEmiAmount: 'minEmiAmount',
  emiTenures: 'emiTenures',
  interestRates: 'interestRates',
  status: 'status',
  isDefault: 'isDefault',
  minTransactionAmount: 'minTransactionAmount',
  maxTransactionAmount: 'maxTransactionAmount',
  dailyLimit: 'dailyLimit',
  settlementCycle: 'settlementCycle',
  bankAccountNumber: 'bankAccountNumber',
  ifscCode: 'ifscCode',
  bankName: 'bankName',
  transactionFeePercentage: 'transactionFeePercentage',
  transactionFeeFixed: 'transactionFeeFixed',
  gstOnFees: 'gstOnFees',
  testMode: 'testMode',
  testMerchantId: 'testMerchantId',
  testApiKey: 'testApiKey',
  totalTransactions: 'totalTransactions',
  totalAmount: 'totalAmount',
  successRate: 'successRate',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.MultiCurrencyPriceScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  procedureCode: 'procedureCode',
  procedureName: 'procedureName',
  baseCurrency: 'baseCurrency',
  basePrice: 'basePrice',
  regionalPrices: 'regionalPrices',
  lastExchangeRateUpdate: 'lastExchangeRateUpdate',
  exchangeRateSource: 'exchangeRateSource',
  regionalAdjustments: 'regionalAdjustments',
  marketSegment: 'marketSegment',
  competitorPricing: 'competitorPricing',
  effectiveDate: 'effectiveDate',
  expiryDate: 'expiryDate',
  isActive: 'isActive',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.DentalImageScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  imageType: 'imageType',
  imageDate: 'imageDate',
  toothNumbers: 'toothNumbers',
  storageProvider: 'storageProvider',
  storageUrl: 'storageUrl',
  storagePath: 'storagePath',
  storageRegion: 'storageRegion',
  fileName: 'fileName',
  fileSize: 'fileSize',
  mimeType: 'mimeType',
  width: 'width',
  height: 'height',
  thumbnailUrl: 'thumbnailUrl',
  thumbnailGenerated: 'thumbnailGenerated',
  isDicom: 'isDicom',
  dicomStudyId: 'dicomStudyId',
  dicomSeriesId: 'dicomSeriesId',
  dicomSopId: 'dicomSopId',
  dicomMetadata: 'dicomMetadata',
  isCompressed: 'isCompressed',
  compressionFormat: 'compressionFormat',
  originalFileSize: 'originalFileSize',
  annotations: 'annotations',
  capturedBy: 'capturedBy',
  orderedBy: 'orderedBy',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AIImagePredictionScalarFieldEnum = {
  id: 'id',
  dentalImageId: 'dentalImageId',
  tenantId: 'tenantId',
  aiModelId: 'aiModelId',
  modelVersion: 'modelVersion',
  predictionType: 'predictionType',
  predictions: 'predictions',
  overallConfidence: 'overallConfidence',
  providerReviewed: 'providerReviewed',
  providerAction: 'providerAction',
  reviewedBy: 'reviewedBy',
  reviewDate: 'reviewDate',
  reviewNotes: 'reviewNotes',
  feedbackProvided: 'feedbackProvided',
  feedbackData: 'feedbackData',
  inferenceTime: 'inferenceTime',
  inferenceDate: 'inferenceDate',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AITreatmentRecommendationScalarFieldEnum = {
  id: 'id',
  treatmentPlanId: 'treatmentPlanId',
  patientId: 'patientId',
  tenantId: 'tenantId',
  aiModelId: 'aiModelId',
  modelVersion: 'modelVersion',
  diagnosis: 'diagnosis',
  clinicalFindings: 'clinicalFindings',
  recommendations: 'recommendations',
  reasoning: 'reasoning',
  evidenceReferences: 'evidenceReferences',
  providerAction: 'providerAction',
  reviewedBy: 'reviewedBy',
  reviewDate: 'reviewDate',
  selectedOption: 'selectedOption',
  modifications: 'modifications',
  treatmentCompleted: 'treatmentCompleted',
  completionDate: 'completionDate',
  outcomeNotes: 'outcomeNotes',
  inferenceTime: 'inferenceTime',
  inferenceDate: 'inferenceDate',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AIModelScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  modelName: 'modelName',
  modelType: 'modelType',
  modelVersion: 'modelVersion',
  description: 'description',
  framework: 'framework',
  architecture: 'architecture',
  trainingDate: 'trainingDate',
  datasetSize: 'datasetSize',
  accuracy: 'accuracy',
  precision: 'precision',
  recall: 'recall',
  f1Score: 'f1Score',
  auc: 'auc',
  isExperimental: 'isExperimental',
  abTestGroup: 'abTestGroup',
  abTestStartDate: 'abTestStartDate',
  abTestEndDate: 'abTestEndDate',
  isActive: 'isActive',
  deploymentUrl: 'deploymentUrl',
  apiKey: 'apiKey',
  totalInferences: 'totalInferences',
  successfulInferences: 'successfulInferences',
  averageInferenceTime: 'averageInferenceTime',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AIFeedbackLoopScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  predictionId: 'predictionId',
  predictionType: 'predictionType',
  aiModelId: 'aiModelId',
  providerId: 'providerId',
  feedbackDate: 'feedbackDate',
  feedbackAction: 'feedbackAction',
  corrections: 'corrections',
  actualOutcome: 'actualOutcome',
  outcomeDate: 'outcomeDate',
  usedForRetraining: 'usedForRetraining',
  retrainingDate: 'retrainingDate',
  improvedModelVersion: 'improvedModelVersion',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ClinicalEmbeddingScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  sourceType: 'sourceType',
  sourceId: 'sourceId',
  patientId: 'patientId',
  content: 'content',
  embeddingModel: 'embeddingModel',
  embeddingDimension: 'embeddingDimension',
  embedding: 'embedding',
  vectorDBProvider: 'vectorDBProvider',
  vectorDBId: 'vectorDBId',
  vectorDBIndex: 'vectorDBIndex',
  metadata: 'metadata',
  searchCount: 'searchCount',
  lastSearched: 'lastSearched',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PatientPortalAccessScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  username: 'username',
  passwordHash: 'passwordHash',
  passwordSalt: 'passwordSalt',
  lastPasswordChange: 'lastPasswordChange',
  twoFactorEnabled: 'twoFactorEnabled',
  twoFactorMethod: 'twoFactorMethod',
  twoFactorSecret: 'twoFactorSecret',
  backupCodes: 'backupCodes',
  canViewRecords: 'canViewRecords',
  canDownloadRecords: 'canDownloadRecords',
  canShareRecords: 'canShareRecords',
  canBookAppointments: 'canBookAppointments',
  canCancelAppointments: 'canCancelAppointments',
  canViewBilling: 'canViewBilling',
  canMakePayments: 'canMakePayments',
  lastLoginDate: 'lastLoginDate',
  lastLoginIP: 'lastLoginIP',
  failedLoginAttempts: 'failedLoginAttempts',
  accountLocked: 'accountLocked',
  lockoutUntil: 'lockoutUntil',
  isActive: 'isActive',
  activationDate: 'activationDate',
  deactivationDate: 'deactivationDate',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PatientRecordShareScalarFieldEnum = {
  id: 'id',
  patientPortalAccessId: 'patientPortalAccessId',
  patientId: 'patientId',
  tenantId: 'tenantId',
  recipientName: 'recipientName',
  recipientEmail: 'recipientEmail',
  recipientFax: 'recipientFax',
  shareMethod: 'shareMethod',
  sharedRecords: 'sharedRecords',
  secureToken: 'secureToken',
  linkExpiry: 'linkExpiry',
  linkPassword: 'linkPassword',
  maxDownloads: 'maxDownloads',
  downloadCount: 'downloadCount',
  downloads: 'downloads',
  isActive: 'isActive',
  revokedDate: 'revokedDate',
  revokedBy: 'revokedBy',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PatientPortalActivityScalarFieldEnum = {
  id: 'id',
  patientPortalAccessId: 'patientPortalAccessId',
  patientId: 'patientId',
  tenantId: 'tenantId',
  activityType: 'activityType',
  activityDate: 'activityDate',
  description: 'description',
  entityType: 'entityType',
  entityId: 'entityId',
  ipAddress: 'ipAddress',
  userAgent: 'userAgent',
  location: 'location',
  isSuspicious: 'isSuspicious',
  suspicionReason: 'suspicionReason',
  createdAt: 'createdAt'
};

exports.Prisma.PatientEducationContentScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  title: 'title',
  description: 'description',
  contentFormat: 'contentFormat',
  language: 'language',
  translations: 'translations',
  contentUrl: 'contentUrl',
  thumbnailUrl: 'thumbnailUrl',
  duration: 'duration',
  readingLevel: 'readingLevel',
  readabilityScore: 'readabilityScore',
  category: 'category',
  tags: 'tags',
  procedureCodes: 'procedureCodes',
  viewCount: 'viewCount',
  averageRating: 'averageRating',
  completionRate: 'completionRate',
  isActive: 'isActive',
  publishDate: 'publishDate',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PatientEducationAssignmentScalarFieldEnum = {
  id: 'id',
  patientEducationContentId: 'patientEducationContentId',
  patientId: 'patientId',
  tenantId: 'tenantId',
  assignedBy: 'assignedBy',
  assignedDate: 'assignedDate',
  dueDate: 'dueDate',
  reason: 'reason',
  viewed: 'viewed',
  viewedDate: 'viewedDate',
  completed: 'completed',
  completionDate: 'completionDate',
  timeSpent: 'timeSpent',
  quizTaken: 'quizTaken',
  quizScore: 'quizScore',
  quizAttempts: 'quizAttempts',
  comprehensionLevel: 'comprehensionLevel',
  rating: 'rating',
  feedback: 'feedback',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TreatmentVisualizationScalarFieldEnum = {
  id: 'id',
  treatmentPlanId: 'treatmentPlanId',
  patientId: 'patientId',
  tenantId: 'tenantId',
  visualizationType: 'visualizationType',
  title: 'title',
  description: 'description',
  beforeImageUrl: 'beforeImageUrl',
  afterImageUrl: 'afterImageUrl',
  simulationUrl: 'simulationUrl',
  arModelUrl: 'arModelUrl',
  model3DUrl: 'model3DUrl',
  aiGenerated: 'aiGenerated',
  aiModelId: 'aiModelId',
  generationDate: 'generationDate',
  generationTime: 'generationTime',
  viewed: 'viewed',
  viewedDate: 'viewedDate',
  viewCount: 'viewCount',
  timeSpent: 'timeSpent',
  patientReaction: 'patientReaction',
  patientQuestions: 'patientQuestions',
  patientFeedback: 'patientFeedback',
  influencedDecision: 'influencedDecision',
  decisionOutcome: 'decisionOutcome',
  createdBy: 'createdBy',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.CommunicationLogScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  communicationType: 'communicationType',
  purpose: 'purpose',
  channel: 'channel',
  subject: 'subject',
  message: 'message',
  templateId: 'templateId',
  recipientPhone: 'recipientPhone',
  recipientEmail: 'recipientEmail',
  recipientWhatsApp: 'recipientWhatsApp',
  sentBy: 'sentBy',
  sentDate: 'sentDate',
  deliveryStatus: 'deliveryStatus',
  deliveredDate: 'deliveredDate',
  readDate: 'readDate',
  failureReason: 'failureReason',
  isAutomated: 'isAutomated',
  campaignId: 'campaignId',
  campaignName: 'campaignName',
  responseReceived: 'responseReceived',
  responseDate: 'responseDate',
  responseContent: 'responseContent',
  cost: 'cost',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PatientEngagementScoreScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  totalPoints: 'totalPoints',
  currentLevel: 'currentLevel',
  nextLevelPoints: 'nextLevelPoints',
  achievements: 'achievements',
  appointmentAttendanceRate: 'appointmentAttendanceRate',
  educationCompletionRate: 'educationCompletionRate',
  portalUsageFrequency: 'portalUsageFrequency',
  treatmentComplianceRate: 'treatmentComplianceRate',
  rewardsEarned: 'rewardsEarned',
  rewardsRedeemed: 'rewardsRedeemed',
  availableRewards: 'availableRewards',
  currentStreak: 'currentStreak',
  longestStreak: 'longestStreak',
  lastActivityDate: 'lastActivityDate',
  rank: 'rank',
  percentile: 'percentile',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ProviderProfileScalarFieldEnum = {
  id: 'id',
  providerId: 'providerId',
  tenantId: 'tenantId',
  displayName: 'displayName',
  title: 'title',
  specialties: 'specialties',
  biography: 'biography',
  yearsOfExperience: 'yearsOfExperience',
  education: 'education',
  certifications: 'certifications',
  languages: 'languages',
  memberships: 'memberships',
  photoUrl: 'photoUrl',
  acceptingNewPatients: 'acceptingNewPatients',
  availableDays: 'availableDays',
  availableHours: 'availableHours',
  publicEmail: 'publicEmail',
  publicPhone: 'publicPhone',
  websiteUrl: 'websiteUrl',
  linkedinUrl: 'linkedinUrl',
  facebookUrl: 'facebookUrl',
  instagramUrl: 'instagramUrl',
  isPublic: 'isPublic',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PatientReviewScalarFieldEnum = {
  id: 'id',
  providerProfileId: 'providerProfileId',
  patientId: 'patientId',
  tenantId: 'tenantId',
  rating: 'rating',
  title: 'title',
  review: 'review',
  reviewDate: 'reviewDate',
  isModerated: 'isModerated',
  moderatedBy: 'moderatedBy',
  moderatedDate: 'moderatedDate',
  moderationStatus: 'moderationStatus',
  rejectionReason: 'rejectionReason',
  providerResponse: 'providerResponse',
  responseDate: 'responseDate',
  isVerifiedPatient: 'isVerifiedPatient',
  appointmentId: 'appointmentId',
  helpfulCount: 'helpfulCount',
  unhelpfulCount: 'unhelpfulCount',
  isPublic: 'isPublic',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ProviderStatisticsScalarFieldEnum = {
  id: 'id',
  providerProfileId: 'providerProfileId',
  tenantId: 'tenantId',
  totalPatients: 'totalPatients',
  totalAppointments: 'totalAppointments',
  totalProcedures: 'totalProcedures',
  successRates: 'successRates',
  averageRating: 'averageRating',
  totalReviews: 'totalReviews',
  recommendationRate: 'recommendationRate',
  averageWaitTime: 'averageWaitTime',
  appointmentNoShowRate: 'appointmentNoShowRate',
  onTimeRate: 'onTimeRate',
  treatmentAcceptanceRate: 'treatmentAcceptanceRate',
  treatmentCompletionRate: 'treatmentCompletionRate',
  averageRevenuePerPatient: 'averageRevenuePerPatient',
  collectionRate: 'collectionRate',
  lastCalculated: 'lastCalculated',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.InventoryItemScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  itemName: 'itemName',
  itemCode: 'itemCode',
  category: 'category',
  subcategory: 'subcategory',
  description: 'description',
  supplierName: 'supplierName',
  supplierContact: 'supplierContact',
  supplierEmail: 'supplierEmail',
  catalogNumber: 'catalogNumber',
  currentQuantity: 'currentQuantity',
  unit: 'unit',
  minimumQuantity: 'minimumQuantity',
  maximumQuantity: 'maximumQuantity',
  unitCost: 'unitCost',
  currency: 'currency',
  lastPurchasePrice: 'lastPurchasePrice',
  lastPurchaseDate: 'lastPurchaseDate',
  reorderPoint: 'reorderPoint',
  reorderQuantity: 'reorderQuantity',
  autoReorder: 'autoReorder',
  lastReorderDate: 'lastReorderDate',
  hasExpiry: 'hasExpiry',
  expiryDate: 'expiryDate',
  daysBeforeExpiryAlert: 'daysBeforeExpiryAlert',
  batchNumber: 'batchNumber',
  lotNumber: 'lotNumber',
  storageLocation: 'storageLocation',
  storageConditions: 'storageConditions',
  isActive: 'isActive',
  discontinuedDate: 'discontinuedDate',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.InventoryUsageScalarFieldEnum = {
  id: 'id',
  inventoryItemId: 'inventoryItemId',
  tenantId: 'tenantId',
  usageDate: 'usageDate',
  quantity: 'quantity',
  usageType: 'usageType',
  procedureId: 'procedureId',
  procedureCode: 'procedureCode',
  patientId: 'patientId',
  unitCost: 'unitCost',
  totalCost: 'totalCost',
  usedBy: 'usedBy',
  notes: 'notes',
  createdAt: 'createdAt'
};

exports.Prisma.PracticeBenchmarkScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  benchmarkType: 'benchmarkType',
  metricName: 'metricName',
  period: 'period',
  practiceValue: 'practiceValue',
  networkAverage: 'networkAverage',
  networkMedian: 'networkMedian',
  networkMin: 'networkMin',
  networkMax: 'networkMax',
  percentile: 'percentile',
  peerGroupSize: 'peerGroupSize',
  peerGroupCriteria: 'peerGroupCriteria',
  previousPeriodValue: 'previousPeriodValue',
  changePercentage: 'changePercentage',
  trend: 'trend',
  recommendations: 'recommendations',
  calculatedDate: 'calculatedDate',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PatientLifetimeValueScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  predictedLTV: 'predictedLTV',
  confidence: 'confidence',
  historicalRevenue: 'historicalRevenue',
  averageVisitValue: 'averageVisitValue',
  visitFrequency: 'visitFrequency',
  churnRisk: 'churnRisk',
  churnRiskFactors: 'churnRiskFactors',
  retentionRecommendations: 'retentionRecommendations',
  segment: 'segment',
  lastVisitDate: 'lastVisitDate',
  daysSinceLastVisit: 'daysSinceLastVisit',
  missedAppointments: 'missedAppointments',
  cancelledAppointments: 'cancelledAppointments',
  treatmentAcceptanceRate: 'treatmentAcceptanceRate',
  treatmentCompletionRate: 'treatmentCompletionRate',
  outstandingBalance: 'outstandingBalance',
  referralCount: 'referralCount',
  referralRevenue: 'referralRevenue',
  lastCalculated: 'lastCalculated',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TreatmentOutcomeScalarFieldEnum = {
  id: 'id',
  treatmentProcedureId: 'treatmentProcedureId',
  patientId: 'patientId',
  tenantId: 'tenantId',
  procedureCode: 'procedureCode',
  procedureName: 'procedureName',
  treatmentDate: 'treatmentDate',
  providerId: 'providerId',
  followUpDate: 'followUpDate',
  outcomeStatus: 'outcomeStatus',
  outcomeNotes: 'outcomeNotes',
  clinicalSuccess: 'clinicalSuccess',
  patientSatisfaction: 'patientSatisfaction',
  functionalSuccess: 'functionalSuccess',
  aestheticSuccess: 'aestheticSuccess',
  hasComplications: 'hasComplications',
  complications: 'complications',
  expectedLongevity: 'expectedLongevity',
  actualLongevity: 'actualLongevity',
  failureReason: 'failureReason',
  materialUsed: 'materialUsed',
  materialBrand: 'materialBrand',
  materialPerformance: 'materialPerformance',
  treatmentCost: 'treatmentCost',
  revisionRequired: 'revisionRequired',
  revisionCost: 'revisionCost',
  patientFeedback: 'patientFeedback',
  wouldRecommend: 'wouldRecommend',
  sharedForResearch: 'sharedForResearch',
  anonymizedData: 'anonymizedData',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.CrossPracticeInsightScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  insightType: 'insightType',
  title: 'title',
  description: 'description',
  practiceCount: 'practiceCount',
  patientCount: 'patientCount',
  procedureCount: 'procedureCount',
  findings: 'findings',
  recommendations: 'recommendations',
  evidenceLevel: 'evidenceLevel',
  confidenceScore: 'confidenceScore',
  materialAnalysis: 'materialAnalysis',
  applicableSpecialties: 'applicableSpecialties',
  applicableRegions: 'applicableRegions',
  publishedDate: 'publishedDate',
  isPublic: 'isPublic',
  viewCount: 'viewCount',
  implementationCount: 'implementationCount',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.UserTrainingProgressScalarFieldEnum = {
  id: 'id',
  userId: 'userId',
  tenantId: 'tenantId',
  onboardingStartDate: 'onboardingStartDate',
  onboardingCompleted: 'onboardingCompleted',
  onboardingCompletionDate: 'onboardingCompletionDate',
  onboardingProgress: 'onboardingProgress',
  featureAdoption: 'featureAdoption',
  skillLevels: 'skillLevels',
  trainingModules: 'trainingModules',
  certifications: 'certifications',
  averageTaskCompletionTime: 'averageTaskCompletionTime',
  errorRate: 'errorRate',
  helpRequestFrequency: 'helpRequestFrequency',
  lastTrainingDate: 'lastTrainingDate',
  lastAssessmentDate: 'lastAssessmentDate',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ContextualHelpScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  helpKey: 'helpKey',
  title: 'title',
  content: 'content',
  helpType: 'helpType',
  pageUrl: 'pageUrl',
  elementId: 'elementId',
  triggerType: 'triggerType',
  language: 'language',
  translations: 'translations',
  videoUrl: 'videoUrl',
  imageUrl: 'imageUrl',
  gifUrl: 'gifUrl',
  userRoles: 'userRoles',
  skillLevel: 'skillLevel',
  viewCount: 'viewCount',
  helpfulCount: 'helpfulCount',
  unhelpfulCount: 'unhelpfulCount',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.WorkflowWizardScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  wizardName: 'wizardName',
  description: 'description',
  workflowType: 'workflowType',
  steps: 'steps',
  requiredSteps: 'requiredSteps',
  optionalSteps: 'optionalSteps',
  applicableRoles: 'applicableRoles',
  startedCount: 'startedCount',
  completedCount: 'completedCount',
  abandonedCount: 'abandonedCount',
  averageCompletionTime: 'averageCompletionTime',
  isActive: 'isActive',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.QuickActionScalarFieldEnum = {
  id: 'id',
  userId: 'userId',
  tenantId: 'tenantId',
  actionName: 'actionName',
  actionType: 'actionType',
  description: 'description',
  actionUrl: 'actionUrl',
  actionData: 'actionData',
  keyboardShortcut: 'keyboardShortcut',
  iconName: 'iconName',
  iconColor: 'iconColor',
  displayOrder: 'displayOrder',
  usageCount: 'usageCount',
  lastUsed: 'lastUsed',
  isActive: 'isActive',
  isPinned: 'isPinned',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ConsentFormScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  consentType: 'consentType',
  procedureCode: 'procedureCode',
  procedureName: 'procedureName',
  formTitle: 'formTitle',
  formContent: 'formContent',
  formVersion: 'formVersion',
  patientSignature: 'patientSignature',
  signedDate: 'signedDate',
  signedBy: 'signedBy',
  witnessSignature: 'witnessSignature',
  witnessName: 'witnessName',
  witnessDate: 'witnessDate',
  providerId: 'providerId',
  explainedBy: 'explainedBy',
  status: 'status',
  revokedDate: 'revokedDate',
  revocationReason: 'revocationReason',
  expiryDate: 'expiryDate',
  ipAddress: 'ipAddress',
  deviceInfo: 'deviceInfo',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ReferralScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  referralType: 'referralType',
  referralReason: 'referralReason',
  urgency: 'urgency',
  referringProviderId: 'referringProviderId',
  specialistName: 'specialistName',
  specialistContact: 'specialistContact',
  specialistEmail: 'specialistEmail',
  specialistFax: 'specialistFax',
  diagnosis: 'diagnosis',
  clinicalFindings: 'clinicalFindings',
  attachedImages: 'attachedImages',
  attachedDocuments: 'attachedDocuments',
  status: 'status',
  sentDate: 'sentDate',
  acknowledgedDate: 'acknowledgedDate',
  appointmentDate: 'appointmentDate',
  completedDate: 'completedDate',
  specialistResponse: 'specialistResponse',
  treatmentProvided: 'treatmentProvided',
  followUpRecommendations: 'followUpRecommendations',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PrescriptionScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  medicationName: 'medicationName',
  genericName: 'genericName',
  dosage: 'dosage',
  form: 'form',
  route: 'route',
  frequency: 'frequency',
  duration: 'duration',
  quantity: 'quantity',
  refills: 'refills',
  instructions: 'instructions',
  warnings: 'warnings',
  prescribedBy: 'prescribedBy',
  prescribedDate: 'prescribedDate',
  ePrescriptionEnabled: 'ePrescriptionEnabled',
  ePrescriptionId: 'ePrescriptionId',
  ePrescriptionStatus: 'ePrescriptionStatus',
  pharmacyName: 'pharmacyName',
  pharmacyContact: 'pharmacyContact',
  status: 'status',
  filledDate: 'filledDate',
  cancelledDate: 'cancelledDate',
  cancellationReason: 'cancellationReason',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SterilizationCycleScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  cycleNumber: 'cycleNumber',
  cycleDate: 'cycleDate',
  method: 'method',
  equipmentId: 'equipmentId',
  equipmentName: 'equipmentName',
  temperature: 'temperature',
  pressure: 'pressure',
  duration: 'duration',
  chemicalIndicator: 'chemicalIndicator',
  instruments: 'instruments',
  biologicalIndicatorUsed: 'biologicalIndicatorUsed',
  biologicalIndicatorResult: 'biologicalIndicatorResult',
  biologicalIndicatorDate: 'biologicalIndicatorDate',
  status: 'status',
  operatorId: 'operatorId',
  complianceChecklist: 'complianceChecklist',
  printoutAttached: 'printoutAttached',
  printoutUrl: 'printoutUrl',
  failureReason: 'failureReason',
  correctiveAction: 'correctiveAction',
  reprocessed: 'reprocessed',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PatientHealthWalletScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  walletAddress: 'walletAddress',
  blockchainNetwork: 'blockchainNetwork',
  publicKey: 'publicKey',
  encryptedPrivateKey: 'encryptedPrivateKey',
  patientControlled: 'patientControlled',
  recoveryPhrase: 'recoveryPhrase',
  grantedPermissions: 'grantedPermissions',
  isActive: 'isActive',
  createdDate: 'createdDate',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.HealthDataNFTScalarFieldEnum = {
  id: 'id',
  patientHealthWalletId: 'patientHealthWalletId',
  patientId: 'patientId',
  tenantId: 'tenantId',
  nftType: 'nftType',
  tokenId: 'tokenId',
  contractAddress: 'contractAddress',
  blockchainNetwork: 'blockchainNetwork',
  metadataUri: 'metadataUri',
  metadataHash: 'metadataHash',
  dataType: 'dataType',
  dataId: 'dataId',
  dataHash: 'dataHash',
  mintedDate: 'mintedDate',
  mintedBy: 'mintedBy',
  transactionHash: 'transactionHash',
  transferHistory: 'transferHistory',
  accessGrants: 'accessGrants',
  isActive: 'isActive',
  burnedDate: 'burnedDate',
  burnTransactionHash: 'burnTransactionHash',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.SmartInsuranceContractScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  contractAddress: 'contractAddress',
  blockchainNetwork: 'blockchainNetwork',
  contractType: 'contractType',
  insuranceProvider: 'insuranceProvider',
  policyNumber: 'policyNumber',
  coverageAmount: 'coverageAmount',
  deductible: 'deductible',
  contractCode: 'contractCode',
  contractABI: 'contractABI',
  automationRules: 'automationRules',
  deployedDate: 'deployedDate',
  deployedBy: 'deployedBy',
  deploymentTransactionHash: 'deploymentTransactionHash',
  status: 'status',
  executionHistory: 'executionHistory',
  escrowBalance: 'escrowBalance',
  currency: 'currency',
  terminatedDate: 'terminatedDate',
  terminationReason: 'terminationReason',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.DeviceIntegrationScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  deviceType: 'deviceType',
  deviceName: 'deviceName',
  manufacturer: 'manufacturer',
  modelNumber: 'modelNumber',
  serialNumber: 'serialNumber',
  deviceId: 'deviceId',
  pairingCode: 'pairingCode',
  pairedDate: 'pairedDate',
  lastSyncDate: 'lastSyncDate',
  status: 'status',
  batteryLevel: 'batteryLevel',
  firmwareVersion: 'firmwareVersion',
  lastOnline: 'lastOnline',
  syncFrequency: 'syncFrequency',
  dataRetentionDays: 'dataRetentionDays',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.DeviceDataStreamScalarFieldEnum = {
  id: 'id',
  deviceIntegrationId: 'deviceIntegrationId',
  patientId: 'patientId',
  tenantId: 'tenantId',
  dataType: 'dataType',
  timestamp: 'timestamp',
  value: 'value',
  unit: 'unit',
  metadata: 'metadata',
  isAnomaly: 'isAnomaly',
  anomalyScore: 'anomalyScore',
  anomalyReason: 'anomalyReason',
  createdAt: 'createdAt'
};

exports.Prisma.DeviceAlertScalarFieldEnum = {
  id: 'id',
  deviceIntegrationId: 'deviceIntegrationId',
  patientId: 'patientId',
  tenantId: 'tenantId',
  alertType: 'alertType',
  severity: 'severity',
  message: 'message',
  alertDate: 'alertDate',
  triggerData: 'triggerData',
  providerNotified: 'providerNotified',
  notifiedProviderId: 'notifiedProviderId',
  notificationDate: 'notificationDate',
  resolved: 'resolved',
  resolvedDate: 'resolvedDate',
  resolvedBy: 'resolvedBy',
  resolution: 'resolution',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.GenomicProfileScalarFieldEnum = {
  id: 'id',
  patientId: 'patientId',
  tenantId: 'tenantId',
  testType: 'testType',
  testProvider: 'testProvider',
  testDate: 'testDate',
  testId: 'testId',
  rawDataUrl: 'rawDataUrl',
  rawDataHash: 'rawDataHash',
  geneticMarkers: 'geneticMarkers',
  consentSigned: 'consentSigned',
  consentDate: 'consentDate',
  consentFormId: 'consentFormId',
  allowResearchUse: 'allowResearchUse',
  allowFamilySharing: 'allowFamilySharing',
  dataRetentionYears: 'dataRetentionYears',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.GeneticRiskFactorScalarFieldEnum = {
  id: 'id',
  genomicProfileId: 'genomicProfileId',
  patientId: 'patientId',
  tenantId: 'tenantId',
  condition: 'condition',
  gene: 'gene',
  variant: 'variant',
  riskLevel: 'riskLevel',
  riskScore: 'riskScore',
  clinicalSignificance: 'clinicalSignificance',
  evidenceLevel: 'evidenceLevel',
  recommendations: 'recommendations',
  preventiveMeasures: 'preventiveMeasures',
  monitoringRequired: 'monitoringRequired',
  monitoringFrequency: 'monitoringFrequency',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.PharmacogenomicProfileScalarFieldEnum = {
  id: 'id',
  genomicProfileId: 'genomicProfileId',
  patientId: 'patientId',
  tenantId: 'tenantId',
  drugMetabolism: 'drugMetabolism',
  anesthesiaConsiderations: 'anesthesiaConsiderations',
  adverseReactionRisks: 'adverseReactionRisks',
  doseAdjustments: 'doseAdjustments',
  alternativeMedications: 'alternativeMedications',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.ImmersiveTreatmentVisualizationScalarFieldEnum = {
  id: 'id',
  treatmentPlanId: 'treatmentPlanId',
  patientId: 'patientId',
  tenantId: 'tenantId',
  deviceType: 'deviceType',
  experienceType: 'experienceType',
  title: 'title',
  description: 'description',
  contentUrl: 'contentUrl',
  model3DUrl: 'model3DUrl',
  simulationUrl: 'simulationUrl',
  sessionDuration: 'sessionDuration',
  interactionCount: 'interactionCount',
  viewAngles: 'viewAngles',
  immersionRating: 'immersionRating',
  understandingImproved: 'understandingImproved',
  feedback: 'feedback',
  createdBy: 'createdBy',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.QuantumEncryptionKeyScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  keyId: 'keyId',
  algorithm: 'algorithm',
  keyLength: 'keyLength',
  publicKey: 'publicKey',
  encryptedPrivateKey: 'encryptedPrivateKey',
  quantumResistant: 'quantumResistant',
  securityLevel: 'securityLevel',
  createdDate: 'createdDate',
  expiryDate: 'expiryDate',
  rotationSchedule: 'rotationSchedule',
  lastRotated: 'lastRotated',
  usageCount: 'usageCount',
  lastUsed: 'lastUsed',
  isActive: 'isActive',
  revokedDate: 'revokedDate',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.QuantumOptimizationJobScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  jobType: 'jobType',
  algorithm: 'algorithm',
  description: 'description',
  inputData: 'inputData',
  constraints: 'constraints',
  provider: 'provider',
  qubitsUsed: 'qubitsUsed',
  circuitDepth: 'circuitDepth',
  submittedDate: 'submittedDate',
  startedDate: 'startedDate',
  completedDate: 'completedDate',
  executionTime: 'executionTime',
  status: 'status',
  results: 'results',
  classicalComparison: 'classicalComparison',
  improvementPercentage: 'improvementPercentage',
  cost: 'cost',
  currency: 'currency',
  errorMessage: 'errorMessage',
  retryCount: 'retryCount',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.AuditLogScalarFieldEnum = {
  id: 'id',
  tenantId: 'tenantId',
  entityType: 'entityType',
  entityId: 'entityId',
  action: 'action',
  userId: 'userId',
  timestamp: 'timestamp',
  changedFields: 'changedFields',
  ipAddress: 'ipAddress',
  userAgent: 'userAgent',
  isSuspicious: 'isSuspicious'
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
exports.Region = exports.$Enums.Region = {
  north_america: 'north_america',
  europe: 'europe',
  india: 'india',
  middle_east: 'middle_east',
  southeast_asia: 'southeast_asia',
  latin_america: 'latin_america',
  africa: 'africa',
  oceania: 'oceania'
};

exports.ToothNotation = exports.$Enums.ToothNotation = {
  universal: 'universal',
  fdi: 'fdi'
};

exports.RegulationType = exports.$Enums.RegulationType = {
  data_privacy: 'data_privacy',
  clinical_standards: 'clinical_standards',
  billing: 'billing',
  insurance: 'insurance',
  professional_licensing: 'professional_licensing',
  facility_registration: 'facility_registration'
};

exports.ComplianceStatus = exports.$Enums.ComplianceStatus = {
  compliant: 'compliant',
  partial: 'partial',
  non_compliant: 'non_compliant',
  not_applicable: 'not_applicable'
};

exports.ContentType = exports.$Enums.ContentType = {
  ui_label: 'ui_label',
  email_template: 'email_template',
  sms_template: 'sms_template',
  consent_form: 'consent_form',
  patient_education: 'patient_education',
  treatment_plan_template: 'treatment_plan_template'
};

exports.TranslatedBy = exports.$Enums.TranslatedBy = {
  professional: 'professional',
  machine: 'machine',
  community: 'community'
};

exports.TranslationQuality = exports.$Enums.TranslationQuality = {
  verified: 'verified',
  unverified: 'unverified',
  needs_review: 'needs_review'
};

exports.Gender = exports.$Enums.Gender = {
  male: 'male',
  female: 'female',
  other: 'other',
  prefer_not_to_say: 'prefer_not_to_say'
};

exports.PatientStatus = exports.$Enums.PatientStatus = {
  active: 'active',
  inactive: 'inactive',
  archived: 'archived'
};

exports.DentitionType = exports.$Enums.DentitionType = {
  primary: 'primary',
  permanent: 'permanent',
  mixed: 'mixed'
};

exports.ToothConditionStatus = exports.$Enums.ToothConditionStatus = {
  present: 'present',
  missing: 'missing',
  extracted: 'extracted',
  impacted: 'impacted',
  congenitally_missing: 'congenitally_missing',
  unerupted: 'unerupted'
};

exports.WorkingLengthMethod = exports.$Enums.WorkingLengthMethod = {
  radiographic: 'radiographic',
  electronic: 'electronic',
  both: 'both'
};

exports.ObturationTechnique = exports.$Enums.ObturationTechnique = {
  lateral_condensation: 'lateral_condensation',
  vertical_condensation: 'vertical_condensation',
  warm_vertical: 'warm_vertical',
  carrier_based: 'carrier_based',
  thermoplasticized: 'thermoplasticized'
};

exports.OrthodonticStatus = exports.$Enums.OrthodonticStatus = {
  planning: 'planning',
  active: 'active',
  retention: 'retention',
  completed: 'completed',
  discontinued: 'discontinued'
};

exports.ApplianceType = exports.$Enums.ApplianceType = {
  fixed_braces: 'fixed_braces',
  clear_aligners: 'clear_aligners',
  removable: 'removable',
  functional: 'functional',
  headgear: 'headgear',
  retainer: 'retainer',
  lingual_braces: 'lingual_braces',
  self_ligating: 'self_ligating'
};

exports.CephalometricAnalysisType = exports.$Enums.CephalometricAnalysisType = {
  lateral: 'lateral',
  frontal: 'frontal',
  both: 'both'
};

exports.SkeletalPattern = exports.$Enums.SkeletalPattern = {
  class_I: 'class_I',
  class_II: 'class_II',
  class_III: 'class_III'
};

exports.GrowthPattern = exports.$Enums.GrowthPattern = {
  horizontal: 'horizontal',
  average: 'average',
  vertical: 'vertical'
};

exports.TreatmentPlanStatus = exports.$Enums.TreatmentPlanStatus = {
  draft: 'draft',
  proposed: 'proposed',
  approved: 'approved',
  in_progress: 'in_progress',
  completed: 'completed',
  cancelled: 'cancelled',
  on_hold: 'on_hold'
};

exports.TreatmentPhaseStatus = exports.$Enums.TreatmentPhaseStatus = {
  pending: 'pending',
  in_progress: 'in_progress',
  completed: 'completed',
  cancelled: 'cancelled'
};

exports.ProcedureStatus = exports.$Enums.ProcedureStatus = {
  planned: 'planned',
  scheduled: 'scheduled',
  in_progress: 'in_progress',
  completed: 'completed',
  cancelled: 'cancelled'
};

exports.ProviderAction = exports.$Enums.ProviderAction = {
  accepted: 'accepted',
  rejected: 'rejected',
  modified: 'modified',
  pending_review: 'pending_review'
};

exports.NoteType = exports.$Enums.NoteType = {
  soap: 'soap',
  progress: 'progress',
  consultation: 'consultation',
  referral: 'referral',
  emergency: 'emergency',
  follow_up: 'follow_up'
};

exports.TranscriptionStatus = exports.$Enums.TranscriptionStatus = {
  pending: 'pending',
  processing: 'processing',
  completed: 'completed',
  failed: 'failed',
  reviewed: 'reviewed'
};

exports.LabWorkType = exports.$Enums.LabWorkType = {
  crown: 'crown',
  bridge: 'bridge',
  denture: 'denture',
  partial_denture: 'partial_denture',
  implant_crown: 'implant_crown',
  veneer: 'veneer',
  inlay: 'inlay',
  onlay: 'onlay',
  nightguard: 'nightguard',
  splint: 'splint',
  other: 'other'
};

exports.LabOrderStatus = exports.$Enums.LabOrderStatus = {
  draft: 'draft',
  submitted: 'submitted',
  in_progress: 'in_progress',
  ready_for_try_in: 'ready_for_try_in',
  completed: 'completed',
  cancelled: 'cancelled',
  quality_issue: 'quality_issue'
};

exports.AppointmentType = exports.$Enums.AppointmentType = {
  examination: 'examination',
  hygiene: 'hygiene',
  treatment: 'treatment',
  emergency: 'emergency',
  consultation: 'consultation',
  follow_up: 'follow_up'
};

exports.AppointmentStatus = exports.$Enums.AppointmentStatus = {
  scheduled: 'scheduled',
  confirmed: 'confirmed',
  checked_in: 'checked_in',
  in_progress: 'in_progress',
  completed: 'completed',
  cancelled: 'cancelled',
  no_show: 'no_show',
  rescheduled: 'rescheduled'
};

exports.CommunicationType = exports.$Enums.CommunicationType = {
  sms: 'sms',
  email: 'email',
  phone: 'phone',
  whatsapp: 'whatsapp',
  portal: 'portal',
  automated: 'automated'
};

exports.RecallType = exports.$Enums.RecallType = {
  hygiene: 'hygiene',
  periodontal: 'periodontal',
  orthodontic: 'orthodontic',
  implant_followup: 'implant_followup',
  crown_check: 'crown_check',
  denture_adjustment: 'denture_adjustment',
  general_checkup: 'general_checkup'
};

exports.RecallStatus = exports.$Enums.RecallStatus = {
  pending: 'pending',
  scheduled: 'scheduled',
  completed: 'completed',
  missed: 'missed',
  cancelled: 'cancelled'
};

exports.OperatoryStatus = exports.$Enums.OperatoryStatus = {
  available: 'available',
  occupied: 'occupied',
  maintenance: 'maintenance',
  offline: 'offline'
};

exports.InsuranceProvider = exports.$Enums.InsuranceProvider = {
  delta_dental: 'delta_dental',
  cigna: 'cigna',
  aetna: 'aetna',
  metlife: 'metlife',
  guardian: 'guardian',
  united_healthcare: 'united_healthcare',
  humana: 'humana',
  blue_cross_blue_shield: 'blue_cross_blue_shield',
  other: 'other'
};

exports.VerificationStatus = exports.$Enums.VerificationStatus = {
  pending: 'pending',
  verified: 'verified',
  failed: 'failed',
  expired: 'expired'
};

exports.ClaimStatus = exports.$Enums.ClaimStatus = {
  draft: 'draft',
  submitted: 'submitted',
  pending: 'pending',
  approved: 'approved',
  rejected: 'rejected',
  paid: 'paid',
  appealed: 'appealed'
};

exports.PaymentMethod = exports.$Enums.PaymentMethod = {
  cash: 'cash',
  card: 'card',
  insurance: 'insurance',
  payment_plan: 'payment_plan',
  upi: 'upi',
  bank_transfer: 'bank_transfer',
  emi: 'emi'
};

exports.PaymentStatus = exports.$Enums.PaymentStatus = {
  pending: 'pending',
  partial: 'partial',
  paid: 'paid',
  refunded: 'refunded',
  cancelled: 'cancelled'
};

exports.CollectionStatus = exports.$Enums.CollectionStatus = {
  current: 'current',
  overdue_30: 'overdue_30',
  overdue_60: 'overdue_60',
  overdue_90: 'overdue_90',
  collections: 'collections',
  written_off: 'written_off'
};

exports.IndiaInsuranceSchemeType = exports.$Enums.IndiaInsuranceSchemeType = {
  cghs: 'cghs',
  esic: 'esic',
  ayushman_bharat: 'ayushman_bharat',
  state_scheme: 'state_scheme',
  private_insurance: 'private_insurance',
  tpa: 'tpa'
};

exports.AyushmanBharatStatus = exports.$Enums.AyushmanBharatStatus = {
  eligible: 'eligible',
  not_eligible: 'not_eligible',
  pending_verification: 'pending_verification',
  verified: 'verified',
  blocked: 'blocked'
};

exports.InvoiceType = exports.$Enums.InvoiceType = {
  b2b: 'b2b',
  b2c: 'b2c',
  export: 'export',
  sez: 'sez'
};

exports.IndiaPaymentMethod = exports.$Enums.IndiaPaymentMethod = {
  upi: 'upi',
  paytm: 'paytm',
  phonepe: 'phonepe',
  googlepay: 'googlepay',
  razorpay: 'razorpay',
  ccavenue: 'ccavenue',
  instamojo: 'instamojo',
  bajaj_finserv_emi: 'bajaj_finserv_emi',
  zestmoney_emi: 'zestmoney_emi',
  lazypay: 'lazypay',
  card: 'card',
  netbanking: 'netbanking',
  cash: 'cash'
};

exports.PaymentGatewayStatus = exports.$Enums.PaymentGatewayStatus = {
  active: 'active',
  inactive: 'inactive',
  suspended: 'suspended'
};

exports.ImageType = exports.$Enums.ImageType = {
  periapical: 'periapical',
  bitewing: 'bitewing',
  occlusal: 'occlusal',
  panoramic: 'panoramic',
  cephalometric: 'cephalometric',
  cbct: 'cbct',
  intraoral_photo: 'intraoral_photo',
  extraoral_photo: 'extraoral_photo'
};

exports.StorageProvider = exports.$Enums.StorageProvider = {
  s3: 's3',
  azure_blob: 'azure_blob',
  google_cloud: 'google_cloud',
  dicom_server: 'dicom_server',
  local: 'local'
};

exports.PredictionType = exports.$Enums.PredictionType = {
  caries_detection: 'caries_detection',
  fracture_detection: 'fracture_detection',
  bone_loss_assessment: 'bone_loss_assessment',
  periapical_lesion: 'periapical_lesion',
  impacted_tooth: 'impacted_tooth',
  root_canal_quality: 'root_canal_quality',
  restoration_quality: 'restoration_quality',
  periodontal_disease: 'periodontal_disease'
};

exports.AIModelType = exports.$Enums.AIModelType = {
  image_analysis: 'image_analysis',
  treatment_recommendation: 'treatment_recommendation',
  risk_assessment: 'risk_assessment',
  scheduling_optimization: 'scheduling_optimization',
  claim_optimization: 'claim_optimization',
  voice_transcription: 'voice_transcription'
};

exports.VectorDBProvider = exports.$Enums.VectorDBProvider = {
  pgvector: 'pgvector',
  pinecone: 'pinecone',
  weaviate: 'weaviate',
  qdrant: 'qdrant',
  milvus: 'milvus'
};

exports.TwoFactorMethod = exports.$Enums.TwoFactorMethod = {
  sms: 'sms',
  email: 'email',
  authenticator_app: 'authenticator_app',
  none: 'none'
};

exports.ShareMethod = exports.$Enums.ShareMethod = {
  email: 'email',
  secure_link: 'secure_link',
  fax: 'fax',
  direct_download: 'direct_download'
};

exports.ActivityType = exports.$Enums.ActivityType = {
  login: 'login',
  logout: 'logout',
  view_record: 'view_record',
  download_record: 'download_record',
  share_record: 'share_record',
  book_appointment: 'book_appointment',
  cancel_appointment: 'cancel_appointment',
  make_payment: 'make_payment',
  update_profile: 'update_profile',
  failed_login: 'failed_login'
};

exports.EducationContentFormat = exports.$Enums.EducationContentFormat = {
  video: 'video',
  article: 'article',
  infographic: 'infographic',
  interactive_3d: 'interactive_3d',
  ar_experience: 'ar_experience',
  quiz: 'quiz',
  animation: 'animation'
};

exports.ReadingLevel = exports.$Enums.ReadingLevel = {
  elementary: 'elementary',
  middle_school: 'middle_school',
  high_school: 'high_school',
  college: 'college',
  professional: 'professional'
};

exports.VisualizationType = exports.$Enums.VisualizationType = {
  before_after_photo: 'before_after_photo',
  ai_simulation: 'ai_simulation',
  ar_preview: 'ar_preview',
  model_3d: 'model_3d',
  animation: 'animation'
};

exports.CommunicationPurpose = exports.$Enums.CommunicationPurpose = {
  appointment_reminder: 'appointment_reminder',
  recall: 'recall',
  post_op_instructions: 'post_op_instructions',
  prescription_reminder: 'prescription_reminder',
  payment_reminder: 'payment_reminder',
  general: 'general',
  marketing: 'marketing'
};

exports.InventoryCategory = exports.$Enums.InventoryCategory = {
  consumables: 'consumables',
  instruments: 'instruments',
  equipment: 'equipment',
  medications: 'medications',
  lab_materials: 'lab_materials',
  office_supplies: 'office_supplies'
};

exports.InventoryUnit = exports.$Enums.InventoryUnit = {
  piece: 'piece',
  box: 'box',
  pack: 'pack',
  bottle: 'bottle',
  tube: 'tube',
  roll: 'roll',
  set: 'set',
  kg: 'kg',
  liter: 'liter'
};

exports.ConsentStatus = exports.$Enums.ConsentStatus = {
  pending: 'pending',
  signed: 'signed',
  declined: 'declined',
  revoked: 'revoked',
  expired: 'expired'
};

exports.ReferralStatus = exports.$Enums.ReferralStatus = {
  pending: 'pending',
  sent: 'sent',
  acknowledged: 'acknowledged',
  in_progress: 'in_progress',
  completed: 'completed',
  declined: 'declined'
};

exports.SterilizationMethod = exports.$Enums.SterilizationMethod = {
  autoclave: 'autoclave',
  dry_heat: 'dry_heat',
  chemical_vapor: 'chemical_vapor',
  ethylene_oxide: 'ethylene_oxide',
  cold_sterilization: 'cold_sterilization'
};

exports.SterilizationStatus = exports.$Enums.SterilizationStatus = {
  pending: 'pending',
  in_progress: 'in_progress',
  completed: 'completed',
  failed: 'failed'
};

exports.BlockchainNetwork = exports.$Enums.BlockchainNetwork = {
  ethereum: 'ethereum',
  polygon: 'polygon',
  binance_smart_chain: 'binance_smart_chain',
  solana: 'solana',
  hyperledger: 'hyperledger',
  private_chain: 'private_chain'
};

exports.NFTType = exports.$Enums.NFTType = {
  dental_record: 'dental_record',
  xray_image: 'xray_image',
  treatment_plan: 'treatment_plan',
  consent_form: 'consent_form',
  prescription: 'prescription',
  lab_report: 'lab_report'
};

exports.SmartContractStatus = exports.$Enums.SmartContractStatus = {
  pending: 'pending',
  deployed: 'deployed',
  active: 'active',
  paused: 'paused',
  terminated: 'terminated'
};

exports.DeviceType = exports.$Enums.DeviceType = {
  smart_toothbrush: 'smart_toothbrush',
  sleep_apnea_monitor: 'sleep_apnea_monitor',
  bruxism_detector: 'bruxism_detector',
  oral_health_camera: 'oral_health_camera',
  smart_retainer: 'smart_retainer',
  tmj_monitor: 'tmj_monitor'
};

exports.DeviceStatus = exports.$Enums.DeviceStatus = {
  active: 'active',
  inactive: 'inactive',
  paired: 'paired',
  unpaired: 'unpaired',
  malfunctioning: 'malfunctioning'
};

exports.AlertSeverity = exports.$Enums.AlertSeverity = {
  info: 'info',
  warning: 'warning',
  critical: 'critical'
};

exports.GeneticTestType = exports.$Enums.GeneticTestType = {
  pharmacogenomic: 'pharmacogenomic',
  disease_risk: 'disease_risk',
  trait_analysis: 'trait_analysis',
  ancestry: 'ancestry',
  comprehensive: 'comprehensive'
};

exports.ImmersiveDeviceType = exports.$Enums.ImmersiveDeviceType = {
  apple_vision_pro: 'apple_vision_pro',
  meta_quest: 'meta_quest',
  hololens: 'hololens',
  magic_leap: 'magic_leap',
  web_xr: 'web_xr'
};

exports.QuantumAlgorithm = exports.$Enums.QuantumAlgorithm = {
  shor: 'shor',
  grover: 'grover',
  qaoa: 'qaoa',
  vqe: 'vqe',
  custom: 'custom'
};

exports.QuantumJobStatus = exports.$Enums.QuantumJobStatus = {
  queued: 'queued',
  running: 'running',
  completed: 'completed',
  failed: 'failed',
  cancelled: 'cancelled'
};

exports.Prisma.ModelName = {
  TenantConfig: 'TenantConfig',
  User: 'User',
  UserSession: 'UserSession',
  RegionalCompliance: 'RegionalCompliance',
  LocalizationContent: 'LocalizationContent',
  Patient: 'Patient',
  MedicalHistory: 'MedicalHistory',
  PatientComfortPreferences: 'PatientComfortPreferences',
  ToothChart: 'ToothChart',
  ToothStatus: 'ToothStatus',
  PeriodontalChart: 'PeriodontalChart',
  PeriodontalMeasurement: 'PeriodontalMeasurement',
  PeriodontalDiseaseStaging: 'PeriodontalDiseaseStaging',
  EndodonticTreatment: 'EndodonticTreatment',
  OrthodonticTreatment: 'OrthodonticTreatment',
  OrthodonticAppointment: 'OrthodonticAppointment',
  CephalometricAnalysis: 'CephalometricAnalysis',
  TreatmentPlan: 'TreatmentPlan',
  TreatmentPhase: 'TreatmentPhase',
  TreatmentProcedure: 'TreatmentProcedure',
  SmartTreatmentPlan: 'SmartTreatmentPlan',
  ClinicalNote: 'ClinicalNote',
  ProcedureNote: 'ProcedureNote',
  VoiceNote: 'VoiceNote',
  DentalLabOrder: 'DentalLabOrder',
  DentalLaboratory: 'DentalLaboratory',
  Appointment: 'Appointment',
  AppointmentWaitlist: 'AppointmentWaitlist',
  AppointmentConfirmation: 'AppointmentConfirmation',
  EmergencySlotPool: 'EmergencySlotPool',
  PatientAppointmentPreference: 'PatientAppointmentPreference',
  PatientSelfScheduling: 'PatientSelfScheduling',
  RecallSchedule: 'RecallSchedule',
  Operatory: 'Operatory',
  DentalInsurance: 'DentalInsurance',
  InsuranceVerificationLog: 'InsuranceVerificationLog',
  PatientInsuranceEstimate: 'PatientInsuranceEstimate',
  PatientCostComparison: 'PatientCostComparison',
  InsuranceClaim: 'InsuranceClaim',
  ClaimLineItem: 'ClaimLineItem',
  Payment: 'Payment',
  PaymentPlan: 'PaymentPlan',
  PaymentPlanSchedule: 'PaymentPlanSchedule',
  CollectionAction: 'CollectionAction',
  PatientFinancialProfile: 'PatientFinancialProfile',
  IndiaInsuranceScheme: 'IndiaInsuranceScheme',
  IndiaGSTInvoice: 'IndiaGSTInvoice',
  IndiaTaxConfiguration: 'IndiaTaxConfiguration',
  IndiaPaymentIntegration: 'IndiaPaymentIntegration',
  MultiCurrencyPrice: 'MultiCurrencyPrice',
  DentalImage: 'DentalImage',
  AIImagePrediction: 'AIImagePrediction',
  AITreatmentRecommendation: 'AITreatmentRecommendation',
  AIModel: 'AIModel',
  AIFeedbackLoop: 'AIFeedbackLoop',
  ClinicalEmbedding: 'ClinicalEmbedding',
  PatientPortalAccess: 'PatientPortalAccess',
  PatientRecordShare: 'PatientRecordShare',
  PatientPortalActivity: 'PatientPortalActivity',
  PatientEducationContent: 'PatientEducationContent',
  PatientEducationAssignment: 'PatientEducationAssignment',
  TreatmentVisualization: 'TreatmentVisualization',
  CommunicationLog: 'CommunicationLog',
  PatientEngagementScore: 'PatientEngagementScore',
  ProviderProfile: 'ProviderProfile',
  PatientReview: 'PatientReview',
  ProviderStatistics: 'ProviderStatistics',
  InventoryItem: 'InventoryItem',
  InventoryUsage: 'InventoryUsage',
  PracticeBenchmark: 'PracticeBenchmark',
  PatientLifetimeValue: 'PatientLifetimeValue',
  TreatmentOutcome: 'TreatmentOutcome',
  CrossPracticeInsight: 'CrossPracticeInsight',
  UserTrainingProgress: 'UserTrainingProgress',
  ContextualHelp: 'ContextualHelp',
  WorkflowWizard: 'WorkflowWizard',
  QuickAction: 'QuickAction',
  ConsentForm: 'ConsentForm',
  Referral: 'Referral',
  Prescription: 'Prescription',
  SterilizationCycle: 'SterilizationCycle',
  PatientHealthWallet: 'PatientHealthWallet',
  HealthDataNFT: 'HealthDataNFT',
  SmartInsuranceContract: 'SmartInsuranceContract',
  DeviceIntegration: 'DeviceIntegration',
  DeviceDataStream: 'DeviceDataStream',
  DeviceAlert: 'DeviceAlert',
  GenomicProfile: 'GenomicProfile',
  GeneticRiskFactor: 'GeneticRiskFactor',
  PharmacogenomicProfile: 'PharmacogenomicProfile',
  ImmersiveTreatmentVisualization: 'ImmersiveTreatmentVisualization',
  QuantumEncryptionKey: 'QuantumEncryptionKey',
  QuantumOptimizationJob: 'QuantumOptimizationJob',
  AuditLog: 'AuditLog'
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
