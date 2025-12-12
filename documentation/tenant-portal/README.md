# Tenant Portal - Design Documentation

## Overview

The Tenant Portal is the primary healthcare management system for healthcare organizations (hospitals, clinics, practices). It provides comprehensive clinical, operational, and administrative functionality for healthcare staff including doctors, nurses, administrators, and support staff.

## Architecture

### System Architecture
- **Framework**: Next.js 16.0.8 with React 19.2.1
- **Language**: TypeScript 5.x
- **Database**: PostgreSQL with Prisma ORM 5.22.0
- **Authentication**: NextAuth.js 4.24.13
- **UI Framework**: Tailwind CSS 4.x with shadcn/ui components
- **Testing**: Vitest 4.0.15

### Deployment Model
- **Port**: 3001 (development)
- **Environment**: Multi-tenant aware
- **Database**: Shared or isolated per tenant configuration
- **Access Pattern**: Subdomain-based tenant routing

## Multi-Tenant Architecture

### Tenant Configuration
```prisma
model TenantConfig {
  id                   String   @id @default(cuid())
  tenantId             String   @unique
  tenantName           String
  deploymentModel      String   @default("shared") // shared, isolated
  databaseConnectionString String? // For isolated deployments (encrypted)
  superAdminApiUrl     String
  superAdminApiKey     String   // Encrypted
  timezone             String   @default("UTC")
  workingHoursStart    String   @default("09:00")
  workingHoursEnd      String   @default("17:00")
  appointmentDuration  Int      @default(30)
  cachedLicenses       Json?    // LicenseType[]
  cachedIntegrations   Json?    // IntegrationConfig[]
}
```

### Authentication Flow
```typescript
// Subdomain-based tenant resolution
function getTenantFromHost(host: string | null): string | null {
  if (!host) return null
  const parts = host.split('.')
  if (parts.length < 2) return null
  const subdomain = parts[0]
  return subdomain
}

// Multi-database authentication
async function authorize(credentials, req) {
  const subdomain = getTenantFromHost(req?.headers?.host)
  const tenantId = await getTenantIdBySubdomain(subdomain)
  const tenantConfig = await getTenantConfig(tenantId)
  const prisma = createDatabaseClient(tenantConfig)
  // Authenticate user against tenant-specific database
}
```

## Database Schema

### Core Models

#### User Management
```prisma
model User {
  id        String   @id @default(cuid())
  tenantId  String   // References tenant in Super Admin DB
  patientId String?  @unique // If role is 'patient', links to Patient record
  email     String   @unique
  password  String
  firstName String
  lastName  String
  role      String   // admin, doctor, nurse, receptionist, patient, surgeon
  phone     String
  avatar    String?
  isActive  Boolean  @default(true)
}
```

#### Patient Management
```prisma
model Patient {
  id                           String   @id @default(cuid())
  tenantId                     String
  mrn                          String   @unique // Medical Record Number
  firstName                    String
  lastName                     String
  dateOfBirth                  DateTime
  gender                       String
  email                        String
  phone                        String
  address                      String
  emergencyContactName         String
  emergencyContactRelationship String
  emergencyContactPhone        String
  insuranceProvider            String?
  insurancePolicyNumber        String?
  bloodType                    String?
  allergies                    String[] @default([])
  familyHistory                Json?
  // Extensive patient data fields...
}
```

### Clinical Modules

#### 1. Appointment Management
```prisma
model Appointment {
  id                String    @id @default(cuid())
  tenantId          String
  patientId         String
  doctorId          String
  appointmentDate   DateTime
  duration          Int
  type              String    // in-person, telehealth, follow-up
  status            String    // scheduled, confirmed, completed, cancelled
  reasonForVisit    String    @db.Text
  notes             String?   @db.Text
  roomNumber        String?
  reminderSent      Boolean   @default(false)
  checkInTime       DateTime?
  checkOutTime      DateTime?
}
```

#### 2. Medical Records
```prisma
model MedicalRecord {
  id             String   @id @default(cuid())
  patientId      String
  doctorId       String
  visitDate      DateTime
  chiefComplaint String   @db.Text
  symptoms       String   @db.Text
  diagnosis      String   @db.Text
  prescription   String   @db.Text
  notes          String   @db.Text
}
```

#### 3. Laboratory Management
```prisma
model LabOrder {
  id             String    @id @default(cuid())
  patientId      String
  doctorId       String
  testCode       String
  testName       String
  status         String    // ordered, collected, in-progress, completed
  priority       String    // routine, urgent, stat
  orderDate      DateTime
  collectionDate DateTime?
  resultDate     DateTime?
  result         String?   @db.Text
  notes          String?   @db.Text
}
```

