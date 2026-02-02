# Requirements Document: Dental EHR Database Schema

## Introduction

This document specifies the requirements for a comprehensive Dental Electronic Health Record (EHR) database schema designed for a multi-tenant SaaS platform. The schema supports dental clinics and practices in India and the US, with AI-native capabilities for diagnosis assistance, treatment planning, and operational optimization. The system integrates with existing management infrastructure while maintaining dental-specific clinical workflows and compliance requirements.

## Glossary

- **Dental_System**: The complete dental EHR database schema and associated services
- **Tenant**: A dental clinic or practice using the platform
- **Patient**: An individual receiving dental care
- **Provider**: A dentist, dental hygienist, or dental specialist
- **Tooth_Chart**: Digital representation of a patient's dentition
- **FDI_Notation**: International tooth numbering system (1-8 quadrants)
- **Universal_Notation**: American tooth numbering system (1-32 for permanent teeth)
- **Periodontal_Chart**: Record of gum health measurements
- **Treatment_Plan**: Structured plan of proposed dental procedures
- **CDT_Code**: Current Dental Terminology procedure code (US)
- **ADA_Code**: American Dental Association procedure code
- **CBCT**: Cone Beam Computed Tomography scan
- **OPG**: Orthopantomogram (panoramic X-ray)
- **SOAP_Note**: Subjective, Objective, Assessment, Plan clinical note
- **AI_Model**: Machine learning model for clinical decision support
- **Management_Database**: Existing control plane database for authentication and tenant management
- **Operatory**: Dental treatment room with chair and equipment
- **Recall**: Scheduled follow-up appointment reminder

## Requirements

### Requirement 1: Patient Demographics and Registration

**User Story:** As a dental receptionist, I want to register patients with dental-specific information, so that I can maintain comprehensive patient records for clinical and administrative purposes.

#### Acceptance Criteria

1. THE Dental_System SHALL store patient demographics including name, date of birth, gender, contact information, and emergency contact
2. THE Dental_System SHALL store dental insurance information separately from medical insurance
3. THE Dental_System SHALL link patients to their tenant for multi-tenant isolation
4. THE Dental_System SHALL support multiple insurance policies per patient
5. WHEN a patient is registered, THE Dental_System SHALL create a unique patient identifier within the tenant scope
6. THE Dental_System SHALL store patient preferences including preferred contact method and appointment reminders
7. THE Dental_System SHALL maintain patient status (active, inactive, archived)

### Requirement 2: Dental History and Medical Background

**User Story:** As a dentist, I want to access comprehensive dental and medical history, so that I can make informed treatment decisions and avoid contraindications.

#### Acceptance Criteria

1. THE Dental_System SHALL store chief complaints with date and description
2. THE Dental_System SHALL store dental history including previous treatments, dental trauma, and orthodontic history
3. THE Dental_System SHALL store medical conditions relevant to dental treatment
4. THE Dental_System SHALL store allergies with severity level and reaction type
5. THE Dental_System SHALL store current medications with dosage and frequency
6. THE Dental_System SHALL flag contraindications for dental procedures based on medical history
7. WHEN medical history is updated, THE Dental_System SHALL timestamp the change and record the updating user

### Requirement 3: Tooth Charting and Dental Anatomy

**User Story:** As a dentist, I want to maintain accurate tooth charts with multiple notation systems, so that I can document dental conditions and communicate with specialists globally.

#### Acceptance Criteria

1. THE Dental_System SHALL support both FDI notation and Universal notation for tooth identification
2. THE Dental_System SHALL track tooth status for each tooth (present, missing, impacted, extracted, congenitally missing)
3. THE Dental_System SHALL record tooth conditions per tooth (caries, fracture, restoration, crown, bridge, implant)
4. THE Dental_System SHALL support tooth surface notation (mesial, distal, occlusal, buccal, lingual, incisal)
5. THE Dental_System SHALL maintain historical tooth status changes with timestamps
6. THE Dental_System SHALL support primary dentition and permanent dentition
7. WHEN a tooth status changes, THE Dental_System SHALL record the date, reason, and provider

### Requirement 4: Periodontal Charting and Assessment

