import { DiagnosticClient } from "@healthai/database";

/**
 * Generate tenant-specific prefix from tenant name
 */
function generateTenantPrefix(tenantName: string): string {
  const consonants = tenantName.toUpperCase().replace(/[AEIOU\s\-_]/g, "");

  if (consonants.length >= 3) {
    return consonants.substring(0, 3);
  }

  // Fallback: use first 3 alphanumeric characters
  const alphanumeric = tenantName.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return alphanumeric.substring(0, 3).padEnd(3, "X");
}

/**
 * Generate next MRN for a diagnostic center tenant
 * Uses DiagnosticClient for diagnostic database
 */
export async function generateDiagnosticMRN(
  db: DiagnosticClient,
  tenantId: string,
  tenantName: string,
): Promise<string> {
  const prefix = generateTenantPrefix(tenantName);

  // Find the last patient for this tenant to get the next sequence number
  const lastPatient = await db.patient.findFirst({
    where: {
      tenantId,
      mrn: {
        startsWith: prefix,
      },
    },
    orderBy: { createdAt: "desc" },
    select: { mrn: true },
  });

  let sequenceNumber = 1;

  if (lastPatient?.mrn) {
    // Extract sequence number from MRN (format: PREFIX-NNNNNN)
    const parts = lastPatient.mrn.split("-");
    if (parts.length === 2) {
      const lastSequence = parseInt(parts[1], 10);
      if (!isNaN(lastSequence)) {
        sequenceNumber = lastSequence + 1;
      }
    }
  }

  // Format: PREFIX-NNNNNN (6 digits, zero-padded)
  const mrn = `${prefix}-${sequenceNumber.toString().padStart(6, "0")}`;

  return mrn;
}

/**
 * Validate MRN format (diagnostic)
 */
export function isValidDiagnosticMRNFormat(mrn: string): boolean {
  const mrnRegex = /^[A-Z0-9]{3}-\d{6}$/;
  return mrnRegex.test(mrn);
}

/**
 * Check if MRN is unique in diagnostic database
 */
export async function isDiagnosticMRNUnique(
  db: DiagnosticClient,
  mrn: string,
): Promise<boolean> {
  const existingPatient = await db.patient.findUnique({
    where: { mrn },
    select: { id: true },
  });

  return !existingPatient;
}