#### 4. Inpatient Management
```prisma
model Admission {
  id                     String    @id @default(cuid())
  tenantId               String
  patientId              String
  doctorId               String
  bedId                  String?
  admissionDate          DateTime
  dischargeDate          DateTime?
  status                 String    // admitted, in-treatment, discharged
  admissionType          String    // emergency, planned, transfer
  diagnosis              String    @db.Text
  treatmentPlan          String    @db.Text
  estimatedDischargeDate DateTime?
}

model Ward {
  id               String   @id @default(cuid())
  tenantId         String
  name             String
  type             String   // general, icu, emergency, maternity
  floor            Int
  capacity         Int
  occupiedBeds     Int      @default(0)
  nurseInCharge    String
}

model Bed {
  id                 String    @id @default(cuid())
  tenantId           String
  wardId             String
  bedNumber          String
  status             String    // available, occupied, maintenance
  features           String[]  @default([])
  dailyRate          Float
  isIsolation        Boolean   @default(false)
}
```

#### 5. Surgery Management
```prisma
model Surgery {
  id                 String    @id @default(cuid())
  tenantId           String
  patientId          String
  surgeonId          String
  operationTheaterId String?
  surgeryType        String    // elective, emergency, urgent
  procedure          String
  scheduledDate      DateTime
  status             String    // scheduled, in-progress, completed
  estimatedDuration  Int
  anesthesiaType     String?
  preOpNotes         String?   @db.Text
  postOpNotes        String?   @db.Text
}

model OperationTheater {
  id             String   @id @default(cuid())
  tenantId       String
  name           String
  location       String
  status         String   // available, occupied, maintenance
  equipment      String[] @default([])
  specialization String?
}
```

## API Architecture

### Endpoint Structure

#### Patient Management
- `GET /api/patients` - List patients with filtering and pagination
- `POST /api/patients` - Create new patient
- `GET /api/patients/[id]` - Get patient details
- `PUT /api/patients/[id]` - Update patient information
- `DELETE /api/patients/[id]` - Soft delete patient

#### Appointment Management
- `GET /api/appointments` - List appointments
- `POST /api/appointments` - Schedule new appointment
- `PUT /api/appointments/[id]` - Update appointment
- `DELETE /api/appointments/[id]` - Cancel appointment
- `POST /api/appointments/[id]/check-in` - Patient check-in
- `POST /api/appointments/[id]/check-out` - Patient check-out

#### Clinical Records
- `GET /api/clinical/records` - Get medical records
- `POST /api/clinical/records` - Create medical record
- `GET /api/clinical/plans` - Get treatment plans
- `POST /api/clinical/plans` - Create treatment plan

#### Laboratory
- `GET /api/laboratory/orders` - List lab orders
- `POST /api/laboratory/orders` - Create lab order
- `GET /api/laboratory/results` - Get lab results
- `POST /api/laboratory/results` - Submit lab results

#### Inpatient Management
- `GET /api/inpatient/admissions` - List admissions
- `POST /api/inpatient/admissions` - Create admission
- `GET /api/inpatient/beds` - List available beds
- `POST /api/inpatient/beds/assign` - Assign bed to patient

#### Surgery Management
- `GET /api/surgeries` - List surgeries
- `POST /api/surgeries` - Schedule surgery
- `GET /api/operation-theaters` - List operation theaters
- `POST /api/operation-theaters/[id]/schedule` - Schedule OT

## Component Architecture

### Layout Structure
```
TenantPortalLayout
├── Header
│   ├── Tenant Branding
│   ├── User Profile
│   └── Notifications
├── Sidebar Navigation
│   ├── Dashboard
│   ├── Patients
│   ├── Appointments
│   ├── Clinical Records
│   ├── Laboratory
│   ├── Inpatient
│   ├── Surgery
│   ├── Pharmacy
│   ├── Staff Management
│   └── Reports
└── Main Content Area
    └── Module-specific Interfaces
```

### Key Component Categories

#### 1. Patient Management Components
- **PatientRegistrationForm**: Comprehensive patient intake
- **PatientSearchAndFilter**: Advanced patient search
- **PatientProfileView**: Complete patient information display
- **PatientVitalSigns**: Vital signs tracking and display

#### 2. Clinical Workflow Components
- **AppointmentScheduler**: Calendar-based appointment scheduling
- **MedicalRecordForm**: Clinical documentation interface
- **PrescriptionManager**: Medication prescription and management
- **LabOrderInterface**: Laboratory test ordering system

#### 3. Inpatient Management Components
- **AdmissionWorkflow**: Patient admission process
- **BedManagement**: Bed allocation and tracking
- **WardDashboard**: Ward-level patient monitoring
- **DischargeProcess**: Patient discharge workflow

