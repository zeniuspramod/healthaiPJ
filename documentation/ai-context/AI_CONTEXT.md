# AI_CONTEXT.md - HealthAI Platform Complete Guide
## Critical Patterns for Super-Admin, Tenant, and Patient Portals

**Version**: 2.0  
**Last Updated**: December 24, 2025  
**Coverage**: Complete 3-portal architecture  

---

## 🏗️ ARCHITECTURE OVERVIEW

### Three Portals, Two Databases:

```
┌─────────────────────────────────────────────────────────┐
│                   HEALTHAI PLATFORM                      │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  SUPER-ADMIN PORTAL (Port 3000)                         │
│  └── Management Database (Control Plane)                │
│      ├── Tenants, Plans, Licenses                       │
│      ├── Integration Templates                          │
│      └── Platform Configuration                         │
│                                                          │
│  TENANT PORTAL (Port 3001)                              │
│  └── Application Database (Data Plane)                  │
│      ├── Patients, Appointments, Medical Records        │
│      ├── Lab, Pharmacy, Billing                         │
│      └── Staff, Surgery, Communications                 │
│                                                          │
│  PATIENT PORTAL (Port 3002)                             │
│  └── Same Application Database                          │
│      ├── Read-only patient data                         │
│      └── Patient-specific operations                    │
│                                                          │
│  SHARED PACKAGES (@healthai/*)                          │
│  ├── @healthai/database (Prisma schemas)                │
│  ├── @healthai/services (Business logic)                │
│  └── @healthai/ui (Shared components)                   │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

---

## 🔐 PATTERN 1: TENANT ISOLATION (MOST CRITICAL!)

### Applies To: Tenant Portal, Patient Portal
### Does NOT Apply To: Super-Admin Portal (manages multiple tenants)

**EVERY query in tenant/patient portals MUST filter by tenantId.**

### In Tenant Portal:

```typescript
// ❌ SEVERE SECURITY VIOLATION - No tenant filter
const patients = await prisma.patient.findMany({
    where: { firstName: 'John' }
})

// ✅ CORRECT - Always filter by tenantId
const session = await auth()
const patients = await prisma.patient.findMany({
    where: { 
        tenantId: session.user.tenantId,  // REQUIRED
        firstName: 'John'
    }
})

// ✅ ALSO CORRECT - Using connection manager
import { dbConnectionManager } from '@/lib/services/database-connection-manager'

const connection = await dbConnectionManager.getConnection(tenantId)
const prisma = connection.client

const patients = await prisma.patient.findMany({
    where: { 
        tenantId,  // STILL REQUIRED even with connection manager
        firstName: 'John'
    }
})
```

### In Patient Portal:

```typescript
// Patient portal has additional restriction: 
// Only show data for the logged-in patient

// ❌ WRONG - Shows all patients for tenant
const appointments = await prisma.appointment.findMany({
    where: { tenantId }
})

// ✅ CORRECT - Filter by BOTH tenant AND patient
const session = await auth()
const appointments = await prisma.appointment.findMany({
    where: { 
        tenantId: session.user.tenantId,
        patientId: session.user.patientId  // Patient-specific
    }
})
```

### In Super-Admin Portal:

```typescript
// Super-admin CAN see all tenants
// Uses MANAGEMENT database, not APPLICATION database

import { getManagementClient } from '@healthai/services'

const managementClient = getManagementClient()

// ✅ CORRECT - No tenant filter needed (managing platform)
const allTenants = await managementClient.tenant.findMany({
    where: { status: 'active' }
})

// But when managing specific tenant:
const tenant = await managementClient.tenant.findUnique({
    where: { id: tenantId }
})
```

---

## 🗄️ PATTERN 2: DATABASE CLIENT SELECTION

### Critical: Use the correct database for each portal!

### Super-Admin Portal → Management Database:

```typescript
import { getManagementClient } from '@healthai/services'

const managementClient = getManagementClient()

// Works with:
// - Tenant, Subscription, Plan
// - IntegrationTemplate, IntegrationAssignment
// - License, PlatformConfig
const tenant = await managementClient.tenant.findUnique({
    where: { id: tenantId }
})
```

### Tenant Portal → Application Database:

```typescript
// Option 1: Simple (shared database only)
import { getApplicationClient } from '@healthai/services'

const applicationClient = getApplicationClient()
const patient = await applicationClient.patient.findMany({
    where: { tenantId }
})

// Option 2: Multi-tenant aware (shared OR isolated)
import { dbConnectionManager } from '@/lib/services/database-connection-manager'

const connection = await dbConnectionManager.getConnection(tenantId)
const prisma = connection.client

const patient = await prisma.patient.findMany({
    where: { tenantId }  // ALWAYS filter
})
```

### Patient Portal → Application Database:

```typescript
// Same as tenant portal, uses application database
import { getApplicationClient } from '@healthai/services'

const applicationClient = getApplicationClient()
const appointments = await applicationClient.appointment.findMany({
    where: { 
        tenantId,
        patientId  // Additional patient filter
    }
})
```

### Application Database Models Include:

```typescript
// All healthcare data lives in Application Database:
- Patient, Appointment, MedicalRecord
- LabOrder, LabResult, Sample
- ImagingOrder, ImagingResult
- Prescription, PrescriptionOrder, Medication
- Invoice, Payment, InsuranceClaim
- Admission, Bed, Ward, Discharge
- Surgery, SurgeryTeamMember, OT
- TriageAssessment, EmergencyVisit
- Message, Reminder, Notification
- User, Session, StaffMember
- TreatmentPlan, TreatmentTask
- Referral, Survey, Document
- Integration (tenant-specific config)
```

### Management Database Models Include:

```typescript
// Platform control data lives in Management Database:
- Tenant, Subscription, Plan
- IntegrationTemplate, IntegrationAssignment
- License, LicenseType
- PlatformConfig, AuditLog
```

---

## 🔑 PATTERN 3: AUTHENTICATION & SESSION

### Different auth patterns for each portal:

### Super-Admin Portal:

```typescript
import { auth } from '@/auth'

