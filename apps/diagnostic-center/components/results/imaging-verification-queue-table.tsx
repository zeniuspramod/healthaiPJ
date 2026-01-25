"use client";

import { useState, useEffect } from "react";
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
} from "lucide-react";
import { ImagingReportReviewDialog } from "./imaging-report-review-dialog";
import { toast } from "sonner";

/**
 * Type Definitions
 */
interface ImagingVerificationQueueItem {
  id: string;
  orderNumber: string;
  patientName: string;
  mrn: string;
  services: string[];
  status: string;
  priority: string;
  submittedBy: string;
  submittedAt: string;
}

/**
 * ImagingVerificationQueueTable Component
 *
 * Purpose: Display imaging reports awaiting verification
 *
 * Features:
 * - Displays draft imaging reports in table format
 * - Shows patient info, order details, and actions
 * - Auto-refreshes every 30 seconds
 * - Supports verify and release actions
 *
 * Usage:
 * ```tsx
 * <ImagingVerificationQueueTable />
 * ```
 */
export function ImagingVerificationQueueTable() {
  // ==========================================================================
  // State Management
  // ==========================================================================

  const [queue, setQueue] = useState<ImagingVerificationQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<string | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  // ==========================================================================
  // Side Effects
  // ==========================================================================

  /**
   * Effect: Fetch verification queue on mount and set up auto-refresh
   * Runs: On component mount
   */
  useEffect(() => {
    fetchQueue();

    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchQueue, 30000);
    return () => clearInterval(interval);
  }, []);

  // ==========================================================================
  // Event Handlers
  // ==========================================================================

  /**
   * Fetch verification queue from API
   */
  const fetchQueue = async () => {
    try {
      const res = await fetch("/api/imaging-orders/verification-queue");
      if (res.ok) {
        const data = await res.json();

        // Transform data to match interface
        const transformedData = data.map((order: any) => ({
          id: order.id,
          orderNumber: order.orderNumber,
          patientName: `${order.patient.firstName} ${order.patient.lastName}`,
          mrn: order.patient.mrn,
          services: order.items.map((item: any) => item.serviceName),
          status: order.status,
          priority: order.priority,
          submittedBy: order.submittedBy || "Unknown", // Use submittedBy from API
          submittedAt: order.reportedAt || order.createdAt,
        }));

        setQueue(transformedData);
        setTotal(transformedData.length);
      }
    } catch (error) {
      console.error("Error fetching queue:", error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle release action
   *
   * @param reportId - Imaging order ID
   */
  const handleRelease = async (reportId: string) => {
    try {
      const res = await fetch(`/api/imaging-orders/${reportId}/release`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deliveryMode: "portal" }),
      });

      if (res.ok) {
        toast.success("Report released successfully");
        fetchQueue(); // Refresh queue
      } else {
        const error = await res.json();
        toast.error(error.error || "Failed to release report");
      }
    } catch (error) {
      console.error("Error releasing report:", error);
      toast.error("Failed to release report");
    }
  };

  // ==========================================================================
  // Helper Functions
  // ==========================================================================

  /**
   * Get status badge component
   */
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

  /**
   * Get priority badge component
   */
  const getPriorityBadge = (priority: string) => {
    if (priority === "urgent") {
      return (
        <Badge variant="destructive" className="gap-1">
          <AlertTriangle className="h-3 w-3" /> Urgent
        </Badge>
      );
    }
    return <Badge variant="outline">Normal</Badge>;
  };

  /**
   * Pagination handlers
   */
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1); // Reset to first page when page size changes
  };

  // Calculate paginated data
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedQueue = queue.slice(startIndex, endIndex);
  const totalPages = Math.ceil(total / pageSize);

  // ==========================================================================
  // Render Logic
  // ==========================================================================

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
            <span>Imaging Verification Queue</span>
            <Button variant="outline" size="sm" onClick={fetchQueue}>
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
                <TableHead>Order #</TableHead>
                <TableHead>Services</TableHead>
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
                    No imaging reports in verification queue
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
                      {item.orderNumber}
                    </TableCell>
                    <TableCell className="max-w-xs truncate">
                      {item.services.join(", ")}
                    </TableCell>
                    <TableCell>{getStatusBadge(item.status)}</TableCell>
                    <TableCell>{getPriorityBadge(item.priority)}</TableCell>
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
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
              isLoading={loading}
            />
          )}
        </CardContent>
      </Card>

      {selectedReport && (
        <ImagingReportReviewDialog
          reportId={selectedReport}
          open={!!selectedReport}
          onOpenChange={(open: boolean) => {
            if (!open) {
              setSelectedReport(null);
              fetchQueue(); // Refresh after closing
            }
          }}
        />
      )}
    </>
  );
}

export default ImagingVerificationQueueTable;
