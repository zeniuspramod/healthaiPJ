/**
 * DEPRECATED - Use the actual generator script instead
 * 
 * The domain generator has been moved to:
 *   apps/hospital/scripts/generate-domain.ts
 * 
 * Usage:
 *   npx ts-node apps/hospital/scripts/generate-domain.ts <domain-name>
 *   npx ts-node apps/hospital/scripts/generate-domain.ts <domain-name> --schema=ModelName
 * 
 * Examples:
 *   npx ts-node apps/hospital/scripts/generate-domain.ts patient
 *   npx ts-node apps/hospital/scripts/generate-domain.ts lab-order --schema=LabOrder
 * 
 * The generator creates:
 * 
 * Backend (packages/services/src/hospital/{domain}/):
 *   - {domain}.contract.ts   - Zod schemas and types
 *   - {domain}.errors.ts     - Error codes and classes
 *   - {domain}.repository.ts - Data access layer
 *   - {domain}.service.ts    - Business logic
 *   - index.ts               - Barrel exports
 * 
 * API Routes (apps/hospital/app/api/v1/{domain}/):
 *   - route.ts               - GET (list), POST (create)
 *   - [id]/route.ts          - GET, PUT, DELETE by ID
 * 
 * Frontend (apps/hospital/components/{domain}/):
 *   - {domain}-list.tsx      - List component with SWR
 *   - {domain}-form.tsx      - Form with react-hook-form + zod
 * 
 * Hooks (apps/hospital/lib/hooks/):
 *   - use-{domain}.ts        - SWR hooks for data fetching
 * 
 * Features:
 *   - Reads Prisma schema to extract actual fields
 *   - Generates India-specific validators
 *   - Includes security pattern placeholders
 *   - Enforces file size limits
 *   - DISHA/DPDP/UIDAI/OWASP compliance
 */

// This file is a template reference only.
// See apps/hospital/scripts/generate-domain.ts for the actual implementation.
// See apps/hospital/scripts/generators/ for the modular generator components.