export async function GET(req: NextRequest) {
    const session = await auth()
    
    // Super-admin specific checks
    if (!session?.user) {
        return new NextResponse("Unauthorized", { status: 401 })
    }
    
    if (session.user.role !== 'super-admin') {
        return new NextResponse("Forbidden - Admin only", { status: 403 })
    }
    
    // Super-admin can access any tenant
    const { searchParams } = new URL(req.url)
    const tenantId = searchParams.get('tenantId')
    
    // Query management database
    const managementClient = getManagementClient()
    const tenant = await managementClient.tenant.findUnique({
        where: { id: tenantId }
    })
}
```

### Tenant Portal:

```typescript
import { auth } from '@/auth'

export async function GET(req: NextRequest) {
    const session = await auth()
    
    if (!session?.user) {
        return new NextResponse("Unauthorized", { status: 401 })
    }
    
    // Get tenantId from session (NEVER from client)
    const tenantId = session.user.tenantId
    
    // Check role-based permissions
    if (session.user.role !== 'admin' && session.user.role !== 'doctor') {
        return new NextResponse("Forbidden", { status: 403 })
    }
    
    // Query application database with tenant filter
    const patients = await prisma.patient.findMany({
        where: { tenantId }  // From session, not client
    })
}
```

### Patient Portal:

```typescript
import { auth } from '@/auth'

export async function GET(req: NextRequest) {
    const session = await auth()
    
    if (!session?.user) {
        return new NextResponse("Unauthorized", { status: 401 })
    }
    
    // Patient portal: MUST be patient role
    if (session.user.role !== 'patient') {
        return new NextResponse("Forbidden - Patients only", { status: 403 })
    }
    
    // Get BOTH tenantId and patientId from session
    const tenantId = session.user.tenantId
    const patientId = session.user.patientId
    
    // Patient can only see their own data
    const appointments = await prisma.appointment.findMany({
        where: { 
            tenantId,
            patientId  // Critical: Patient-specific filter
        }
    })
}
```

### Session Object Structure:

```typescript
// In ALL portals, session.user contains:
interface SessionUser {
    id: string              // User ID
    email: string
    name: string
    role: string            // 'super-admin' | 'admin' | 'doctor' | 'nurse' | 'patient' | etc.
    tenantId?: string       // Present in tenant/patient portals, NOT in super-admin
    patientId?: string      // Present ONLY if role === 'patient'
}
```

---

## 📝 PATTERN 4: API ROUTE STRUCTURE

### Super-Admin API Routes:

```typescript
// File: super-admin/app/api/tenants/route.ts

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { getManagementClient } from '@healthai/services'
import { z } from 'zod'

