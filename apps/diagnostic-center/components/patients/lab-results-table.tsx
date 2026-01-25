/**
 * Lab Results Table Component
 *
 * Purpose: Display patient's lab results in a table format with pagination and filters
 *
 * Features:
 * - Shows lab result details (test name, date, result, status)
 * - Pagination controls (default 10 per page)
 * - Date range filtering
 * - Links to result details
 */

"use client";

import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@healthai/ui";
import { Badge } from "@healthai/ui";
import { Button } from "@healthai/ui";
import { Input } from "@healthai/ui";
import { Label } from "@healthai/ui";
import {
  FileText,
  Eye,
  Download,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { format } from "date-fns";
import Link from "next/link";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

interface LabResult {
  id: string;
  reportDate?: string | Date;
  status?: string;
  pdfUrl?: string;
  orderId?: string;
  createdAt: string | Date;
  order?: {
    id: string;
    orderNumber: string;
    items?: Array<{
      name: string;
    }>;
  };
}

interface LabResultsTableProps {
  labResults: LabResult[];
  patientId: string;
}

// ============================================================================
// SECTION 2: HELPER FUNCTIONS
// ============================================================================

/**
 * Get badge variant based on result status
 */
const getStatusBadgeVariant = (
  status?: string,
): "default" | "secondary" | "destructive" | "outline" => {
  if (!status) return "outline";

  switch (status.toLowerCase()) {
    case "verified":
    case "completed":
      return "default";
    case "pending":
      return "secondary";
    case "abnormal":
      return "destructive";
    default:
      return "outline";
  }
};

// ============================================================================
// SECTION 3: COMPONENT DEFINITION
// ============================================================================

/**
 * LabResultsTable Component
 *
 * Displays patient's lab results in a table format with pagination and date filters
 */
export function LabResultsTable({
  labResults,
  patientId,
}: LabResultsTableProps) {
  // ==========================================================================
  // SECTION 4: STATE MANAGEMENT
  // ==========================================================================

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  // ==========================================================================
  // SECTION 5: COMPUTED VALUES
  // ==========================================================================

  /**
   * Filter results by date range
   */
  const filteredResults = useMemo(() => {
    if (!labResults) return [];

    return labResults.filter((result) => {
      const resultDate = new Date(result.reportDate || result.createdAt);

      if (startDate && resultDate < new Date(startDate)) return false;
      if (endDate && resultDate > new Date(endDate)) return false;

      return true;
    });
  }, [labResults, startDate, endDate]);

  /**
   * Paginate filtered results
   */
  const paginatedResults = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filteredResults.slice(startIndex, endIndex);
  }, [filteredResults, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredResults.length / pageSize);

  // ==========================================================================
  // SECTION 6: EVENT HANDLERS
  // ==========================================================================

  /**
   * Handle page change
   */
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  /**
   * Handle filter reset
   */
  const handleResetFilters = () => {
    setStartDate("");
    setEndDate("");
    setCurrentPage(1);
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC
  // ==========================================================================

  // Early return for empty state
  if (!labResults || labResults.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Lab Results & Reports</CardTitle>
        </CardHeader>
        <CardContent className="py-12 text-center">
          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No lab results found</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Lab Results & Reports</CardTitle>
        <p className="text-sm text-muted-foreground">
          Showing {paginatedResults.length} of {filteredResults.length} lab
          result{filteredResults.length !== 1 ? "s" : ""}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Date Filters */}
        <div className="flex gap-4 items-end">
          <div className="space-y-2">
            <Label htmlFor="startDate">Start Date</Label>
            <Input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-40"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="endDate">End Date</Label>
            <Input
              id="endDate"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-40"
            />
          </div>
          {(startDate || endDate) && (
            <Button variant="outline" onClick={handleResetFilters}>
              Reset Filters
            </Button>
          )}
        </div>

        {/* Table */}
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Test Name</TableHead>
                <TableHead>Result Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedResults.map((result) => {
                // Get test names from the order items
                const testNames =
                  result.order?.items?.map((item) => item.name).join(", ") ||
                  "Lab Result";

                return (
                  <TableRow key={result.id}>
                    <TableCell className="font-medium">{testNames}</TableCell>
                    <TableCell>
                      {result.reportDate
                        ? format(new Date(result.reportDate), "PPP")
                        : format(new Date(result.createdAt), "PPP")}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(result.status)}>
                        {result.status || "Pending"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {result.pdfUrl && (
                          <Button variant="ghost" size="sm" asChild>
                            <a
                              href={result.pdfUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Download className="h-4 w-4" />
                            </a>
                          </Button>
                        )}
                        {(result.orderId || result.order?.id) && (
                          <Button variant="ghost" size="sm" asChild>
                            <Link
                              href={`/dashboard/orders/${result.orderId || result.order?.id}`}
                            >
                              <Eye className="h-4 w-4" />
                            </Link>
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {/* Pagination Controls - Always displayed */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {currentPage} of {Math.max(1, totalPages)}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default LabResultsTable;
