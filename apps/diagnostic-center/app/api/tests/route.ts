import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDiagnosticTenantContext } from "@healthai/database";
import { withRateLimit, RateLimitPresets } from "@healthai/services";

/**
 * GET /api/tests
 * Fetch all tests, packages, and imaging services for tenant
 *
 * PWA: Cached with NetworkFirst strategy
 * Rate Limit: 60 requests/minute
 */
async function getHandler(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { db } = await getDiagnosticTenantContext(user.tenantId);

    // Fetch tests
    const tests = await db.labTest.findMany({
      where: {
        tenantId: user.tenantId,
        isActive: true,
      },
      select: {
        id: true,
        code: true,
        name: true,
        category: true,
        mrp: true,
        turnaroundTime: true,
        requiresFasting: true,
        morningOnly: true,
        parameters: {
          select: {
            id: true,
            name: true,
            unit: true,
            minValue: true,
            maxValue: true,
          },
        },
      },
      orderBy: {
        name: "asc",
      },
    });

    // Fetch packages
    const packages = await db.testPackage.findMany({
      where: {
        tenantId: user.tenantId,
        isActive: true,
      },
      select: {
        id: true,
        code: true,
        name: true,
        category: true,
        mrp: true,
        discountPercent: true,
        tests: {
          select: {
            test: {
              select: {
                name: true,
                requiresFasting: true,
                morningOnly: true,
              },
            },
          },
        },
      },
      orderBy: {
        name: "asc",
      },
    });

    // Format response
    const formattedTests = tests.map((test) => {
      // Synthesize backwards-compatible normalRange for parameters
      const parametersWithRange =
        test.parameters?.map((param) => {
          let normalRange = "-";

          if (param.minValue !== null && param.maxValue !== null) {
            normalRange = `${param.minValue} - ${param.maxValue} ${param.unit || ""}`;
          } else if (param.minValue !== null) {
            normalRange = `> ${param.minValue} ${param.unit || ""}`;
          } else if (param.maxValue !== null) {
            normalRange = `< ${param.maxValue} ${param.unit || ""}`;
          }

          return {
            ...param,
            normalRange: normalRange.trim(),
          };
        }) || [];

      return {
        id: test.id,
        type: "TEST",
        name: test.name,
        code: test.code,
        price: test.mrp,
        tat: `${test.turnaroundTime}h`,
        category: test.category,
        requiresFasting: test.requiresFasting,
        morningOnly: test.morningOnly,
        parameters: parametersWithRange,
      };
    });

    const formattedPackages = packages.map((pkg) => {
      // Package requires fasting if ANY test in it requires fasting
      const requiresFasting = pkg.tests.some((t) => t.test.requiresFasting);
      const morningOnly = pkg.tests.some((t) => t.test.morningOnly);

      return {
        id: pkg.id,
        type: "PACKAGE",
        name: pkg.name,
        code: pkg.code,
        price: pkg.mrp,
        tat: "24h", // Default for packages
        category: pkg.category,
        discount: pkg.discountPercent,
        testCount: pkg.tests.length,
        requiresFasting,
        morningOnly,
      };
    });

    // Fetch imaging services
    const imagingServices = await db.imagingService.findMany({
      where: {
        tenantId: user.tenantId,
        isActive: true,
      },
      select: {
        id: true,
        code: true,
        name: true,
        category: true,
        mrp: true,
        testingDuration: true,
        requiresFasting: true,
        morningOnly: true,
      },
      orderBy: {
        name: "asc",
      },
    });

    const formattedImaging = imagingServices.map((img) => ({
      id: img.id,
      type: "IMAGING",
      name: img.name,
      code: img.code,
      price: img.mrp,
      tat: `${img.testingDuration}min`,
      category: img.category,
      requiresFasting: img.requiresFasting,
      morningOnly: img.morningOnly,
    }));

    return NextResponse.json(
      [...formattedTests, ...formattedPackages, ...formattedImaging],
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      },
    );
  } catch (error: any) {
    console.error("Error fetching tests:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 },
    );
  }
}

export const GET = withRateLimit(getHandler, RateLimitPresets.general);