export async function GET(req: NextRequest) {
    try {
        const session = await auth()
        
        // 1. Check super-admin authentication
        if (!session?.user || session.user.role !== 'super-admin') {
            return new NextResponse("Unauthorized", { status: 401 })
        }
        
        // 2. Use management client
        const managementClient = getManagementClient()
        
        // 3. Query WITHOUT tenant filter (super-admin sees all)
        const tenants = await managementClient.tenant.findMany({
            orderBy: { createdAt: 'desc' }
        })
        
        return NextResponse.json(tenants)
        
    } catch (error) {
        console.error('[SUPER_ADMIN_TENANTS_GET]', error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

export async function POST(req: NextRequest) {
    try {
        const session = await auth()
        
        if (!session?.user || session.user.role !== 'super-admin') {
            return new NextResponse("Unauthorized", { status: 401 })
        }
        
        const body = await req.json()
        
        // Validate with Zod
        const tenantSchema = z.object({
            name: z.string().min(1),
            email: z.string().email(),
            planId: z.string()
        })
        
        const validated = tenantSchema.parse(body)
        
        const managementClient = getManagementClient()
        
        // Create tenant in management database
        const tenant = await managementClient.tenant.create({
            data: validated
        })
        
        return NextResponse.json(tenant)
        
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.errors }, { status: 400 })
        }
        console.error('[SUPER_ADMIN_TENANTS_POST]', error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
```

### Tenant Portal API Routes:

```typescript
// File: tenant/app/api/patients/route.ts

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { getApplicationClient } from '@healthai/services'
import { z } from 'zod'

export async function GET(req: NextRequest) {
    try {
        const session = await auth()
        
        // 1. Check authentication
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }
        
        // 2. Get tenantId from session (NEVER from client)
        const tenantId = session.user.tenantId
        
        // 3. Use application client
        const applicationClient = getApplicationClient()
        
        // 4. ALWAYS filter by tenantId
        const patients = await applicationClient.patient.findMany({
            where: { tenantId },
            orderBy: { createdAt: 'desc' }
        })
        
        return NextResponse.json(patients)
        
    } catch (error) {
        console.error('[TENANT_PATIENTS_GET]', error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

export async function POST(req: NextRequest) {
    try {
        const session = await auth()
        
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }
        
        // Check role permissions
        if (!['admin', 'doctor', 'nurse'].includes(session.user.role)) {
            return new NextResponse("Forbidden", { status: 403 })
        }
        
        const tenantId = session.user.tenantId
        const body = await req.json()
        
        // Validate
        const patientSchema = z.object({
            firstName: z.string().min(1),
            lastName: z.string().min(1),
            dateOfBirth: z.string().datetime(),
            phone: z.string().regex(/^\+?[1-9]\d{9,14}$/),
            email: z.string().email(),
            gender: z.enum(['male', 'female', 'other'])
        })
        
        const validated = patientSchema.parse(body)
        
        const applicationClient = getApplicationClient()
        
        // CRITICAL: Add tenantId from session
        const patient = await applicationClient.patient.create({
            data: {
                ...validated,
                tenantId,  // From session!
                mrn: generateMRN()  // Generate unique medical record number
            }
        })
        
        return NextResponse.json(patient)
        
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.errors }, { status: 400 })
        }
        console.error('[TENANT_PATIENTS_POST]', error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
```

### Patient Portal API Routes:

```typescript
// File: patient/app/api/appointments/route.ts

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { getApplicationClient } from '@healthai/services'

export async function GET(req: NextRequest) {
    try {
        const session = await auth()
        
        // 1. Check authentication
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }
        
        // 2. Verify patient role
        if (session.user.role !== 'patient') {
            return new NextResponse("Forbidden - Patients only", { status: 403 })
        }
        
        // 3. Get BOTH tenantId and patientId from session
        const tenantId = session.user.tenantId
        const patientId = session.user.patientId
        
        if (!patientId) {
            return new NextResponse("Invalid patient session", { status: 400 })
        }
        
        const applicationClient = getApplicationClient()
        
        // 4. Filter by BOTH tenant AND patient
        const appointments = await applicationClient.appointment.findMany({
            where: { 
                tenantId,
                patientId  // Patient can only see their own appointments
            },
            include: {
                doctor: {
                    select: {
                        firstName: true,
                        lastName: true
                    }
                }
            },
            orderBy: { scheduledDate: 'desc' }
        })
        
        return NextResponse.json(appointments)
        
    } catch (error) {
        console.error('[PATIENT_APPOINTMENTS_GET]', error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
```

---

## 🔧 PATTERN 5: INTEGRATION CONFIGURATION

### Two-Level Integration System:

**Level 1: Templates (Management Database)**
- Defined by super-admin
- Available to all tenants
- Contains field definitions, validation rules

**Level 2: Configurations (Application Database)**
- Configured per tenant
- Contains actual credentials
- Encrypted in database

### Super-Admin: Create Integration Template

```typescript
// File: super-admin/app/api/integration-templates/route.ts

const managementClient = getManagementClient()

const template = await managementClient.integrationTemplate.create({
    data: {
        id: 'whatsapp',
        name: 'WhatsApp Business',
        provider: 'whatsapp',
        category: 'messaging',
        configFields: [
            {
                key: 'phoneNumberId',
                label: 'Phone Number ID',
                type: 'text',
                required: true
            },
            {
                key: 'accessToken',
                label: 'Access Token',
                type: 'password',
                required: true
            }
        ]
    }
})
```

### Tenant: Configure Integration

```typescript
// File: tenant/app/api/integrations/configure/route.ts

import { IntegrationConfigurationService } from '@healthai/services'

const session = await auth()
const tenantId = session.user.tenantId

// Configure WhatsApp for this tenant
await IntegrationConfigurationService.configureIntegration(
    tenantId,
    'assignment-id-123',  // From integration assignment
    {
        phoneNumberId: '1234567890',
        accessToken: 'EAA...',
        businessAccountId: '9876543210'
    }
)
```

### Tenant: Use Integration

```typescript
// File: tenant/app/api/messages/route.ts

import { IntegrationConfigurationService } from '@healthai/services'
import { createWhatsAppProvider } from '@healthai/services'

const session = await auth()
const tenantId = session.user.tenantId

// Get configured integrations for this tenant
const integrations = await IntegrationConfigurationService
    .getConfiguredIntegrations(tenantId)

// Find WhatsApp integration
const whatsappIntegration = integrations.find(
    i => i.category === 'messaging' && i.provider === 'whatsapp' && i.status === 'active'
)

if (!whatsappIntegration) {
    throw new Error('WhatsApp not configured')
}

// Create provider instance with tenant's config
const whatsappProvider = createWhatsAppProvider({
    phoneNumberId: whatsappIntegration.config.phoneNumberId,
    accessToken: whatsappIntegration.config.accessToken,
    businessAccountId: whatsappIntegration.config.businessAccountId
})

// Use it
const result = await whatsappProvider.sendMessage(phone, message)
```

### Helper Function (Simpler):

```typescript
import { getBestIntegration } from '@/lib/integrations/manager'

// This automatically finds best active integration for category
const integration = await getBestIntegration(tenantId, 'messaging')

const provider = createWhatsAppProvider(integration.config)
await provider.sendMessage(phone, message)
```

---

## 📨 PATTERN 6: MESSAGE SENDING (Multi-Channel)

### Message Model Structure:

```typescript
model Message {
    id           String
    tenantId     String     // Tenant isolation
    patientId    String     // Patient reference
    senderId     String?    // Who sent it
    senderType   String?    // 'user' | 'patient' | 'system'
    receiverId   String?    // Who receives it
    receiverType String?    // 'user' | 'patient'
    channel      String     // 'in-app' | 'whatsapp' | 'sms' | 'email'
    status       String     // 'pending' | 'sent' | 'delivered' | 'read' | 'failed'
    content      String
    attachments  String[]
    sentAt       DateTime?
    deliveredAt  DateTime?
    readAt       DateTime?
}
```

### Complete Message Sending Pattern:

```typescript
// File: tenant/app/api/messages/route.ts

export async function POST(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }
        
        const tenantId = session.user.tenantId
        const body = await req.json()
        
        // 1. Validate input
        const messageSchema = z.object({
            receiverId: z.string(),
            receiverType: z.enum(['patient', 'user']),
            channel: z.enum(['in-app', 'whatsapp', 'sms', 'email']),
            content: z.string().min(1),
            subject: z.string().optional(),
            attachments: z.array(z.string()).optional()
        })
        
        const validated = messageSchema.parse(body)
        
        // 2. Create message in database (status: pending)
        const message = await prisma.message.create({
            data: {
                tenantId,
                patientId: validated.receiverId,  // Assuming sending to patient
                senderId: session.user.id,
                senderType: 'user',
                receiverId: validated.receiverId,
                receiverType: validated.receiverType,
                channel: validated.channel,
                status: 'pending',
                content: validated.content,
                subject: validated.subject,
                attachments: validated.attachments || []
            }
        })
        
        // 3. Send via appropriate channel (if not in-app)
        if (validated.channel !== 'in-app') {
            try {
                // Get patient info (with tenant filter!)
                const patient = await prisma.patient.findUnique({
                    where: { 
                        id: validated.receiverId,
                        tenantId  // Tenant isolation!
                    }
                })
                
                if (!patient) {
                    throw new Error('Patient not found')
                }
                
                // Send based on channel
                if (validated.channel === 'whatsapp') {
                    await sendViaWhatsApp(message, patient, tenantId)
                } else if (validated.channel === 'sms') {
                    await sendViaSMS(message, patient, tenantId)
                } else if (validated.channel === 'email') {
                    await sendViaEmail(message, patient, tenantId)
                }
                
            } catch (sendError) {
                // Mark as failed but don't crash
                await prisma.message.update({
                    where: { id: message.id },
                    data: { status: 'failed' }
                })
                console.error('[MESSAGE_SEND_ERROR]', sendError)
            }
        } else {
            // In-app message is immediately "sent"
            await prisma.message.update({
                where: { id: message.id },
                data: { 
                    status: 'sent',
                    sentAt: new Date()
                }
            })
        }
        
        return NextResponse.json(message)
        
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.errors }, { status: 400 })
        }
        console.error('[MESSAGES_POST]', error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

// Helper function
async function sendViaWhatsApp(message: Message, patient: Patient, tenantId: string) {
    // Get integration config
    const integration = await getBestIntegration(tenantId, 'messaging')
    
    // Create provider
    const provider = createWhatsAppProvider(integration.config)
    
    // Send message
    const result = await provider.sendMessage(patient.phone, message.content)
    
    // Update status
    await prisma.message.update({
        where: { id: message.id },
        data: {
            status: result.success ? 'sent' : 'failed',
            sentAt: result.success ? new Date() : null
        }
    })
}
```

---

## 🎯 PATTERN 7: APPOINTMENTS (Complex Business Logic)

### Appointment Creation with Validation:

```typescript
// File: tenant/app/api/appointments/route.ts

import { AppointmentService } from '@healthai/services'
import { AppointmentConflictService } from '@/lib/services/appointment-conflict-service'

export async function POST(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }
        
        const tenantId = session.user.tenantId
        const body = await req.json()
        
        // Validate
        const appointmentSchema = z.object({
            patientId: z.string(),
            doctorId: z.string(),
            scheduledDate: z.string().datetime(),
            duration: z.number().min(15).max(240),
            type: z.enum(['consultation', 'follow-up', 'emergency', 'telemedicine']),
            notes: z.string().optional()
        })
        
        const validated = appointmentSchema.parse(body)
        
        // Check for conflicts
        const conflicts = await AppointmentConflictService.checkConflicts({
            doctorId: validated.doctorId,
            scheduledDate: new Date(validated.scheduledDate),
            duration: validated.duration,
            tenantId
        })
        
        if (conflicts.length > 0) {
            return NextResponse.json(
                { error: 'Time slot not available', conflicts },
                { status: 409 }
            )
        }
        
        // Verify patient belongs to tenant
        const patient = await prisma.patient.findUnique({
            where: { 
                id: validated.patientId,
                tenantId  // Tenant check!
            }
        })
        
        if (!patient) {
            return NextResponse.json(
                { error: 'Patient not found' },
                { status: 404 }
            )
        }
        
        // Verify doctor belongs to tenant
        const doctor = await prisma.user.findUnique({
            where: { 
                id: validated.doctorId,
                tenantId,  // Tenant check!
                role: 'doctor'
            }
        })
        
        if (!doctor) {
            return NextResponse.json(
                { error: 'Doctor not found' },
                { status: 404 }
            )
        }
        
        // Create appointment
        const appointment = await AppointmentService.createAppointment({
            ...validated,
            tenantId,
            createdBy: session.user.id,
            status: 'scheduled'
        })
        
        // TODO: Send reminder (WhatsApp/SMS)
        // Schedule reminder 24 hours before
        
        return NextResponse.json(appointment)
        
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.errors }, { status: 400 })
        }
        console.error('[APPOINTMENTS_POST]', error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
```

---

## 💰 PATTERN 8: BILLING & INVOICING

### Invoice Creation with GST:

```typescript
// File: tenant/app/api/billing/invoices/route.ts

import { TenantConfigService } from '@healthai/services'

// GST calculation helper
function calculateGST(
    baseAmount: number,
    tenantState: string,
    customerState: string,
    gstRate: number = 18
) {
    const gstAmount = (baseAmount * gstRate) / 100
    
    // Same state: CGST + SGST
    if (tenantState === customerState) {
        return {
            baseAmount,
            cgst: gstAmount / 2,
            sgst: gstAmount / 2,
            igst: 0,
            totalAmount: baseAmount + gstAmount
        }
    }
    
    // Different state: IGST
    return {
        baseAmount,
        cgst: 0,
        sgst: 0,
        igst: gstAmount,
        totalAmount: baseAmount + gstAmount
    }
}

export async function POST(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }
        
        const tenantId = session.user.tenantId
        const body = await req.json()
        
        // Validate
        const invoiceSchema = z.object({
            patientId: z.string(),
            items: z.array(z.object({
                description: z.string(),
                quantity: z.number(),
                unitPrice: z.number(),
                amount: z.number()
            })),
            paymentMode: z.enum(['CASH', 'CARD', 'UPI', 'NETBANKING', 'INSURANCE']),
            notes: z.string().optional()
        })
        
        const validated = invoiceSchema.parse(body)
        
        // Get patient (with tenant check!)
        const patient = await prisma.patient.findUnique({
            where: { 
                id: validated.patientId,
                tenantId
            }
        })
        
        if (!patient) {
            return NextResponse.json({ error: 'Patient not found' }, { status: 404 })
        }
        
        // Calculate base amount
        const baseAmount = validated.items.reduce((sum, item) => sum + item.amount, 0)
        
        // Get tenant config for state
        const tenantConfig = await TenantConfigService.getTenantConfig(tenantId)
        const tenantState = tenantConfig.state || 'Unknown'
        const customerState = patient.state || tenantState
        
        // Calculate GST
        const gstCalculation = calculateGST(baseAmount, tenantState, customerState)
        
        // Generate invoice number
        const invoiceNumber = await generateInvoiceNumber(tenantId)
        
        // Create invoice
        const invoice = await prisma.invoice.create({
            data: {
                tenantId,
                invoiceNumber,
                patientId: validated.patientId,
                items: validated.items,
                baseAmount: gstCalculation.baseAmount,
                cgst: gstCalculation.cgst,
                sgst: gstCalculation.sgst,
                igst: gstCalculation.igst,
                totalAmount: gstCalculation.totalAmount,
                paymentMode: validated.paymentMode,
                status: 'pending',
                notes: validated.notes,
                createdBy: session.user.id
            }
        })
        
        return NextResponse.json(invoice)
        
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.errors }, { status: 400 })
        }
        console.error('[INVOICES_POST]', error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}

