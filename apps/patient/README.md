# Patient Portal - HealthAI

A secure, patient-friendly portal for accessing medical records, scheduling appointments, and communicating with healthcare providers.

## Features

- **Secure Authentication**: Patient-only access with role-based security
- **Medical Records**: View medical history, lab results, and vital signs
- **Appointment Management**: Schedule, reschedule, and cancel appointments
- **Secure Messaging**: Communicate with healthcare providers
- **Prescription Management**: View active prescriptions and medication history
- **Lab Results**: Access test results with trend visualization
- **Billing**: View invoices and payment history
- **Profile Management**: Update contact information and preferences

## Architecture

The Patient Portal is part of the HealthAI portal separation architecture:

- **Independent Application**: Standalone Next.js app with its own deployment
- **Shared Database**: Uses the Tenant-Patient Shared Database with the Tenant Portal
- **Patient-Only Access**: Authenticates users with role='patient' only
- **API Integration**: Communicates with Tenant Portal for clinical data access

## Technology Stack

- **Framework**: Next.js 16 with App Router
- **Authentication**: NextAuth.js with patient-specific JWT claims
- **Database**: PostgreSQL (Tenant-Patient Shared Database)
- **ORM**: Prisma
- **UI**: Tailwind CSS with Radix UI components
- **Charts**: Recharts for data visualization
- **Validation**: Zod schemas
- **Testing**: Vitest

## Getting Started

### Prerequisites

- Node.js 18+ 
- PostgreSQL database (Tenant-Patient Shared Database)
- Environment variables configured

### Installation

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your database and API configurations
```

3. Run the development server:
```bash
npm run dev
```

The application will be available at `http://localhost:3002`.

### Environment Variables

```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/healthai_tenant_patient"

# NextAuth
NEXTAUTH_SECRET="your-nextauth-secret-here"
NEXTAUTH_URL="http://localhost:3002"

# API URLs
TENANT_API_BASE_URL="http://localhost:3001"
SUPER_ADMIN_API_BASE_URL="http://localhost:3000"
```

## Patient-Friendly Design

The Patient Portal features a calming, accessible design:

- **Calming Colors**: Teal primary color for a soothing experience
- **Large Touch Targets**: 44px minimum for mobile accessibility
- **Clear Typography**: Larger base font size and improved line spacing
- **Simple Language**: Patient-friendly terminology throughout
- **Accessibility**: WCAG compliant with proper focus indicators

## Security Features

- **Patient-Only Authentication**: Only users with role='patient' can access
- **Data Isolation**: Patients can only view their own medical records
- **Secure Communication**: All API calls use HTTPS and authentication
- **Session Management**: Automatic timeout and secure session handling
- **HIPAA Compliance**: Audit logging for all PHI access

## Development

### Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm test` - Run tests

### Project Structure

```
patient-portal/
├── app/                    # Next.js App Router pages
├── components/            # React components
│   ├── ui/               # Reusable UI components
│   └── charts/           # Data visualization components
├── lib/                  # Utilities and services
│   ├── utils/           # Helper functions
│   └── validations/     # Zod validation schemas
└── public/              # Static assets
```

## Deployment

The Patient Portal can be deployed independently:

1. **Build the application**:
```bash
npm run build
```

2. **Deploy to your platform** (Vercel, Docker, etc.)

3. **Configure environment variables** for production

4. **Set up database connection** to the Tenant-Patient Shared Database

## Contributing

1. Follow the existing code style and patterns
2. Write tests for new functionality
3. Ensure accessibility compliance
4. Use patient-friendly language in UI text
5. Test with actual patient workflows

## License

This project is part of the HealthAI Hospital Management System.