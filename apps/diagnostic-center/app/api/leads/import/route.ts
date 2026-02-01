import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  LeadService,
  CSVImportService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * File upload validation schema
 */
const ImportLeadsSchema = z.object({
  file: z
    .instanceof(File)
    .refine(
      (file) => file.type === "text/csv" || file.name.endsWith(".csv"),
      "File must be a CSV file",
    )
    .refine(
      (file) => file.size <= 5 * 1024 * 1024,
      "File size must be less than 5MB",
    )
    .refine((file) => file.size > 0, "File cannot be empty"),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

type ImportLeadsData = z.infer<typeof ImportLeadsSchema>;

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/leads/import
 *
 * Description: Import leads from CSV file
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenant context
 *
 * Request:
 * - Body: multipart/form-data with 'file' field (CSV file, max 5MB)
 *
 * Response:
 * - 200: { batchId, totalRows, successCount, errorCount, duplicateCount, errors }
 * - 400: Validation error (invalid file type/size)
 * - 401: Unauthorized
 * - 500: Server error
 *
 * PWA: No cache
 * Rate Limit: 30 requests per 15 minutes (userManagement preset - file upload)
 */
async function importLeadsHandler(req: NextRequest): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required for protected routes)
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input (Required)
  // ------------------------------------------------------------------------
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const validation = ImportLeadsSchema.safeParse({ file });
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const validatedFile = validation.data.file;
    const tenantId = user.tenantId;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------

    // Parse CSV
    const parseResult = await CSVImportService.parseCSV(validatedFile, {
      requiredColumns: ["firstName", "lastName", "phone"],
      optionalColumns: [
        "email",
        "age",
        "gender",
        "city",
        "pincode",
        "interestedTests",
        "budget",
        "notes",
      ],
      validators: {
        email: (val) => !val || CSVImportService.isValidEmail(val),
        phone: CSVImportService.isValidPhone,
      },
    });

    // Create import batch
    const batch = await LeadService.createImportBatch(tenantId, {
      fileName: validatedFile.name,
      totalRows: parseResult.totalRows,
      importedBy: user.id!,
    });

    let successCount = 0;
    let duplicateCount = 0;

    if (parseResult.data.length > 0) {
      // Check for duplicates
      const existingLeads = await LeadService.checkDuplicates(
        tenantId,
        parseResult.data.map((d) => ({ phone: d.phone, email: d.email })),
      );

      // Filter out duplicates
      const { duplicates, unique } = CSVImportService.detectDuplicates(
        parseResult.data,
        existingLeads,
        ["phone"],
      );

      duplicateCount = duplicates.length;

      // Bulk create unique leads
      if (unique.length > 0) {
        const leadsToCreate = unique.map((lead) => ({
          ...lead,
          phone: CSVImportService.normalizePhone(lead.phone),
          whatsappNumber: lead.phone
            ? CSVImportService.normalizePhone(lead.phone)
            : undefined,
          age: lead.age ? parseInt(lead.age, 10) : undefined,
          interestedTests: lead.interestedTests
            ? lead.interestedTests.split(",").map((t: string) => t.trim())
            : [],
          interestedPackages: [],
          source: "manual_upload",
          importBatchId: batch.id,
          importedAt: new Date(),
          importedBy: user.id!,
        }));

        const result = await LeadService.bulkCreateLeads(
          tenantId,
          leadsToCreate,
        );
        successCount = result.count;
      }
    }

    // Update batch stats
    await LeadService.updateImportBatch(tenantId, batch.id, {
      successCount,
      errorCount: parseResult.errors.length,
      duplicateCount,
      errors: parseResult.errors.length > 0 ? parseResult.errors : null,
    });

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json({
      batchId: batch.id,
      totalRows: parseResult.totalRows,
      successCount,
      errorCount: parseResult.errors.length,
      duplicateCount,
      errors: parseResult.errors,
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Lead import error:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to import leads" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

export const POST = withRateLimit(
  importLeadsHandler,
  RateLimitPresets.userManagement,
);
