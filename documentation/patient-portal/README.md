# Patient Portal - Design Documentation

## Overview

The Patient Portal is a patient-facing web application that provides secure access to personal health information, appointment scheduling, communication with healthcare providers, and self-service healthcare management tools. It's designed with a focus on user experience, accessibility, and patient empowerment.

## Architecture

### System Architecture
- **Framework**: Next.js 16.0.0 with React 19.2.0
- **Language**: TypeScript 5.x
- **Database**: PostgreSQL with Prisma ORM 5.22.0 (shared schema with Tenant Portal)
- **Authentication**: NextAuth.js 5.0.0-beta.30
- **UI Framework**: Tailwind CSS 4.x with shadcn/ui components
- **Testing**: Vitest 4.0.15 with fast-check for property-based testing
- **Telehealth**: Daily.co integration for video consultations

### Deployment Model
- **Port**: 3002 (development)
- **Environment**: Multi-tenant aware (patient-specific access)
- **Database**: Shared tenant-patient database
- **Access Pattern**: Tenant-aware patient authentication
- **Session Security**: 15-minute session timeout for enhanced security

## Patient-Centric Architecture

### Authentication Flow
```typescript
// Patient-specific authentication
export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    CredentialsProvider({
      async authorize(credentials) {
        // Determine tenant ID from subdomain or explicit tenantId
        let tenantId = credentials.tenantId as string
        
        if (!tenantId && credentials.subdomain) {
          tenantId = credentials.subdomain as string
        }

        // Get database client for the tenant
        const db = await getDbClientForTenant(tenantId)

        // Find user with role 'patient'
        const user = await db.user.findUnique({
          where: { email: credentials.email as string },
          include: { patient: true }
        })

        // Verify user is a patient
        if (user.role !== 'patient') {
          throw new Error('Access denied: Patient portal access only')
        }

        // Verify user belongs to the correct tenant
        if (user.tenantId !== tenantId) {
          throw new Error('Access denied: Invalid tenant')
        }
      }
    })
  ],
  session: {
    strategy: 'jwt',
    maxAge: 15 * 60, // 15 minutes for security
  }
})
```

### Database Client Management
```typescript
// Multi-tenant database client for patients
export async function getDbClientForTenant(tenantId: string): Promise<PrismaClient> {
  const tenantConfig = await TenantConfigService.getConfig(tenantId)
  
  return new PrismaClient({
    datasources: {
      db: {
        url: tenantConfig.databaseUrl || process.env.DATABASE_URL,
      },
    },
    // Custom Prisma client output for patient portal
    output: "../node_modules/.prisma/client-tenant-patient"
  })
}
```

## Database Schema (Shared with Tenant Portal)

### Patient-Centric Models

#### Patient Profile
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
  city                         String?
  state                        String?
  country                      String?
  zipCode                      String?
  emergencyContactName         String
  emergencyContactRelationship String
  emergencyContactPhone        String
  insuranceProvider            String?
  insurancePolicyNumber        String?
  insuranceGroupNumber         String?
  bloodType                    String?
  allergies                    String[] @default([])
  familyHistory                Json?
  primaryLanguage              String?
  photoUrl                     String?
  advanceDirectives            String? @db.Text
  preferredCommunicationMethod String?
  communicationChannel         String?
  
  // Relations for patient portal access
  user                User?               // Patient's user account
  conditions          Condition[]
  insurancePolicies   InsurancePolicy[]
  consents            Consent[]
  documents           PatientDocument[]
  appointments        Appointment[]
  medicalRecords      MedicalRecord[]
  labOrders           LabOrder[]
  prescriptionOrders  PrescriptionOrder[]
  messages            Message[]
  surveyResponses     SurveyResponse[]
  lifestyle           PatientLifestyle?
  socialDeterminants  SocialDeterminant?
  aiInsights          AIInsight[]
  careGaps            CareGap[]
  journeyStages       PatientJourney[]
  symptomLogs         SymptomLog[]
  reminders           Reminder[]
  vitalSigns          VitalSign[]
}
```

#### Patient Lifestyle Tracking
```prisma
model PatientLifestyle {
  id                 String   @id @default(cuid())
  patientId          String   @unique
  dietaryHabits      String?  @db.Text
  exerciseFrequency  String?
  sleepDuration      String?
  smokingStatus      String?
  alcoholConsumption String?
  stressLevel        String?
  updatedAt          DateTime @updatedAt
}