async function generateInvoiceNumber(tenantId: string): Promise<string> {
    // Get last invoice for tenant
    const lastInvoice = await prisma.invoice.findFirst({
        where: { tenantId },
        orderBy: { createdAt: 'desc' }
    })
    
    const year = new Date().getFullYear()
    const month = String(new Date().getMonth() + 1).padStart(2, '0')
    
    if (!lastInvoice) {
        return `INV-${year}${month}-0001`
    }
    
    // Extract number from last invoice and increment
    const lastNumber = parseInt(lastInvoice.invoiceNumber.split('-').pop() || '0')
    const newNumber = String(lastNumber + 1).padStart(4, '0')
    
    return `INV-${year}${month}-${newNumber}`
}
```

---

## 🔬 PATTERN 9: LAB & DIAGNOSTIC WORKFLOWS

### Lab Order Creation:

```typescript
// File: tenant/app/api/laboratory/orders/route.ts

export async function POST(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }
        
        const tenantId = session.user.tenantId
        const body = await req.json()
        
        const labOrderSchema = z.object({
            patientId: z.string(),
            testType: z.string(),
            priority: z.enum(['routine', 'urgent', 'stat']),
            notes: z.string().optional(),
            orderedBy: z.string()  // Doctor ID
        })
        
        const validated = labOrderSchema.parse(body)
        
        // Verify patient and doctor belong to tenant
        const [patient, doctor] = await Promise.all([
            prisma.patient.findUnique({
                where: { id: validated.patientId, tenantId }
            }),
            prisma.user.findUnique({
                where: { id: validated.orderedBy, tenantId }
            })
        ])
        
        if (!patient || !doctor) {
            return NextResponse.json(
                { error: 'Patient or doctor not found' },
                { status: 404 }
            )
        }
        
        // Create lab order
        const labOrder = await prisma.labOrder.create({
            data: {
                tenantId,
                patientId: validated.patientId,
                testType: validated.testType,
                priority: validated.priority,
                status: 'pending',
                notes: validated.notes,
                orderedById: validated.orderedBy,
                orderedAt: new Date()
            }
        })
        
        // Create sample tracking
        const sample = await prisma.sample.create({
            data: {
                tenantId,
                labOrderId: labOrder.id,
                sampleId: generateSampleId(),
                status: 'pending_collection',
                collectedAt: null
            }
        })
        
        return NextResponse.json({ labOrder, sample })
        
    } catch (error) {
        console.error('[LAB_ORDERS_POST]', error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
```

---

## 🏥 PATTERN 10: INPATIENT MANAGEMENT

### Admission Workflow:

```typescript
// File: tenant/app/api/inpatient/admissions/route.ts

export async function POST(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }
        
        const tenantId = session.user.tenantId
        const body = await req.json()
        
        const admissionSchema = z.object({
            patientId: z.string(),
            admittingDoctorId: z.string(),
            wardId: z.string(),
            bedId: z.string(),
            admissionType: z.enum(['emergency', 'elective', 'transfer']),
            chiefComplaint: z.string(),
            diagnosis: z.string().optional()
        })
        
        const validated = admissionSchema.parse(body)
        
        // Verify bed is available
        const bed = await prisma.bed.findUnique({
            where: { 
                id: validated.bedId,
                tenantId
            }
        })
        
        if (!bed || bed.status !== 'available') {
            return NextResponse.json(
                { error: 'Bed not available' },
                { status: 409 }
            )
        }
        
        // Create admission
        const admission = await prisma.admission.create({
            data: {
                tenantId,
                patientId: validated.patientId,
                admittingDoctorId: validated.admittingDoctorId,
                wardId: validated.wardId,
                bedId: validated.bedId,
                admissionType: validated.admissionType,
                chiefComplaint: validated.chiefComplaint,
                diagnosis: validated.diagnosis,
                admittedAt: new Date(),
                status: 'admitted'
            }
        })
        
        // Mark bed as occupied
        await prisma.bed.update({
            where: { id: validated.bedId },
            data: { 
                status: 'occupied',
                currentPatientId: validated.patientId
            }
        })
        
        return NextResponse.json(admission)
        
    } catch (error) {
        console.error('[ADMISSIONS_POST]', error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
```

---

## 🧬 PATTERN 11: AI AGENT USAGE

### Using AI Clinical Agents:

```typescript
// File: tenant/app/api/clinical/discharge-assessment/route.ts

import { DischargeAgent } from '@/lib/ai/agents/discharge-agent'

export async function POST(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }
        
        const tenantId = session.user.tenantId
        const body = await req.json()
        
        const { admissionId } = body
        
        // Get admission with patient data (tenant filtered!)
        const admission = await prisma.admission.findUnique({
            where: { 
                id: admissionId,
                tenantId
            },
            include: {
                patient: true,
                medicalRecords: true,
                vitalSigns: {
                    orderBy: { recordedAt: 'desc' },
                    take: 5
                }
            }
        })
        
        if (!admission) {
            return NextResponse.json({ error: 'Admission not found' }, { status: 404 })
        }
        
        // Use AI agent for discharge assessment
        const dischargeAgent = new DischargeAgent()
        
        const assessment = await dischargeAgent.assess({
            patient: admission.patient,
            admission: admission,
            recentVitals: admission.vitalSigns,
            medicalHistory: admission.medicalRecords
        })
        
        // Save clinical decision
        const decision = await prisma.clinicalDecision.create({
            data: {
                tenantId,
                patientId: admission.patientId,
                type: 'discharge_assessment',
                decision: assessment.recommendation,
                reasoning: assessment.clinicalRationale,
                confidence: assessment.confidence,
                createdBy: session.user.id,
                metadata: assessment
            }
        })
        
        return NextResponse.json({ assessment, decision })
        
    } catch (error) {
        console.error('[DISCHARGE_ASSESSMENT_POST]', error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
```

---

## 📱 PATTERN 12: PATIENT PORTAL SPECIFICS

### Key Differences from Tenant Portal:

```typescript
// Patient portal ALWAYS filters by patientId in addition to tenantId

// ❌ WRONG - Shows all patients
const patients = await prisma.patient.findMany({
    where: { tenantId }
})

// ✅ CORRECT - Only logged-in patient
const patient = await prisma.patient.findUnique({
    where: { 
        id: session.user.patientId,
        tenantId: session.user.tenantId
    }
})

// ❌ WRONG - Patient can see all appointments
const appointments = await prisma.appointment.findMany({
    where: { tenantId }
})

// ✅ CORRECT - Only patient's appointments
const appointments = await prisma.appointment.findMany({
    where: { 
        tenantId: session.user.tenantId,
        patientId: session.user.patientId
    }
})
```

### Patient Portal API Example:

```typescript
// File: patient/app/api/medical-records/route.ts

export async function GET(req: NextRequest) {
    try {
        const session = await auth()
        
        if (!session?.user || session.user.role !== 'patient') {
            return new NextResponse("Unauthorized", { status: 401 })
        }
        
        const tenantId = session.user.tenantId
        const patientId = session.user.patientId
        
        if (!patientId) {
            return new NextResponse("Invalid session", { status: 400 })
        }
        
        // Patient can only see their own records
        const records = await prisma.medicalRecord.findMany({
            where: {
                tenantId,
                patientId  // Critical filter
            },
            include: {
                doctor: {
                    select: {
                        firstName: true,
                        lastName: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        })
        
        return NextResponse.json(records)
        
    } catch (error) {
        console.error('[PATIENT_RECORDS_GET]', error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
```

---

## 🔐 PATTERN 13: ROLE-BASED ACCESS CONTROL

### Permission Matrix:

```typescript
// Role definitions and their permissions

const PERMISSIONS = {
    'super-admin': {
        portals: ['super-admin'],
        canManageTenants: true,
        canManagePlans: true,
        canViewAllData: true
    },
    
    'admin': {
        portals: ['tenant'],
        canManagePatients: true,
        canManageStaff: true,
        canViewReports: true,
        canManageBilling: true,
        canConfigureIntegrations: true
    },
    
    'doctor': {
        portals: ['tenant'],
        canViewPatients: true,
        canCreateAppointments: true,
        canWritePrescriptions: true,
        canOrderLabs: true,
        canViewMedicalRecords: true,
        canAdmitPatients: true
    },
    
    'nurse': {
        portals: ['tenant'],
        canViewPatients: true,
        canRecordVitals: true,
        canViewAppointments: true,
        canViewMedicalRecords: true
    },
    
    'receptionist': {
        portals: ['tenant'],
        canCreatePatients: true,
        canScheduleAppointments: true,
        canViewAppointments: true,
        canProcessPayments: true
    },
    
    'patient': {
        portals: ['patient'],
        canViewOwnData: true,
        canBookAppointments: true,
        canViewBills: true,
        canCommunicate: true
    }
}

// Permission check helper
function hasPermission(userRole: string, permission: string): boolean {
    return PERMISSIONS[userRole]?.[permission] || false
}

// Use in API routes
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
    const session = await auth()
    
    if (!hasPermission(session.user.role, 'canManagePatients')) {
        return new NextResponse("Forbidden", { status: 403 })
    }
    
    // Proceed with deletion
}
```

---

## 📊 PATTERN 14: ANALYTICS & REPORTING

### Tenant-Scoped Analytics:

```typescript
// File: tenant/app/api/analytics/dashboard/route.ts

export async function GET(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }
        
        const tenantId = session.user.tenantId
        const { searchParams } = new URL(req.url)
        const startDate = searchParams.get('startDate')
        const endDate = searchParams.get('endDate')
        
        // All queries MUST filter by tenantId
        const [
            totalPatients,
            totalAppointments,
            revenue,
            pendingInvoices
        ] = await Promise.all([
            // Total patients for tenant
            prisma.patient.count({
                where: { tenantId }
            }),
            
            // Appointments in date range
            prisma.appointment.count({
                where: {
                    tenantId,
                    scheduledDate: {
                        gte: new Date(startDate),
                        lte: new Date(endDate)
                    }
                }
            }),
            
            // Revenue
            prisma.payment.aggregate({
                where: {
                    tenantId,
                    createdAt: {
                        gte: new Date(startDate),
                        lte: new Date(endDate)
                    }
                },
                _sum: { amount: true }
            }),
            
            // Pending invoices
            prisma.invoice.count({
                where: {
                    tenantId,
                    status: 'pending'
                }
            })
        ])
        
        return NextResponse.json({
            totalPatients,
            totalAppointments,
            revenue: revenue._sum.amount || 0,
            pendingInvoices
        })
        
    } catch (error) {
        console.error('[ANALYTICS_DASHBOARD_GET]', error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
```

---

## 🌐 PATTERN 15: FILE UPLOADS & STORAGE

### Handling Medical Documents:

```typescript
// File: tenant/app/api/documents/upload/route.ts

import { put } from '@vercel/blob'  // or AWS S3, etc.

export async function POST(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }
        
        const tenantId = session.user.tenantId
        const formData = await req.formData()
        
        const file = formData.get('file') as File
        const patientId = formData.get('patientId') as string
        const documentType = formData.get('type') as string
        
        if (!file || !patientId) {
            return NextResponse.json(
                { error: 'File and patientId required' },
                { status: 400 }
            )
        }
        
        // Verify patient belongs to tenant
        const patient = await prisma.patient.findUnique({
            where: { 
                id: patientId,
                tenantId  // Critical!
            }
        })
        
        if (!patient) {
            return NextResponse.json(
                { error: 'Patient not found' },
                { status: 404 }
            )
        }
        
        // Upload to storage with tenant prefix
        const blob = await put(
            `${tenantId}/${patientId}/${file.name}`,
            file,
            { access: 'private' }
        )
        
        // Save document metadata
        const document = await prisma.patientDocument.create({
            data: {
                tenantId,
                patientId,
                type: documentType,
                filename: file.name,
                fileUrl: blob.url,
                fileSize: file.size,
                mimeType: file.type,
                uploadedBy: session.user.id
            }
        })
        
        return NextResponse.json(document)
        
    } catch (error) {
        console.error('[DOCUMENTS_UPLOAD_POST]', error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
```

---

## 💳 PATTERN 16: PLATFORM BILLING (Super-Admin → Tenant)

### Proration & Invoice Generation:

```typescript
// File: services/src/platform/billing-service.ts

// Proration Logic (Upgrading/Downgrading mid-cycle)
static calculateProration(
    oldPrice: number,
    newPrice: number,
    billingCycle: 'monthly' | 'quarterly' | 'annual',
    daysRemaining: number
): number {
    const totalDays = getDaysInCycle(billingCycle) // e.g., 30, 90, 365
    const dailyRateOld = oldPrice / totalDays
    const dailyRateNew = newPrice / totalDays
    
    // Calculate difference for remaining days
    return (dailyRateNew - dailyRateOld) * daysRemaining
}

// Generate Tenant Invoice
static async generateInvoice(tenantId: string, period: string) {
    const subscription = await getActiveSubscription(tenantId)
    const billingProfile = await getBillingProfile(tenantId)
    
    // Regional Pricing Check
    const currency = billingProfile.country === 'IN' ? 'INR' : 'USD'
    
    // Calculate Taxes (e.g., GST for India)
    const tax = calculateTax(subscription.price, billingProfile.state, currency)
    
    // Create Invoice
    return managementClient.platformInvoice.create({
        data: {
            tenantId,
            amount: subscription.price,
            tax: tax.total,
            currency,
            status: 'sent'
        }
    })
}
```

---

## 🛡️ PATTERN 17: LICENSE ENFORCEMENT & LIMITS

### Checking Capacity Limits:

```typescript
// File: services/src/platform/license-validation-service.ts

static async checkLimit(tenantId: string, licenseKey: string, currentCount: number): Promise<boolean> {
    // 1. Get cached licenses (fast)
    const licenses = await this.getTenantLicenses(tenantId)
    const license = licenses.find(l => l.key === licenseKey)
    
    // 2. Check if infinite or within limit
    if (!license || !license.limit) return false // No license = strict
    if (license.limit === -1) return true // Unlimited
    
    return currentCount < license.limit
}
```

### Force Refreshing Cache (Critical Update):

When a subscription changes (Plan Assigned), we MUST refresh the cache immediately to avoid stale data.

```typescript
// File: services/src/platform/tenant-service.ts

async createSubscriptionForTenant(tenantId: string, planId: string) {
    // 1. Create Subscription in DB
    const sub = await managementClient.subscription.create({ ... })
    
    // 2. CRITICAL: Force Refresh License Cache
    // This allows the tenant to access new features IMMEDIATELY
    await LicenseValidationService.forceRefreshLicenses(tenantId)
    
    return sub
}
```

---


## 🚨 COMMON MISTAKES TO AVOID

### 1. Mixing Database Clients

```typescript
// ❌ WRONG - Using wrong client in wrong portal
// In tenant portal:
import { getManagementClient } from '@healthai/services'
const managementClient = getManagementClient()
const patients = await managementClient.patient.findMany()  // Won't work!

// ✅ CORRECT
import { getApplicationClient } from '@healthai/services'
const applicationClient = getApplicationClient()
const patients = await applicationClient.patient.findMany({ where: { tenantId } })
```

### 2. Missing Tenant Filter

```typescript
// ❌ SEVERE SECURITY VIOLATION
const patients = await prisma.patient.findMany()

// ✅ CORRECT
const patients = await prisma.patient.findMany({
    where: { tenantId: session.user.tenantId }
})
```

### 3. Trusting Client Input for TenantId

```typescript
// ❌ NEVER DO THIS
const body = await req.json()
const tenantId = body.tenantId  // Malicious client could send any tenantId!

// ✅ ALWAYS FROM SESSION
const session = await auth()
const tenantId = session.user.tenantId
```

### 4. Missing Patient Filter in Patient Portal

```typescript
// ❌ WRONG - Shows all patients' appointments
const appointments = await prisma.appointment.findMany({
    where: { tenantId }
})

// ✅ CORRECT - Only logged-in patient's appointments
const appointments = await prisma.appointment.findMany({
    where: { 
        tenantId,
        patientId: session.user.patientId
    }
})
```

### 5. Forgetting Error Handling

```typescript
// ❌ WRONG - No error handling
export async function POST(req: NextRequest) {
    const session = await auth()
    const body = await req.json()
    const result = await prisma.patient.create({ data: body })
    return NextResponse.json(result)
}

// ✅ CORRECT - Proper error handling
export async function POST(req: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }
        
        const body = await req.json()
        const validated = patientSchema.parse(body)
        
        const result = await prisma.patient.create({
            data: {
                ...validated,
                tenantId: session.user.tenantId
            }
        })
        
        return NextResponse.json(result)
        
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.errors }, { status: 400 })
        }
        console.error('[API_PATIENTS_POST]', error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
```

---

## ✅ PRE-CHANGE CHECKLIST

**Before making ANY change, verify:**

### Database Queries:
- [ ] Using correct client (management vs application)?
- [ ] Filtering by tenantId (if in tenant/patient portal)?
- [ ] Filtering by patientId (if in patient portal)?
- [ ] Using indexed fields for WHERE clauses?

### Authentication:
- [ ] Checking session exists?
- [ ] Getting tenantId from session, not client?
- [ ] Checking role permissions?
- [ ] Verifying patient role (if patient portal)?

### Integration:
- [ ] Loading config from database (not hardcoded)?
- [ ] Using IntegrationConfigurationService?
- [ ] Handling integration errors gracefully?

### Error Handling:
- [ ] Wrapped in try-catch?
- [ ] Returning appropriate status codes?
- [ ] Logging errors with context tags?
- [ ] Validating input with Zod?

### File Organization:
- [ ] Following established directory structure?
- [ ] Using correct portal (super-admin vs tenant vs patient)?
- [ ] Importing from correct packages?

### Business Logic:
- [ ] Verifying entities belong to tenant before operations?
- [ ] Checking for conflicts (appointments, beds, etc.)?
- [ ] Generating unique identifiers (MRN, invoice numbers)?
- [ ] Updating related records (bed status, message status)?

---

## 📚 REFERENCE: Key Service Locations

### Shared Packages (@healthai/*):

```
packages/database/
├── prisma/
│   ├── schema.management.prisma     (Super-admin data)
│   └── schema.application.prisma    (Healthcare data)

packages/services/src/
├── integrations/
│   ├── adapters/
│   │   ├── whatsapp.ts
│   │   ├── twilio.ts
│   │   ├── openai.ts
│   │   └── ...
│   ├── integration-configuration-service.ts
│   └── integration-inheritance-service.ts
├── platform/
│   └── tenant-config-service.ts
├── appointment-service.ts
├── patient-service.ts
├── medical-record-service.ts
└── telehealth-service.ts

packages/ui/
└── components/
    ├── button.tsx
    ├── card.tsx
    └── ...
```

### Portal-Specific:

```
super-admin/
├── app/api/
│   ├── tenants/
│   ├── plans/
│   ├── licenses/
│   └── integration-templates/

tenant/
├── app/api/
│   ├── patients/
│   ├── appointments/
│   ├── billing/
│   ├── laboratory/
│   ├── pharmacy/
│   ├── messages/
│   └── integrations/
├── lib/
│   ├── services/
│   ├── integrations/
│   └── ai/

patient/
├── app/api/
│   ├── appointments/
│   ├── medical-records/
│   ├── prescriptions/
│   └── billing/
```

---

## 🆘 IF SOMETHING BREAKS

### Immediate Actions:

1. **STOP making more changes**
2. **Check console for errors** (browser DevTools)
3. **Identify which portal** (super-admin/tenant/patient)
4. **Check if tenant isolation present** in broken query
5. **Verify database client** is correct for portal
6. **Look for missing session checks**
7. **Review recent git changes**: `git diff`

### Common Fixes:

**Error: "tenantId is undefined"**
→ Add session check and get tenantId from session

**Error: "Patient not found"**
→ Add tenantId filter to patient query

**Error: "Cannot read property of undefined"**
→ Add null checks: `session?.user?.tenantId`

**Error: "Forbidden"**
→ Check role permissions

---

## 📖 WHEN TO UPDATE THIS FILE

Update AI_CONTEXT.md when:
- New critical pattern discovered
- Security issue identified
- New portal or major feature added
- Integration pattern changes
- Common mistake identified

Keep focused on PATTERNS, not implementations.

---

**Version**: 2.0  
**Maintained By**: Zenius IT Services  
**Last Comprehensive Review**: December 24, 2025

---