#### 4. Surgery Management Components
- **SurgeryScheduler**: Operating theater scheduling
- **PreOpChecklist**: Pre-operative assessment
- **SurgicalTeamAssignment**: Team member assignment
- **PostOpCare**: Post-operative care tracking

## AI Integration

### Clinical Decision Support
```prisma
model ClinicalDecision {
  id                  String    @id @default(cuid())
  tenantId            String
  agentType           String
  agentVersion        String
  modelVersion        String?
  patientId           String
  recommendation      Json
  confidenceScore     Float?
  rationale           Json?
  riskLevel           String?
  clinicianId         String?
  decision            String    // accepted, modified, rejected
  overrideReason      String?   @db.Text
}
```

### AI-Powered Features
- **Symptom Analysis**: AI-driven symptom assessment
- **Schedule Optimization**: Intelligent appointment scheduling
- **Bed Allocation**: AI-optimized bed assignment
- **Triage Assistance**: Automated triage scoring
- **Discharge Planning**: AI-assisted discharge timing

## Integration Management

### Integration Framework
```prisma
model Integration {
  id              String    @id @default(cuid())
  tenantId        String
  name            String
  provider        String
  category        String    // communication, ai-model, external-system
  status          String    @default("inactive")
  isPrimary       Boolean   @default(false)
  config          Json
  healthStatus    String?
  lastHealthCheck DateTime?
  usageStats      Json?
}
```

### Supported Integration Categories
- **Communication**: SMS, Email, Voice calling
- **AI Models**: Clinical decision support, NLP processing
- **External Systems**: EHR integration, Insurance verification
- **Payment Processing**: Billing and payment gateways
- **Telehealth**: Video conferencing platforms

## Security & Compliance

### Authentication & Authorization
- **Role-Based Access Control**: Granular permission system
- **Multi-Factor Authentication**: Enhanced security for sensitive operations
- **Session Management**: Secure session handling with timeout
- **API Security**: JWT-based API authentication

### HIPAA Compliance
- **Data Encryption**: End-to-end encryption for PHI
- **Audit Logging**: Comprehensive access and modification logs
- **Access Controls**: Strict data access controls
- **Data Retention**: Compliant data retention policies

### Data Security
- **Database Encryption**: Encrypted data at rest
- **Secure Communication**: TLS encryption for all communications
- **Backup Security**: Encrypted backup storage
- **Incident Response**: Security incident handling procedures

## Performance & Scalability

### Database Optimization
- **Query Optimization**: Efficient database queries
- **Indexing Strategy**: Comprehensive database indexing
- **Connection Pooling**: Optimized database connections
- **Caching**: Strategic caching for frequently accessed data

### Scalability Considerations
- **Horizontal Scaling**: Multi-instance deployment support
- **Load Balancing**: Request distribution across instances
- **Database Sharding**: Tenant-based data partitioning
- **CDN Integration**: Static asset optimization

## Monitoring & Analytics

### Clinical Metrics
- **Patient Flow**: Patient journey tracking
- **Appointment Efficiency**: Scheduling and utilization metrics
- **Clinical Outcomes**: Treatment effectiveness tracking
- **Resource Utilization**: Bed, OR, and staff utilization

### Operational Metrics
- **System Performance**: Response times and uptime
- **User Activity**: Staff productivity metrics
- **Integration Health**: Third-party service monitoring
- **Error Tracking**: System error monitoring and alerting

## Development Guidelines

### Code Organization
```
tenant-portal/
├── app/                    # Next.js app directory
│   ├── api/               # API routes
│   ├── dashboard/         # Dashboard pages
│   ├── patients/          # Patient management
│   ├── appointments/      # Appointment scheduling
│   ├── clinical/          # Clinical workflows
│   ├── inpatient/         # Inpatient management
│   ├── surgery/           # Surgery management
│   └── laboratory/        # Lab management
├── components/           # React components
│   ├── patients/         # Patient-specific components
│   ├── appointments/     # Appointment components
│   ├── clinical/         # Clinical workflow components
│   └── ui/              # Reusable UI components
├── lib/                 # Utility libraries
│   ├── services/        # Business logic services
│   ├── db-client.ts     # Multi-tenant database client
│   └── validations/     # Input validation schemas
└── prisma/             # Shared database schema
```

### Testing Strategy
- **Unit Tests**: Component and service testing
- **Integration Tests**: API endpoint testing
- **Clinical Workflow Tests**: End-to-end clinical process testing
- **Performance Tests**: Load and stress testing

### Deployment
- **Multi-Tenant Deployment**: Subdomain-based routing
- **Database Migration**: Tenant-aware schema updates
- **Health Checks**: Comprehensive health monitoring
- **Rollback Strategy**: Safe deployment rollback procedures