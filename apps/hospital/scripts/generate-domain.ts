#!/usr/bin/env npx ts-node
/**
 * Hospital Portal Domain Generator
 *
 * Master script that generates all code for a domain entity:
 * - Backend: contract, errors, repository, service, API routes
 * - Frontend: list component, form component, SWR hooks
 *
 * Usage:
 *   npx ts-node scripts/generate-domain.ts <domain-name> [--schema=ModelName]
 *
 * Examples:
 *   npx ts-node scripts/generate-domain.ts patient
 *   npx ts-node scripts/generate-domain.ts appointment --schema=Appointment
 *   npx ts-node scripts/generate-domain.ts lab-order --schema=LabOrder
 *
 * Output Structure:
 *   apps/hospital/services/{domain}/
 *     ├── {domain}.contract.ts
 *     ├── {domain}.errors.ts
 *     ├── {domain}.repository.ts
 *     ├── {domain}.service.ts
 *     └── index.ts
 *   apps/hospital/app/api/v1/{domain}/
 *     ├── route.ts
 *     └── [id]/route.ts
 *   apps/hospital/components/{domain}/
 *     ├── {domain}-list.tsx
 *     └── {domain}-form.tsx
 *   apps/hospital/lib/hooks/
 *     └── use-{domain}.ts
 */

import * as path from "path";
import { GeneratorConfig, FILE_LIMITS } from "./generators/types";
import {
  toPascalCase,
  toCamelCase,
  toUpperSnake,
  ensureDir,
  writeFile,
} from "./generators/utils";
import { parsePrismaSchema } from "./generators/schema-parser";
import { generateContract } from "./generators/generate-contract";
import { generateErrors } from "./generators/generate-errors";
import { generateRepository } from "./generators/generate-repository";
import { generateService } from "./generators/generate-service";
import {
  generateApiRoute,
  generateApiRouteById,
} from "./generators/generate-api-route";
import { generateList } from "./generators/generate-list";
import { generateForm } from "./generators/generate-form";
import { generateHook } from "./generators/generate-hook";

// ============================================================================
// CONFIGURATION
// ============================================================================

const WORKSPACE_ROOT = path.resolve(__dirname, "../../..");
const HOSPITAL_APP_ROOT = path.resolve(__dirname, "..");
const SERVICES_PATH = path.join(HOSPITAL_APP_ROOT, "services");
const API_PATH = path.join(HOSPITAL_APP_ROOT, "app/api/v1");
const COMPONENTS_PATH = path.join(HOSPITAL_APP_ROOT, "components");
const HOOKS_PATH = path.join(HOSPITAL_APP_ROOT, "lib/hooks");

// ============================================================================
// MAIN
// ============================================================================

function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
    printUsage();
    process.exit(0);
  }

  const domainName = args[0].toLowerCase().replace(/_/g, "-");
  const schemaArg = args.find((a) => a.startsWith("--schema="));
  const schemaName = schemaArg
    ? schemaArg.split("=")[1]
    : toPascalCase(domainName);

  console.log("\n🏥 Hospital Portal Domain Generator");
  console.log("=====================================");
  console.log(`Domain: ${domainName}`);
  console.log(`Schema: ${schemaName}`);
  console.log("");

  // Parse schema to get fields
  const fields = parsePrismaSchema(schemaName);
  console.log(`📋 Found ${fields.length} fields in schema\n`);

  // Build config
  const config: GeneratorConfig = {
    name: domainName,
    pluralName: domainName + "s",
    pascalName: toPascalCase(domainName),
    upperName: toUpperSnake(domainName),
    camelName: toCamelCase(domainName),
    schemaName: toCamelCase(schemaName),
    fields,
  };

  // Create directories
  const servicePath = path.join(SERVICES_PATH, domainName);
  const apiPath = path.join(API_PATH, domainName);
  const apiByIdPath = path.join(apiPath, "[id]");
  const componentPath = path.join(COMPONENTS_PATH, domainName);

  ensureDir(servicePath);
  ensureDir(apiPath);
  ensureDir(apiByIdPath);
  ensureDir(componentPath);
  ensureDir(HOOKS_PATH);

  // Generate backend files
  console.log("📦 Generating Backend Files...");
  generateContract(config, path.join(servicePath, `${domainName}.contract.ts`));
  generateErrors(config, path.join(servicePath, `${domainName}.errors.ts`));
  generateRepository(
    config,
    path.join(servicePath, `${domainName}.repository.ts`),
  );
  generateService(config, path.join(servicePath, `${domainName}.service.ts`));
  generateServiceIndex(config, path.join(servicePath, "index.ts"));

  // Generate API routes
  console.log("\n🌐 Generating API Routes...");
  generateApiRoute(config, path.join(apiPath, "route.ts"));
  generateApiRouteById(config, path.join(apiByIdPath, "route.ts"));

  // Generate frontend files
  console.log("\n🎨 Generating Frontend Files...");
  generateList(config, path.join(componentPath, `${domainName}-list.tsx`));
  generateForm(config, path.join(componentPath, `${domainName}-form.tsx`));
  generateHook(config, path.join(HOOKS_PATH, `use-${domainName}.ts`));

  // Summary
  console.log("\n✅ Generation Complete!");
  console.log("\n📁 Generated Files:");
  console.log(`   Backend:    apps/hospital/services/${domainName}/`);
  console.log(`   API:        apps/hospital/app/api/v1/${domainName}/`);
  console.log(`   Components: apps/hospital/components/${domainName}/`);
  console.log(`   Hooks:      apps/hospital/lib/hooks/use-${domainName}.ts`);

  console.log("\n📝 Next Steps:");
  console.log("   1. Review generated files and customize business logic");
  console.log(
    "   2. Update apps/hospital/services/index.ts to export the new domain",
  );
  console.log("   3. Write tests for the service layer");
  console.log("   4. Add the domain to navigation");
  console.log("");
  console.log("✅ Security features already included:");
  console.log("   - Rate limiting (via @healthai/services)");
  console.log("   - Audit logging (via @/lib/security)");
  console.log("   - Input sanitization (via @/lib/security)");
  console.log("   - Tenant isolation (via repository layer)");
  console.log("");
}

