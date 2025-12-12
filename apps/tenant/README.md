# Zenius HealthAI - Tenant Portal

This is the Tenant Portal for the Zenius HealthAI Hospital Management System. This portal is used by hospital/clinic staff to manage patients, appointments, clinical operations, and tenant-specific features.

## Architecture

The Tenant Portal is an independent Next.js application that:
- Connects to the Tenant-Patient Shared Database (PostgreSQL)
- Supports both shared and isolated database deployment models
- Communicates with the Super Admin Portal via REST APIs for licenses and integrations
- Exposes REST APIs for the Super Admin Portal (metrics) and Patient Portal (clinical data)

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL database (Tenant-Patient Shared Database)
- Super Admin Portal running (for license/integration APIs)

### Installation

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` and configure:
- `DATABASE_URL`: Connection string to Tenant-Patient Shared Database
- `NEXTAUTH_SECRET`: Secret for NextAuth.js
- `NEXTAUTH_URL`: URL of this portal (e.g., http://localhost:3001)
- `SUPER_ADMIN_API_BASE_URL`: URL of Super Admin Portal
- `SUPER_ADMIN_API_KEY`: API key for calling Super Admin Portal
- `TENANT_ID`: Your tenant ID

3. Set up Prisma:
```bash
npm run prisma:generate
npm run prisma:migrate
```

4. Run the development server:
```bash
npm run dev
```

Open [http://localhost:3001](http://localhost:3001) with your browser.

## Features

- **Patient Management**: Complete patient records, demographics, medical history
- **Appointments**: Scheduling, calendar views, conflict detection
- **Clinical Records**: Medical records, assessments, treatment plans
- **Inpatient Management**: Admissions, wards, beds, transfers, discharges
- **Pharmacy**: Medication orders, dispensing, inventory management
- **Laboratory**: Lab orders, results, test management
- **Surgery**: Operation theater scheduling, surgical procedures
- **Telehealth**: Video consultations, virtual appointments
- **Communications**: Secure messaging between staff and patients
- **AI Assistant**: AI-powered clinical decision support

## Deployment Models

### Shared Database (Multi-Tenant)
- Multiple tenants share a single database
- Application-level isolation using tenantId filtering
- Cost-effective for small to medium customers

### Isolated Database (Dedicated)
- Each tenant has a dedicated database
- Physical isolation for maximum security
- Ideal for enterprise customers with regulatory requirements

## API Endpoints

### External APIs (for Super Admin Portal)
- `GET /api/external/metrics/usage` - Usage metrics
- `GET /api/external/metrics/analytics` - Analytics data
- `GET /api/external/metrics/health` - Health status

### External APIs (for Patient Portal)
- `GET /api/external/patients/:id/appointments` - Patient appointments
- `GET /api/external/patients/:id/records` - Medical records
- `GET /api/external/patients/:id/prescriptions` - Prescriptions
- `GET /api/external/patients/:id/lab-results` - Lab results

## Development

### Code Structure

```
tenant-portal/
├── app/                    # Next.js app directory
│   ├── api/               # API routes
│   ├── dashboard/         # Dashboard pages
│   └── login/             # Login page
├── components/            # React components
│   ├── ui/               # UI components
│   ├── appointments/     # Appointment components
│   ├── patients/         # Patient components
│   └── ...               # Other feature components
├── lib/                   # Utilities and services
│   ├── services/         # Business logic services
│   ├── validations/      # Zod validation schemas
│   ├── hooks/            # Custom React hooks
│   └── utils/            # Utility functions
└── prisma/               # Prisma schema and migrations
```

### Scripts

- `npm run dev` - Start development server on port 3001
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier
- `npm run prisma:generate` - Generate Prisma client
- `npm run prisma:migrate` - Run database migrations
- `npm run prisma:studio` - Open Prisma Studio

## License

Proprietary - Zenius HealthAI