**User Story:** As a dental hygienist, I want to record detailed periodontal measurements, so that I can track gum health and disease progression over time.

#### Acceptance Criteria

1. THE Dental_System SHALL store probing depths for six sites per tooth (mesiobuccal, buccal, distobuccal, mesiolingual, lingual, distolingual)
2. THE Dental_System SHALL record bleeding on probing per site
3. THE Dental_System SHALL record tooth mobility scores (0-3 scale)
4. THE Dental_System SHALL record furcation involvement for multi-rooted teeth
5. THE Dental_System SHALL record gingival recession measurements
6. THE Dental_System SHALL calculate clinical attachment level from probing depth and recession
7. WHEN periodontal charting is completed, THE Dental_System SHALL timestamp the examination and link to the provider

### Requirement 5: Treatment Planning and Procedures

**User Story:** As a dentist, I want to create multi-phase treatment plans with detailed procedures, so that I can present comprehensive treatment options to patients.

#### Acceptance Criteria

1. THE Dental_System SHALL support creation of treatment plans with multiple phases
2. THE Dental_System SHALL associate procedures with specific teeth and surfaces
3. THE Dental_System SHALL store CDT codes and ADA codes for each procedure
4. THE Dental_System SHALL track procedure status (proposed, approved, scheduled, in-progress, completed, cancelled)
5. THE Dental_System SHALL support alternative treatment options for the same condition
6. THE Dental_System SHALL calculate cost estimates per procedure and total treatment plan cost
7. WHEN a treatment plan is created, THE Dental_System SHALL require provider approval before patient presentation
8. THE Dental_System SHALL track treatment plan acceptance or rejection by patient with timestamp

### Requirement 6: Clinical Documentation and SOAP Notes

**User Story:** As a dentist, I want to document clinical visits with structured SOAP notes, so that I can maintain comprehensive clinical records and ensure continuity of care.

#### Acceptance Criteria

1. THE Dental_System SHALL support SOAP note creation for each clinical visit
2. THE Dental_System SHALL store subjective findings (patient complaints and symptoms)
3. THE Dental_System SHALL store objective findings (clinical examination results)
4. THE Dental_System SHALL store assessment (diagnosis and clinical interpretation)
5. THE Dental_System SHALL store plan (treatment recommendations and next steps)
6. THE Dental_System SHALL link SOAP notes to specific appointments and providers
7. WHEN a SOAP note is created, THE Dental_System SHALL timestamp the note and prevent editing after finalization
8. THE Dental_System SHALL support addendum notes for corrections or additional information

### Requirement 7: Procedure Documentation and Execution

**User Story:** As a dentist, I want to document completed procedures with detailed clinical notes, so that I can maintain accurate treatment records and support billing.

#### Acceptance Criteria

1. THE Dental_System SHALL record procedure execution details including date, duration, and provider
2. THE Dental_System SHALL store procedure-specific clinical notes
3. THE Dental_System SHALL record materials used during the procedure
4. THE Dental_System SHALL record anesthesia type and dosage
5. THE Dental_System SHALL support procedure complications and adverse events documentation
6. THE Dental_System SHALL link completed procedures to treatment plans
7. WHEN a procedure is completed, THE Dental_System SHALL update tooth chart status automatically
8. THE Dental_System SHALL require digital signature or authentication for procedure completion

### Requirement 8: Dental Imaging and Diagnostics

**User Story:** As a dentist, I want to store and annotate dental images with tooth mapping, so that I can track diagnostic findings and monitor treatment progress.

#### Acceptance Criteria

1. THE Dental_System SHALL store intraoral X-rays with type classification (periapical, bitewing, occlusal)
2. THE Dental_System SHALL store panoramic X-rays (OPG)
3. THE Dental_System SHALL store CBCT scans with metadata
4. THE Dental_System SHALL store intraoral photographs with tooth mapping
5. THE Dental_System SHALL support image annotations and findings documentation
6. THE Dental_System SHALL link images to specific teeth when applicable
7. WHEN an image is uploaded, THE Dental_System SHALL store capture date, image type, and ordering provider
8. THE Dental_System SHALL support DICOM format for radiographic images

### Requirement 9: AI-Powered Diagnosis Assistance