// ============================================================================
// HELPERS
// ============================================================================

function generateServiceIndex(
  config: GeneratorConfig,
  outputPath: string,
): boolean {
  const { name, pascalName } = config;

  const content = `/**
 * ${pascalName} Domain Exports
 * 
 * NOTE: Only export client-safe code (contracts, errors, types)
 * Repository and Service must be imported directly in API routes
 * to avoid bundling server-side code in client components
 */

// Contract (client-safe)
export * from './${name}.contract'

// Errors (client-safe)
export * from './${name}.errors'

// DO NOT export Repository or Service here!
// Import them directly in API routes:
// import { ${pascalName}Service } from '@/services/${name}/${name}.service'
// import { ${pascalName}Repository } from '@/services/${name}/${name}.repository'
`;

  return writeFile(outputPath, content, 50);
}

function printUsage() {
  console.log(`
Hospital Portal Domain Generator

Usage:
  npx ts-node scripts/generate-domain.ts <domain-name> [options]

Arguments:
  domain-name    Name of the domain in kebab-case (e.g., patient, lab-order)

Options:
  --schema=NAME  Prisma model name if different from domain (e.g., --schema=LabOrder)
  --help, -h     Show this help message

Examples:
  npx ts-node scripts/generate-domain.ts patient
  npx ts-node scripts/generate-domain.ts appointment --schema=Appointment
  npx ts-node scripts/generate-domain.ts lab-order --schema=LabOrder

Generated Files:
  Backend (apps/hospital/services/{domain}/):
    - {domain}.contract.ts   - Zod schemas and types (max ${FILE_LIMITS.contract} lines)
    - {domain}.errors.ts     - Error codes and classes (max ${FILE_LIMITS.errors} lines)
    - {domain}.repository.ts - Data access layer (max ${FILE_LIMITS.repository} lines)
    - {domain}.service.ts    - Business logic (max ${FILE_LIMITS.service} lines)
    - index.ts               - Barrel exports

  API Routes (apps/hospital/app/api/v1/{domain}/):
    - route.ts               - GET (list), POST (create) (max ${FILE_LIMITS.apiRoute} lines)
    - [id]/route.ts          - GET, PUT, DELETE by ID (max ${FILE_LIMITS.apiRoute} lines)

  Frontend (apps/hospital/components/{domain}/):
    - {domain}-list.tsx      - List with SWR (max ${FILE_LIMITS.list} lines)
    - {domain}-form.tsx      - Form with react-hook-form (max ${FILE_LIMITS.form} lines)

  Hooks (apps/hospital/lib/hooks/):
    - use-{domain}.ts        - SWR hooks (max ${FILE_LIMITS.hook} lines)

Compliance:
  - DISHA: Audit logging placeholders, no PII in errors
  - DPDP: Consent management placeholders
  - UIDAI: Aadhaar encryption placeholders
  - OWASP: Input sanitization, rate limiting placeholders
`);
}

// Run
main();
