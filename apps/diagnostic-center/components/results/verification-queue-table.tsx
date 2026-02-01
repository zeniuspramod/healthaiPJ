"use client";

import { useState } from "react";
import useSWR from "swr";
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@healthai/ui";
import { Badge, Button, Pagination } from "@healthai/ui";
import {
  FileText,
  CheckCircle,
  Send,
  AlertTriangle,
  Clock,
  AlertCircle as AlertCircleIcon,
  RefreshCw,
} from "lucide-react";
import { ReportReviewDialog } from "./report-review-dialog";
import { toast } from "sonner";

interface VerificationQueueItem {
  id: string;
  reportNumber: string;
  patientName: string;
  mrn: string;
  tests: string[];
  status: string;
  priority: string;
  submittedBy: string;
  submittedAt: string;
  hasCriticalValues: boolean;
}

/**
 * Fetcher function for SWR
 * Handles API calls and error responses
 */
const fetcher = async (url: string) => {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  return response.json();
};

export function VerificationQueueTable() {
  const [selectedReport, setSelectedReport] = useState<string | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Fetch data using SWR
  const {
    data: queue,
    error,
    isLoading: loading,
    mutate,
  } = useSWR<VerificationQueueItem[]>(
    "/api/results/verification-queue",
    fetcher,
    {
      refreshInterval: 30000, // Auto-refresh every 30 seconds
      revalidateOnFocus: false, // Don't refetch on window focus
      dedupingInterval: 5000, // Dedupe requests within 5 seconds
    },
  );

  // Derive total from queue data (no useEffect needed)
  const total = queue?.length || 0;

  const handleRelease = async (reportId: string) => {
    try {
      const res = await fetch(`/api/results/${reportId}/release`, {
        method: "POST",
      });

      if (res.ok) {
        toast.success("Report released successfully");
        mutate(); // Trigger SWR revalidation
      } else {
        toast.error("Failed to release report");
      }
    } catch (error) {
      console.error("Error releasing report:", error);
      toast.error("Failed to release report");
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "draft":
        return (
          <Badge variant="secondary" className="gap-1">
            <Clock className="h-3 w-3" /> Pending
          </Badge>
        );
      case "verified":
        return (
          <Badge variant="default" className="gap-1 bg-green-600">
            <CheckCircle className="h-3 w-3" /> Verified
          </Badge>
        );
      case "released":
        return (
          <Badge variant="outline" className="gap-1">
            <Send className="h-3 w-3" /> Released
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const getPriorityBadge = (priority: string, hasCritical: boolean) => {
    if (hasCritical || priority === "urgent") {
      return (
        <Badge variant="destructive" className="gap-1">
          <AlertTriangle className="h-3 w-3" /> Urgent
        </Badge>
      );
    }
    return <Badge variant="outline">Normal</Badge>;
  };

  // Calculate paginated data
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedQueue = queue?.slice(startIndex, endIndex) || [];
  const totalPages = Math.ceil(total / pageSize);

  // Error state
  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
          <AlertCircleIcon className="h-12 w-12 text-destructive" />
          <div className="text-center">
            <p className="text-sm font-medium text-destructive">
              Error loading verification queue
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

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">Loading...</div>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Verification Queue</span>
            <Button variant="outline" size="sm" onClick={() => mutate()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Patient</TableHead>
                <TableHead>MRN</TableHead>
                <TableHead>Report #</TableHead>
                <TableHead>Tests</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Submitted By</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedQueue.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="text-center text-muted-foreground py-8"
                  >
                    No reports in verification queue
                  </TableCell>
                </TableRow>
              ) : (
                paginatedQueue.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {item.patientName}
                    </TableCell>
                    <TableCell>{item.mrn}</TableCell>
                    <TableCell className="font-mono text-sm">
                      {item.reportNumber}
                    </TableCell>
                    <TableCell className="max-w-xs truncate">
                      {item.tests.join(", ")}
                    </TableCell>
                    <TableCell>{getStatusBadge(item.status)}</TableCell>
                    <TableCell>
                      {getPriorityBadge(item.priority, item.hasCriticalValues)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {item.submittedBy}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {item.status === "draft" && (
                          <Button
                            size="sm"
                            onClick={() => setSelectedReport(item.id)}
                            className="gap-2"
                          >
                            <FileText className="h-4 w-4" />
                            Review & Sign
                          </Button>
                        )}
                        {item.status === "verified" && (
                          <>
                            <Badge
                              variant="default"
                              className="gap-1 bg-green-600"
                            >
                              <CheckCircle className="h-3 w-3" /> Completed
                            </Badge>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleRelease(item.id)}
                              className="gap-2"
                            >
                              <Send className="h-4 w-4" />
                              Release
                            </Button>
                          </>
                        )}
                        {item.status === "released" && (
                          <Badge variant="outline" className="gap-1">
                            <CheckCircle className="h-3 w-3" /> Released
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {/* Pagination Controls */}
          {total > 0 && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              pageSize={pageSize}
              pageSizeOptions={[10, 25, 50, 100]}
              total={total}
              itemName="reports"
              onPageChange={(page) => setCurrentPage(page)}
              onPageSizeChange={(newPageSize) => {
                setPageSize(newPageSize);
                setCurrentPage(1);
              }}
              isLoading={loading}
            />
          )}
        </CardContent>
      </Card>

      {selectedReport && (
        <ReportReviewDialog
          reportId={selectedReport}
          open={!!selectedReport}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedReport(null);
              mutate(); // Refresh after closing
            }
          }}
        />
      )}
    </>
  );
}