model LifestyleHistory {
  id                 String   @id @default(cuid())
  tenantId           String
  patientId          String
  recordedAt         DateTime @default(now())
  dietaryHabits      String?
  exerciseFrequency  String?
  sleepDuration      String?
  smokingStatus      String?
  alcoholConsumption String?
  stressLevel        String?
  notes              String?  @db.Text
  recordedBy         String
}
```

#### Health Monitoring
```prisma
model VitalSign {
  id                     String   @id @default(cuid())
  tenantId               String
  patientId              String
  recordedAt             DateTime @default(now())
  bloodPressureSystolic  Int?
  bloodPressureDiastolic Int?
  heartRate              Int?
  temperature            Float?
  weight                 Float?
  height                 Float?
  bmi                    Float?
  oxygenSaturation       Int?
  painLevel              Int?
  respiratoryRate        Int?
  recordedBy             String
  recordedByName         String?
  notes                  String?  @db.Text
}

model SymptomLog {
  id        String   @id @default(cuid())
  tenantId  String
  patientId String
  symptom   String
  severity  Int      // 1-10 scale
  onset     DateTime
  duration  String?
  triggers  String?
  notes     String?  @db.Text
  status    String   @default("active")
  loggedAt  DateTime @default(now())
}
```

#### Care Management
```prisma
model CareGap {
  id          String    @id @default(cuid())
  patientId   String
  title       String
  description String?   @db.Text
  status      String    // open, closed, addressed
  dueDate     DateTime?
  closedAt    DateTime?
  createdAt   DateTime  @default(now())
}

model Reminder {
  id          String   @id @default(cuid())
  patientId   String
  title       String
  description String?  @db.Text
  type        String   // medication, appointment, lifestyle
  priority    String   @default("medium")
  channel     String   @default("in-app")
  recurrence  String?  // daily, weekly, monthly
  dueDate     DateTime
  status      String   // pending, completed, dismissed
}

model AIInsight {
  id              String   @id @default(cuid())
  patientId       String
  type            String   // risk-assessment, care-recommendation, lifestyle-tip
  title           String
  description     String   @db.Text
  confidenceScore Float?
  agentVersion    String?
  modelVersion    String?
  status          String   @default("active")
  generatedAt     DateTime @default(now())
  isDismissed     Boolean  @default(false)
}
```

## Patient Portal Features

### 1. Health Dashboard
- **Personal Health Summary**: Overview of current health status
- **Vital Signs Tracking**: Interactive charts and trends
- **Medication Management**: Current prescriptions and schedules
- **Upcoming Appointments**: Calendar view of scheduled visits
- **Care Gaps**: Preventive care recommendations
- **AI Health Insights**: Personalized health recommendations

### 2. Appointment Management
- **Online Scheduling**: Self-service appointment booking
- **Appointment History**: Past and upcoming appointments
- **Cancellation/Rescheduling**: Easy appointment modifications
- **Pre-visit Preparation**: Forms and instructions
- **Telehealth Integration**: Video consultation access
- **Appointment Reminders**: Automated notification system

### 3. Medical Records Access
- **Visit Summaries**: Detailed visit reports
- **Lab Results**: Test results with explanations
- **Imaging Reports**: Radiology and diagnostic imaging
- **Prescription History**: Medication records
- **Immunization Records**: Vaccination history
- **Discharge Summaries**: Hospital stay summaries

### 4. Communication Hub
- **Secure Messaging**: HIPAA-compliant provider communication
- **Care Team Directory**: Contact information for healthcare team
- **Educational Resources**: Personalized health education
- **Survey Participation**: Feedback and assessment surveys
- **Notification Center**: Important health alerts

### 5. Health Tracking Tools
- **Symptom Logger**: Daily symptom tracking
- **Vital Signs Entry**: Self-reported measurements
- **Lifestyle Tracking**: Diet, exercise, sleep monitoring
- **Medication Adherence**: Prescription compliance tracking
- **Goal Setting**: Personal health goals and progress

## Component Architecture

### Layout Structure
```
PatientPortalLayout
├── Header
│   ├── Patient Name & Photo
│   ├── Health Status Indicator
│   └── Notifications Badge
├── Navigation
│   ├── Dashboard
│   ├── Appointments
│   ├── Medical Records
│   ├── Messages
│   ├── Health Tracking
│   └── Profile Settings
└── Main Content Area
    └── Feature-specific Interfaces