**User Story:** As a dentist, I want AI-powered analysis of dental images, so that I can improve diagnostic accuracy and catch conditions I might miss.

#### Acceptance Criteria

1. WHEN a dental X-ray is uploaded, THE Dental_System SHALL trigger AI analysis for caries detection
2. THE Dental_System SHALL store AI predictions with confidence scores per tooth
3. THE Dental_System SHALL highlight detected anomalies on images
4. THE Dental_System SHALL allow providers to confirm or reject AI findings
5. THE Dental_System SHALL track AI-assisted diagnoses separately from manual diagnoses
6. THE Dental_System SHALL store AI model version and inference timestamp
7. WHEN a provider overrides an AI prediction, THE Dental_System SHALL record the override for model improvement
8. THE Dental_System SHALL support multiple AI models for different diagnostic tasks

### Requirement 10: Treatment Recommendation Engine

**User Story:** As a dentist, I want AI-generated treatment recommendations based on clinical findings, so that I can consider evidence-based treatment options.

#### Acceptance Criteria

1. WHEN a diagnosis is recorded, THE Dental_System SHALL generate treatment recommendations using AI
2. THE Dental_System SHALL rank treatment options by clinical appropriateness and success probability
3. THE Dental_System SHALL provide evidence-based rationale for each recommendation
4. THE Dental_System SHALL consider patient medical history and contraindications
5. THE Dental_System SHALL estimate treatment duration and cost for each option
6. THE Dental_System SHALL allow providers to accept, modify, or reject AI recommendations
7. WHEN a provider selects a treatment, THE Dental_System SHALL record whether it matched AI recommendation
8. THE Dental_System SHALL learn from treatment outcomes to improve future recommendations

### Requirement 11: Appointment Scheduling and Operatory Management

**User Story:** As a dental receptionist, I want to schedule appointments with operatory assignment, so that I can optimize chair utilization and provider schedules.

#### Acceptance Criteria

1. THE Dental_System SHALL support appointment creation with patient, provider, operatory, and procedure type
2. THE Dental_System SHALL calculate appointment duration based on scheduled procedures
3. THE Dental_System SHALL prevent double-booking of operatories
4. THE Dental_System SHALL support different appointment types (examination, hygiene, treatment, emergency)
5. THE Dental_System SHALL track appointment status (scheduled, confirmed, checked-in, in-progress, completed, cancelled, no-show)
6. THE Dental_System SHALL support recurring appointments for recall scheduling
7. WHEN an appointment is scheduled, THE Dental_System SHALL send confirmation to patient via preferred contact method
8. THE Dental_System SHALL support emergency slot allocation

### Requirement 12: AI-Powered Scheduling Optimization

**User Story:** As a practice manager, I want AI-optimized scheduling recommendations, so that I can maximize chair utilization and minimize patient wait times.

#### Acceptance Criteria

1. THE Dental_System SHALL analyze historical appointment data to predict optimal scheduling patterns
2. THE Dental_System SHALL predict appointment no-show probability per patient
3. THE Dental_System SHALL recommend overbooking strategies based on no-show predictions
4. THE Dental_System SHALL suggest appointment times that minimize provider idle time
5. THE Dental_System SHALL balance emergency slot availability with scheduled appointments
6. WHEN scheduling conflicts arise, THE Dental_System SHALL recommend resolution options
7. THE Dental_System SHALL learn from actual appointment outcomes to improve predictions

### Requirement 13: Prescriptions and Medications

**User Story:** As a dentist, I want to prescribe dental medications with drug interaction checking, so that I can ensure patient safety.

#### Acceptance Criteria

1. THE Dental_System SHALL support prescription creation with medication name, dosage, frequency, and duration
2. THE Dental_System SHALL store dental-specific medications (antibiotics, analgesics, local anesthetics, anti-inflammatories)
3. THE Dental_System SHALL check for drug interactions with patient's current medications
4. THE Dental_System SHALL check for drug allergies before prescription
5. THE Dental_System SHALL support e-prescription integration
6. THE Dental_System SHALL maintain prescription history per patient
7. WHEN a prescription is created, THE Dental_System SHALL require provider authentication
8. THE Dental_System SHALL support prescription templates for common dental procedures

### Requirement 14: Billing and Insurance Claims

