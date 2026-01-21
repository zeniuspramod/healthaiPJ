import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { HomeCollectionService } from "@healthai/services";

export async function GET(request: NextRequest) {
  try {
    // Authentication check would go here
    // const session = await getServerSession()

    const { searchParams } = new URL(request.url);

    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const areaCode = searchParams.get("areaCode");
    const phlebotomistId = searchParams.get("phlebotomistId");

    if (!startDate || !endDate) {
      return NextResponse.json(
        { error: "Start date and end date are required" },
        { status: 400 },
      );
    }

    const homeCollectionService = new HomeCollectionService();

    const metrics = await HomeCollectionService.getMetrics(
      "default-tenant", // TODO: Get from session
      {
        dateRange: {
          start: new Date(startDate),
          end: new Date(endDate),
        },
        areaCode: areaCode || undefined,
        phlebotomistId: phlebotomistId || undefined,
      },
    );

    // Generate CSV
    const csvRows: string[] = [];

    // Header
    csvRows.push("Home Collection Metrics Report");
    csvRows.push(`Period: ${startDate} to ${endDate}`);
    csvRows.push("");

    // Summary
    csvRows.push("SUMMARY");
    csvRows.push("Metric,Value");
    csvRows.push(`Total Collections,${metrics.totalCollections}`);
    csvRows.push(`Completed Collections,${metrics.completedCollections}`);
    csvRows.push(`Cancelled Collections,${metrics.cancelledCollections}`);
    csvRows.push(`Cancellation Rate,${metrics.cancellationRate.toFixed(2)}%`);
    csvRows.push(
      `Avg Collections Per Route,${metrics.averageCollectionsPerRoute.toFixed(2)}`,
    );
    csvRows.push(
      `Avg Time Per Collection,${metrics.averageTimePerCollection.toFixed(2)} minutes`,
    );
    csvRows.push("");

    // Status Breakdown
    csvRows.push("STATUS BREAKDOWN");
    csvRows.push("Status,Count");
    csvRows.push(`Scheduled,${metrics.statusBreakdown.scheduled}`);
    csvRows.push(`En Route,${metrics.statusBreakdown.en_route}`);
    csvRows.push(`Collected,${metrics.statusBreakdown.collected}`);
    csvRows.push(`Completed,${metrics.statusBreakdown.completed}`);
    csvRows.push(`Cancelled,${metrics.statusBreakdown.cancelled}`);
    csvRows.push("");

    // Phlebotomist Performance
    csvRows.push("PHLEBOTOMIST PERFORMANCE");
    csvRows.push("Phlebotomist,Collections Completed,Avg Time (min)");
    metrics.phlebotomistPerformance.forEach((perf: any) => {
      csvRows.push(
        `${perf.name},${perf.collectionsCompleted},${perf.averageTime.toFixed(2)}`,
      );
    });
    csvRows.push("");

    // Area Breakdown
    csvRows.push("AREA BREAKDOWN");
    csvRows.push("Area,Pincode,Total Collections,Completed");
    metrics.areaBreakdown.forEach((area: any) => {
      csvRows.push(
        `${area.areaName},${area.areaCode},${area.totalCollections},${area.completedCollections}`,
      );
    });

    const csv = csvRows.join("\n");

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="home-collection-metrics-${startDate}-to-${endDate}.csv"`,
      },
    });
  } catch (error: any) {
    console.error("Error exporting metrics:", error);
    return NextResponse.json(
      { error: error.message || "Failed to export metrics" },
      { status: 500 },
    );
  }
}
