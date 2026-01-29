# Healthcare Portal System Documentation

This directory contains comprehensive design documentation for the three-portal healthcare system:

## Portals Overview

### 1. Super Admin Portal
- **Purpose**: System-wide administration and tenant management
- **Users**: System administrators
- **Key Features**: Tenant provisioning, database management, integration management

### 2. Tenant Portal  
- **Purpose**: Healthcare organization management
- **Users**: Healthcare administrators and staff
- **Key Features**: Patient management, appointments, billing, medical records

### 3. Patient Portal
- **Purpose**: Patient self-service interface
- **Users**: Patients
- **Key Features**: View medical records, appointments, lab results, messaging

## Documentation Structure

Each portal has its own detailed design documentation covering:
- Architecture overview
- Database schema
- API endpoints
- Components structure
- Authentication & authorization
- Integration points
- Security considerations

## Technology Stack

- **Frontend**: Next.js 14+ with TypeScript
- **Backend**: Next.js API routes
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: NextAuth.js
- **UI**: React with Tailwind CSS and shadcn/ui
- **Testing**: Vitest for unit tests

## System Architecture

The system follows a multi-tenant architecture where:
1. Super Admin Portal manages the entire system
2. Each tenant (healthcare organization) has its own isolated database
3. Patient Portal provides patient-facing functionality
4. All portals share common authentication patterns but maintain separation