```

### Key Component Categories

#### 1. Dashboard Components
- **HealthSummaryCard**: Overall health status display
- **VitalSignsChart**: Interactive vital signs visualization
- **UpcomingAppointments**: Next appointments widget
- **MedicationReminders**: Current medication schedule
- **CareGapAlerts**: Preventive care notifications
- **AIInsightsPanel**: Personalized health recommendations

#### 2. Appointment Components
- **AppointmentScheduler**: Patient-friendly booking interface
- **AvailabilityCalendar**: Provider availability display
- **AppointmentCard**: Individual appointment details
- **TelehealthLauncher**: Video consultation interface
- **PreVisitForms**: Digital intake forms
- **AppointmentHistory**: Past appointments timeline

#### 3. Medical Records Components
- **RecordViewer**: Medical record display interface
- **LabResultsPanel**: Test results with trend analysis
- **ImagingViewer**: Medical imaging display
- **PrescriptionList**: Medication history and details
- **DownloadCenter**: Record download and sharing

#### 4. Communication Components
- **SecureMessaging**: HIPAA-compliant messaging interface
- **MessageThread**: Conversation history display
- **CareTeamDirectory**: Provider contact information
- **NotificationCenter**: Alert and reminder management
- **SurveyInterface**: Patient feedback collection

#### 5. Health Tracking Components
- **SymptomLogger**: Daily symptom entry interface
- **VitalSignsEntry**: Self-measurement input forms
- **LifestyleTracker**: Diet, exercise, sleep logging
- **MedicationTracker**: Adherence monitoring
- **ProgressCharts**: Health trend visualization

## Telehealth Integration

### Daily.co Integration
```typescript
// Telehealth session management
import { DailyProvider, useDaily } from '@daily-co/daily-react'