**User Story:** As a billing coordinator, I want to generate dental insurance claims with tooth-level billing, so that I can maximize reimbursement and reduce claim rejections.

#### Acceptance Criteria

1. THE Dental_System SHALL generate insurance claims with CDT procedure codes
2. THE Dental_System SHALL support tooth-level billing with surface notation
3. THE Dental_System SHALL track claim status (draft, submitted, pending, approved, rejected, paid)
4. THE Dental_System SHALL store insurance pre-authorization requests and approvals
5. THE Dental_System SHALL calculate patient responsibility based on insurance coverage
6. THE Dental_System SHALL support payment plans for expensive procedures
7. WHEN a procedure is completed, THE Dental_System SHALL automatically generate billable items
8. THE Dental_System SHALL track payments and outstanding balances per patient

### Requirement 15: AI-Powered Insurance Claim Optimization

**User Story:** As a billing coordinator, I want AI-optimized claim submissions, so that I can reduce claim rejections and maximize reimbursement.

#### Acceptance Criteria

1. THE Dental_System SHALL analyze historical claim data to predict rejection probability
2. THE Dental_System SHALL recommend optimal CDT code selection for procedures
3. THE Dental_System SHALL suggest required documentation to support claims
4. THE Dental_System SHALL identify missing information before claim submission
5. WHEN a claim is rejected, THE Dental_System SHALL recommend corrective actions
6. THE Dental_System SHALL learn from successful claims to improve future submissions
7. THE Dental_System SHALL estimate reimbursement amount before claim submission

### Requirement 16: Inventory Management

**User Story:** As a dental assistant, I want to track dental supplies and instruments, so that I can prevent stockouts and manage expiry dates.

#### Acceptance Criteria

1. THE Dental_System SHALL store inventory items with name, category, quantity, and unit
2. THE Dental_System SHALL track inventory usage per procedure
3. THE Dental_System SHALL alert when inventory falls below reorder threshold
4. THE Dental_System SHALL track expiry dates and alert before expiration
5. THE Dental_System SHALL support batch tracking for materials
6. THE Dental_System SHALL track sterilization cycles for instruments
7. WHEN inventory is used, THE Dental_System SHALL automatically decrement quantity
8. THE Dental_System SHALL support vendor management and purchase order tracking

### Requirement 17: Consent Management

**User Story:** As a dentist, I want to manage procedure-specific consent forms, so that I can ensure informed consent and legal compliance.

#### Acceptance Criteria

1. THE Dental_System SHALL store consent forms with procedure type and content
2. THE Dental_System SHALL support digital consent capture with patient signature
3. THE Dental_System SHALL link consent forms to specific procedures
4. THE Dental_System SHALL require consent before high-risk procedures
5. THE Dental_System SHALL store consent timestamp and witness information
6. THE Dental_System SHALL support consent templates per procedure type
7. WHEN consent is obtained, THE Dental_System SHALL mark the procedure as authorized

### Requirement 18: Referrals to Specialists

**User Story:** As a general dentist, I want to refer patients to specialists with comprehensive clinical information, so that specialists can provide informed care.

#### Acceptance Criteria

1. THE Dental_System SHALL support referral creation with specialist type (endodontist, periodontist, oral surgeon, orthodontist)
2. THE Dental_System SHALL include relevant clinical information in referrals
3. THE Dental_System SHALL attach diagnostic images to referrals
4. THE Dental_System SHALL track referral status (sent, acknowledged, completed)
5. THE Dental_System SHALL support referral responses from specialists
6. WHEN a referral is created, THE Dental_System SHALL notify the specialist
7. THE Dental_System SHALL maintain referral history per patient

### Requirement 19: Automated Clinical Note Generation

**User Story:** As a dentist, I want AI-generated clinical notes from voice dictation, so that I can reduce documentation time and focus on patient care.

#### Acceptance Criteria

1. WHEN a provider dictates clinical findings, THE Dental_System SHALL transcribe speech to text
2. THE Dental_System SHALL structure transcribed text into SOAP note format
3. THE Dental_System SHALL extract tooth numbers and conditions from dictation
4. THE Dental_System SHALL identify procedure codes from clinical descriptions
5. THE Dental_System SHALL allow provider review and editing before finalization
6. THE Dental_System SHALL maintain original audio recording for reference
7. WHEN clinical notes are generated, THE Dental_System SHALL tag them as AI-assisted

