/**
 * Released Reports Table Component
 *
 * MANDATORY: Follows component-template.tsx structure
 */

"use client";

import { useState, useMemo } from "react";
import useSWR from "swr";
// MANDATORY: Import UI components from shared package
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Badge,
  Button,
  Pagination,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
// MANDATORY: Import icons from shared package
import {
  FileText,
  Camera,
  Eye,
  Send,
  AlertCircle,
  RefreshCw,
  Search,
  Calendar,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { ReportReviewDialog } from "../results/report-review-dialog";
import { ImagingReportReviewDialog } from "../results/imaging-report-review-dialog";
import { ResendReportDialog } from "./resend-report-dialog";
import { DateRangeFilter } from "./date-range-filter";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 */
interface ReleasedReportsTableProps {
  // No props needed - standalone component
}

/**
 * Released report interface
 */
interface ReleasedReport {
  id: string;
  reportNumber: string;
  reportDate: string;
  status: "released";
  type: "lab" | "imaging";
  patient: {
    id: string;
    firstName: string;
    lastName: string;
    mrn: string;
    dateOfBirth: string;
    phone: string;
    email: string | null;
  };
  testsOrScans: string[];
  releasedAt: string;
  releasedBy: string;
  deliveryMode: string;
  hasCriticalValues?: boolean;
}

/**
 * API response interface
 */
interface ReleasedReportsResponse {
  reports: ReleasedReport[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Fetcher function for SWR
 */
const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  return response.json();
};

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * ReleasedReportsTable Component
 *
 * Purpose: Display all released reports (lab and imaging) with filtering and pagination
 *
 * Features:
 * - View all released reports in unified table
 * - Filter by date range, report type, and patient search
 * - Paginated results with configurable page size
 * - View individual reports
 * - Resend reports via WhatsApp/SMS/Email
 * - Auto-refresh every 30 seconds
 *
 * Usage:
 * ```tsx
 * <ReleasedReportsTable />
 * ```
 */
export function ReleasedReportsTable({}: ReleasedReportsTableProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Filter state
  const [reportType, setReportType] = useState<"all" | "lab" | "imaging">(
    "all",
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  // Dialog state
  const [selectedLabReport, setSelectedLabReport] = useState<string | null>(
    null,
  );
  const [selectedImagingReport, setSelectedImagingReport] = useState<
    string | null
  >(null);
  const [resendReport, setResendReport] = useState<ReleasedReport | null>(null);

  // ==========================================================================
  // SECTION 4: DATA FETCHING (SWR)
  // ==========================================================================

  /**
   * Build API URL with filters
   */
  const apiUrl = useMemo(() => {
    const params = new URLSearchParams();
    params.append("page", currentPage.toString());
    params.append("pageSize", pageSize.toString());
    params.append("type", reportType);

    if (startDate) params.append("startDate", startDate);
    if (endDate) params.append("endDate", endDate);
    if (searchTerm) params.append("search", searchTerm);

    return `/api/reports/released?${params}`;
  }, [currentPage, pageSize, reportType, startDate, endDate, searchTerm]);

  /**
   * Fetch reports with SWR
   */
  const { data, error, isLoading, mutate } = useSWR<ReleasedReportsResponse>(
    apiUrl,
    fetcher,
    {
      refreshInterval: 30000, // Auto-refresh every 30 seconds
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    },
  );

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle view report
   */
  const handleViewReport = (report: ReleasedReport) => {
    if (report.type === "lab") {
      setSelectedLabReport(report.id);
    } else {
      setSelectedImagingReport(report.id);
    }
  };

  /**
   * Handle resend report
   */
  const handleResendReport = (report: ReleasedReport) => {
    setResendReport(report);
  };

  /**
   * Handle clear filters
   */
  const handleClearFilters = () => {
    setReportType("all");
    setSearchTerm("");
    setStartDate("");
    setEndDate("");
    setCurrentPage(1);
  };

  /**
   * Handle date range change
   */
  const handleDateRangeChange = (start: string, end: string) => {
    setStartDate(start);
    setEndDate(end);
    setCurrentPage(1);
  };

  /**
   * Handle refresh
   */
  const handleRefresh = () => {
    mutate();
    toast.success("Reports refreshed");
  };

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS (Private)
  // ==========================================================================

  /**
   * Get report type badge
   */
  const getTypeBadge = (type: "lab" | "imaging") => {
    if (type === "lab") {
      return (
        <Badge variant="default" className="gap-1">
          <FileText className="h-3 w-3" /> Lab
        </Badge>
      );
    }
    return (
      <Badge variant="secondary" className="gap-1">
        <Camera className="h-3 w-3" /> Imaging
      </Badge>
    );
  };

  /**
   * Get delivery mode badge
   */
  const getDeliveryBadge = (mode: string) => {
    const colors: Record<string, string> = {
      whatsapp: "bg-green-600",
      sms: "bg-blue-600",
      email: "bg-purple-600",
      portal: "bg-gray-600",
    };

    return (
      <Badge className={colors[mode] || "bg-gray-600"}>
        {mode.charAt(0).toUpperCase() + mode.slice(1)}
      </Badge>
    );
  };

  /**
   * Format patient name
   */
  const formatPatientName = (patient: ReleasedReport["patient"]) => {
    return `${patient.firstName} ${patient.lastName}`;
  };

  /**
   * Format date
   */
  const formatDate = (dateString: string) => {
    if (!dateString) return "N/A";
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "Invalid Date";
      return format(date, "dd MMM yyyy, HH:mm");
    } catch (error) {
      return "Invalid Date";
    }
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  // Error state
  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <div className="text-center">
            <p className="text-sm font-medium text-destructive">
              Error loading released reports
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {error.message}
            </p>
          </div>
          <Button onClick={() => mutate()} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Released Reports</CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isLoading}
            >
              <RefreshCw
                className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Filters Section */}
          <div className="flex flex-col gap-4 p-4 bg-muted/50 rounded-lg">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Report Type Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Report Type</label>
                <Select
                  value={reportType}
                  onValueChange={(value: any) => {
                    setReportType(value);
                    setCurrentPage(1);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Reports</SelectItem>
                    <SelectItem value="lab">Lab Results</SelectItem>
                    <SelectItem value="imaging">Imaging Reports</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Date Range Filter */}
              <div className="md:col-span-2">
                <DateRangeFilter
                  startDate={startDate}
                  endDate={endDate}
                  onChange={handleDateRangeChange}
                />
              </div>

              {/* Search Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Search Patient</label>
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Name or MRN..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="pl-8"
                  />
                </div>
              </div>
            </div>

            {/* Clear Filters Button */}
            {(reportType !== "all" || searchTerm || startDate || endDate) && (
              <div className="flex justify-end">
                <Button variant="ghost" size="sm" onClick={handleClearFilters}>
                  Clear Filters
                </Button>
              </div>
            )}
          </div>

          {/* Table */}
          {isLoading ? (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-2">Loading reports...</span>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Patient</TableHead>
                    <TableHead>MRN</TableHead>
                    <TableHead>DOB</TableHead>
                    <TableHead>Report #</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Tests/Scans</TableHead>
                    <TableHead>Released</TableHead>
                    <TableHead>Sent Via</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {!data || data.reports.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={9}
                        className="text-center text-muted-foreground py-8"
                      >
                        No released reports found
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.reports.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell className="font-medium">
                          {formatPatientName(report.patient)}
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {report.patient.mrn}
                        </TableCell>
                        <TableCell className="text-sm">
                          {report.patient.dateOfBirth
                            ? format(
                                new Date(report.patient.dateOfBirth),
                                "dd MMM yyyy",
                              )
                            : "N/A"}
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {report.reportNumber}
                        </TableCell>
                        <TableCell>{getTypeBadge(report.type)}</TableCell>
                        <TableCell className="max-w-xs">
                          <div className="truncate text-sm">
                            {report.testsOrScans.join(", ") || "N/A"}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">
                          <div>{formatDate(report.releasedAt)}</div>
                          <div className="text-xs text-muted-foreground">
                            by {report.releasedBy}
                          </div>
                        </TableCell>
                        <TableCell>
                          {getDeliveryBadge(report.deliveryMode)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleViewReport(report)}
                              className="gap-2"
                            >
                              <Eye className="h-4 w-4" />
                              View
                            </Button>
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => handleResendReport(report)}
                              className="gap-2"
                            >
                              <Send className="h-4 w-4" />
                              Resend
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>

              {/* Pagination - Always visible when there are reports */}
              {data && data.total > 0 && (
                <Pagination
                  currentPage={data.page}
                  totalPages={data.totalPages}
                  pageSize={data.pageSize}
                  pageSizeOptions={[10, 25, 50, 100]}
                  total={data.total}
                  itemName="reports"
                  onPageChange={setCurrentPage}
                  onPageSizeChange={(newPageSize) => {
                    setPageSize(newPageSize);
                    setCurrentPage(1);
                  }}
                  isLoading={isLoading}
                  isError={!!error}
                  error={error}
                  onRetry={() => mutate()}
                />
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Lab Report Review Dialog */}
      {selectedLabReport && (
        <ReportReviewDialog
          reportId={selectedLabReport}
          open={!!selectedLabReport}
          onOpenChange={(open) => {
            if (!open) setSelectedLabReport(null);
          }}
        />
      )}

      {/* Imaging Report Review Dialog */}
      {selectedImagingReport && (
        <ImagingReportReviewDialog
          reportId={selectedImagingReport}
          open={!!selectedImagingReport}
          onOpenChange={(open: boolean) => {
            if (!open) setSelectedImagingReport(null);
          }}
        />
      )}

      {/* Resend Report Dialog */}
      {resendReport && (
        <ResendReportDialog
          report={resendReport}
          open={!!resendReport}
          onOpenChange={(open) => {
            if (!open) setResendReport(null);
          }}
          onSuccess={() => {
            mutate();
            setResendReport(null);
          }}
        />
      )}
    </>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default ReleasedReportsTable;

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [x] Section 1: Type definitions complete
// [x] Section 2: Component definition complete
// [x] Section 3: State management implemented
// [x] Section 4: Data fetching with SWR
// [x] Section 5: Event handlers implemented
// [x] Section 6: Helper functions
// [x] Section 7: Render logic complete
// [x] Section 8: Export statement
// [x] Uses @healthai/ui components
// [x] No custom UI components
// [x] TypeScript strict mode
// [x] Proper error handling
// [x] Loading states
// [x] Pagination always visible
// [x] Responsive design (Tailwind)