export function TelehealthSession({ appointmentId }: { appointmentId: string }) {
  const daily = useDaily()
  
  useEffect(() => {
    // Initialize Daily.co room for telehealth session
    const initializeRoom = async () => {
      const session = await fetch(`/api/telehealth/${appointmentId}`)
      const { roomUrl } = await session.json()
      
      await daily?.join({ url: roomUrl })
    }
    
    initializeRoom()
  }, [appointmentId, daily])

  return (
    <div className="telehealth-container">
      <DailyVideo />
      <TelehealthControls />
    </div>
  )
}
```

### Telehealth Features
- **Video Consultations**: High-quality video calls with providers
- **Screen Sharing**: Document and image sharing during calls
- **Chat Integration**: Text messaging during video sessions
- **Recording Capability**: Session recording for medical records
- **Waiting Room**: Virtual waiting room experience
- **Technical Support**: Built-in troubleshooting tools

## Security & Privacy

### Patient Data Protection
- **HIPAA Compliance**: Full HIPAA compliance for PHI handling
- **Data Encryption**: End-to-end encryption for all patient data
- **Access Logging**: Comprehensive audit trails for data access
- **Consent Management**: Granular consent tracking and management
- **Data Minimization**: Only necessary data collection and display

### Authentication Security
- **Multi-Factor Authentication**: Optional MFA for enhanced security
- **Session Management**: Short session timeouts (15 minutes)
- **Password Security**: Strong password requirements
- **Account Lockout**: Brute force protection
- **Secure Password Reset**: Multi-step password recovery

### Communication Security
- **Encrypted Messaging**: End-to-end encrypted patient-provider communication
- **Secure File Sharing**: Encrypted document transmission
- **Audit Trails**: Complete communication logging
- **Message Retention**: Compliant message retention policies

## Accessibility & User Experience

### Accessibility Features
- **WCAG 2.1 AA Compliance**: Full accessibility standard compliance
- **Screen Reader Support**: Comprehensive screen reader compatibility
- **Keyboard Navigation**: Full keyboard accessibility
- **High Contrast Mode**: Visual accessibility options
- **Font Size Controls**: Adjustable text sizing
- **Language Support**: Multi-language interface support

### User Experience Design
- **Mobile-First Design**: Responsive design for all devices
- **Intuitive Navigation**: Simple, clear navigation structure
- **Progressive Disclosure**: Information revealed as needed
- **Error Prevention**: Proactive error prevention and clear messaging
- **Loading States**: Clear feedback during data loading
- **Offline Capability**: Limited offline functionality for critical features

## Performance & Optimization

### Frontend Optimization
- **Code Splitting**: Lazy loading of components and routes
- **Image Optimization**: Automatic image compression and sizing
- **Caching Strategy**: Intelligent caching for frequently accessed data
- **Bundle Optimization**: Minimized JavaScript bundle sizes
- **CDN Integration**: Static asset delivery optimization

### Data Loading Optimization
- **SWR Integration**: Efficient data fetching and caching
- **Pagination**: Efficient large dataset handling
- **Prefetching**: Predictive data loading
- **Compression**: Response compression for faster loading
- **Database Optimization**: Efficient queries and indexing

## Integration Points

### Healthcare Provider Integration
- **EHR Synchronization**: Real-time data sync with provider systems
- **Lab Integration**: Direct lab result delivery
- **Pharmacy Integration**: Prescription management and refill requests
- **Insurance Verification**: Real-time insurance status checking
- **Appointment Sync**: Bi-directional appointment synchronization

### Third-Party Services
- **Payment Processing**: Secure payment handling for bills
- **Notification Services**: SMS, email, and push notifications
- **Analytics Integration**: Patient engagement analytics
- **Support Systems**: Integrated help desk and support
- **Wearable Device Integration**: Health data from fitness trackers

## Monitoring & Analytics

### Patient Engagement Metrics
- **Portal Usage**: Login frequency and session duration
- **Feature Adoption**: Usage patterns across portal features
- **Appointment Scheduling**: Online booking vs. phone scheduling rates
- **Message Response Times**: Patient-provider communication efficiency
- **Health Goal Completion**: Patient adherence to health goals

### Technical Metrics
- **Performance Monitoring**: Page load times and response times
- **Error Tracking**: Application error monitoring and alerting
- **Uptime Monitoring**: Service availability tracking
- **Security Monitoring**: Security incident detection and response
- **Mobile Performance**: Mobile-specific performance metrics

## Development Guidelines

### Code Organization
```
patient-portal/
├── app/                    # Next.js app directory
│   ├── dashboard/         # Patient dashboard
│   ├── appointments/      # Appointment management
│   ├── records/           # Medical records access
│   ├── messages/          # Secure messaging
│   ├── tracking/          # Health tracking tools
│   └── profile/           # Patient profile management
├── components/           # React components
│   ├── dashboard/        # Dashboard-specific components
│   ├── appointments/     # Appointment components
│   ├── records/          # Medical record components
│   ├── messaging/        # Communication components
│   ├── tracking/         # Health tracking components
│   └── ui/              # Reusable UI components
├── lib/                 # Utility libraries
│   ├── services/        # Business logic services
│   ├── db-client.ts     # Multi-tenant database client
│   ├── telehealth/      # Telehealth integration
│   └── validations/     # Input validation schemas
└── types/              # TypeScript type definitions
```

### Testing Strategy
- **Unit Tests**: Component and service testing
- **Integration Tests**: API endpoint testing
- **Accessibility Tests**: Automated accessibility testing
- **User Journey Tests**: End-to-end patient workflow testing
- **Performance Tests**: Load and response time testing
- **Security Tests**: Vulnerability and penetration testing

### Deployment & Monitoring
- **Multi-Tenant Deployment**: Patient-specific access control
- **Health Checks**: Comprehensive application health monitoring
- **Performance Monitoring**: Real-time performance tracking
- **Security Monitoring**: Continuous security threat detection
- **Compliance Monitoring**: HIPAA compliance verification