### Requirement 20: Risk Assessment and Predictive Analytics

**User Story:** As a dentist, I want AI-powered risk assessment for periodontal disease progression, so that I can implement preventive interventions.

#### Acceptance Criteria

1. THE Dental_System SHALL analyze periodontal charting trends to predict disease progression
2. THE Dental_System SHALL calculate risk scores for caries development per tooth
3. THE Dental_System SHALL identify patients at high risk for treatment complications
4. THE Dental_System SHALL predict treatment success probability based on patient factors
5. THE Dental_System SHALL recommend preventive interventions based on risk assessment
6. WHEN risk scores are calculated, THE Dental_System SHALL display confidence intervals
7. THE Dental_System SHALL update risk assessments as new clinical data is recorded

### Requirement 21: Patient Communication Automation

**User Story:** As a dental receptionist, I want automated patient communication for recalls and post-op instructions, so that I can improve patient engagement and reduce manual work.

#### Acceptance Criteria

1. THE Dental_System SHALL send automated recall reminders based on patient recall schedule
2. THE Dental_System SHALL send appointment reminders via SMS, email, or phone based on patient preference
3. THE Dental_System SHALL send post-operative care instructions after procedures
4. THE Dental_System SHALL send prescription pickup reminders
5. THE Dental_System SHALL support two-way communication for appointment confirmation
6. WHEN a patient responds to automated messages, THE Dental_System SHALL update appointment status
7. THE Dental_System SHALL track communication delivery and engagement metrics

### Requirement 22: Audit Trail and Compliance

**User Story:** As a compliance officer, I want comprehensive audit trails for all clinical data changes, so that I can ensure regulatory compliance and investigate discrepancies.

#### Acceptance Criteria

1. THE Dental_System SHALL log all create, update, and delete operations on clinical data
2. THE Dental_System SHALL record user identity, timestamp, and changed fields for each audit entry
3. THE Dental_System SHALL store previous values for updated fields
4. THE Dental_System SHALL prevent deletion of audit logs
5. THE Dental_System SHALL support audit log querying by date range, user, and entity type
6. THE Dental_System SHALL flag suspicious activities (bulk deletions, after-hours access)
7. WHEN clinical data is accessed, THE Dental_System SHALL log the access event

### Requirement 23: Multi-Tenant Isolation and Configuration

**User Story:** As a platform administrator, I want tenant-specific configuration and data isolation, so that I can support multiple dental practices securely.

#### Acceptance Criteria

1. THE Dental_System SHALL isolate all clinical data by tenantId
2. THE Dental_System SHALL prevent cross-tenant data access
3. THE Dental_System SHALL support tenant-specific configuration (working hours, operatory count, pricing)
4. THE Dental_System SHALL integrate with Management_Database for tenant authentication
5. THE Dental_System SHALL support both shared database and isolated database deployment models
6. WHEN a tenant is created, THE Dental_System SHALL initialize default configuration
7. THE Dental_System SHALL support tenant-specific procedure code customization

### Requirement 24: AI Model Training and Feedback Loops

**User Story:** As a data scientist, I want structured clinical data with AI predictions and outcomes, so that I can train and improve machine learning models.

#### Acceptance Criteria

1. THE Dental_System SHALL store AI predictions alongside actual clinical outcomes
2. THE Dental_System SHALL track provider feedback on AI recommendations (accepted, rejected, modified)
3. THE Dental_System SHALL store feature vectors used for AI inference
4. THE Dental_System SHALL support data export for model training
5. THE Dental_System SHALL version AI models and track which model generated each prediction
6. WHEN a treatment outcome is recorded, THE Dental_System SHALL link it to original AI prediction for feedback
7. THE Dental_System SHALL anonymize patient data for model training while preserving clinical relationships

### Requirement 25: Semantic Search and Similar Case Retrieval

**User Story:** As a dentist, I want to search for similar past cases, so that I can learn from previous treatments and outcomes.

#### Acceptance Criteria

1. THE Dental_System SHALL store embeddings for clinical notes and diagnoses
2. THE Dental_System SHALL support semantic search across clinical documentation
3. THE Dental_System SHALL retrieve similar cases based on diagnosis, tooth location, and patient factors
4. THE Dental_System SHALL rank similar cases by relevance score
5. THE Dental_System SHALL display treatment approaches and outcomes for similar cases
6. WHEN a new diagnosis is made, THE Dental_System SHALL automatically suggest similar cases
7. THE Dental_System SHALL respect tenant boundaries in case retrieval

### Requirement 26: Data Retention and Archival

**User Story:** As a compliance officer, I want automated data retention policies, so that I can comply with regulatory requirements in India and the US.

#### Acceptance Criteria

1. THE Dental_System SHALL support configurable data retention periods per data type
2. THE Dental_System SHALL archive inactive patient records after retention period
3. THE Dental_System SHALL prevent deletion of clinical data before minimum retention period
4. THE Dental_System SHALL support legal hold for records under investigation
5. THE Dental_System SHALL maintain audit logs for archived data access
6. WHEN data is archived, THE Dental_System SHALL maintain referential integrity
7. THE Dental_System SHALL support data restoration from archives

### Requirement 27: Integration with Management Database

**User Story:** As a platform developer, I want seamless integration with the existing management database, so that I can leverage centralized authentication and tenant management.

#### Acceptance Criteria

1. THE Dental_System SHALL reference AuthIdentity from Management_Database for user authentication
2. THE Dental_System SHALL reference Tenant from Management_Database for tenant configuration
3. THE Dental_System SHALL synchronize user roles and permissions with Management_Database
4. THE Dental_System SHALL support single sign-on across platform applications
5. WHEN a tenant is created in Management_Database, THE Dental_System SHALL initialize dental-specific configuration
6. THE Dental_System SHALL report usage metrics to Management_Database for billing
7. THE Dental_System SHALL respect tenant subscription limits from Management_Database

### Requirement 28: Performance Optimization for OLTP and OLAP

**User Story:** As a database administrator, I want optimized database schema for both clinical operations and analytics, so that I can support real-time clinical workflows and AI model training.

#### Acceptance Criteria

1. THE Dental_System SHALL index frequently queried fields (tenantId, patientId, appointmentDate)
2. THE Dental_System SHALL partition large tables by tenant for isolated database deployments
3. THE Dental_System SHALL support read replicas for analytics queries
4. THE Dental_System SHALL use JSON fields for flexible AI metadata without schema changes
5. THE Dental_System SHALL optimize tooth chart queries for single-patient retrieval
6. WHEN analytics queries run, THE Dental_System SHALL not impact clinical operation performance
7. THE Dental_System SHALL support materialized views for common analytics queries

### Requirement 29: HIPAA and DCI Compliance

**User Story:** As a compliance officer, I want the system to enforce HIPAA and Dental Council of India requirements, so that I can ensure regulatory compliance.

#### Acceptance Criteria

1. THE Dental_System SHALL encrypt sensitive patient data at rest
2. THE Dental_System SHALL encrypt data in transit using TLS
3. THE Dental_System SHALL support role-based access control for clinical data
4. THE Dental_System SHALL log all access to protected health information
5. THE Dental_System SHALL support patient consent for data sharing
6. THE Dental_System SHALL provide patient access to their own records
7. WHEN a data breach is detected, THE Dental_System SHALL generate breach notification reports

### Requirement 30: Parsing and Serialization of Clinical Data

**User Story:** As a system integrator, I want reliable parsing and serialization of clinical data, so that I can exchange information with external systems.

#### Acceptance Criteria

1. WHEN clinical data is exported, THE Dental_System SHALL serialize it to JSON format
2. WHEN clinical data is imported, THE Dental_System SHALL parse JSON and validate against schema
3. THE Dental_System SHALL support HL7 FHIR format for interoperability
4. THE Dental_System SHALL validate imported data for completeness and correctness
5. FOR ALL valid clinical data objects, serializing then deserializing SHALL produce equivalent objects
6. THE Dental_System SHALL handle parsing errors gracefully with descriptive error messages
7. WHEN data format versions change, THE Dental_System SHALL support backward compatibility
