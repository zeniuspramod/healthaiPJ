"use client";

import { useState, useEffect } from "react";
import useSWR from "swr";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Button,
} from "@healthai/ui";
import {
  CheckCircle,
  Loader2,
  Undo2,
  History,
  Printer,
  Image as ImageIcon,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { Textarea, Badge } from "@healthai/ui";

/**
 * Type Definitions
 */
interface ImagingReportReviewDialogProps {
  reportId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ImagingReportData {
  id: string;
  orderNumber: string;
  status: string;
  priority: string;
  findings: string;
  impression: string;
  imageUrls: string[];
  reportedAt: string;
  patient: {
    firstName: string;
    lastName: string;
    mrn: string;
    gender: string;
    dateOfBirth: string;
  };
  referringProvider?: {
    name: string;
  };
  items: Array<{
    serviceName: string;
  }>;
  tenant?: {
    name: string;
    address: string;
    phone: string;
    email: string;
    gstin: string;
    logoUrl: string | null;
  };
}

interface ImagingHistoryItem {
  id: string;
  status: string;
  createdAt: string;
  reason?: string;
  changedBy?: string;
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

/**
 * ImagingReportReviewDialog Component
 *
 * Purpose: Display full imaging report for review and verification
 *
 * Features:
 * - Displays findings, impression, and images
 * - Shows patient and order information
 * - Supports verify and reject actions
 * - Shows report history
 *
 * Usage:
 * ```tsx
 * <ImagingReportReviewDialog
 *   reportId="order-id"
 *   open={true}
 *   onOpenChange={setOpen}
 * />
 * ```
 */
export function ImagingReportReviewDialog({
  reportId,
  open,
  onOpenChange,
}: ImagingReportReviewDialogProps) {
  // ==========================================================================
  // Data Fetching with SWR
  // ==========================================================================

  // Fetch report data using SWR
  const {
    data,
    error,
    isLoading: loading,
  } = useSWR<ImagingReportData>(
    open && reportId ? `/api/imaging-orders/${reportId}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 10000, // 10s deduping
    },
  );

  // ==========================================================================
  // State Management
  // ==========================================================================

  const [verifying, setVerifying] = useState(false);
  const [rejecting, setRejecting] = useState(false);

  // Rejection State
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  // History State
  const [showHistory, setShowHistory] = useState(false);

  // Fetch history data using SWR
  const { data: historyData = [], isLoading: loadingHistory } = useSWR<
    ImagingHistoryItem[]
  >(
    showHistory && reportId ? `/api/imaging-orders/${reportId}/history` : null,
    fetcher,
    {
      revalidateOnFocus: false,
    },
  );

  // ==========================================================================
  // Side Effects
  // ==========================================================================

  /**
   * Effect: Cleanup rejection state when reject dialog closes
   * Runs: When showRejectDialog changes
   */
  useEffect(() => {
    if (!showRejectDialog) {
      setRejectionReason("");
    }
  }, [showRejectDialog]);

  // ==========================================================================
  // Event Handlers
  // ==========================================================================

  /**
   * Handle verify and sign action
   */
  const handleVerifySign = async () => {
    setVerifying(true);
    try {
      const res = await fetch(`/api/imaging-orders/${reportId}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify" }),
      });

      if (res.ok) {
        toast.success("Report verified and signed successfully");
        onOpenChange(false);
      } else {
        const error = await res.json();
        toast.error(error.error || "Failed to verify report");
      }
    } catch (error) {
      console.error("Error verifying report:", error);
      toast.error("Failed to verify report");
    } finally {
      setVerifying(false);
    }
  };

  /**
   * Handle reject action
   */
  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      toast.error("Please provide a reason for rejection");
      return;
    }

    setRejecting(true);
    try {
      const res = await fetch(`/api/imaging-orders/${reportId}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reject",
          reason: rejectionReason,
        }),
      });

      if (res.ok) {
        toast.success("Report returned to technician");
        setShowRejectDialog(false);
        onOpenChange(false);
      } else {
        const error = await res.json();
        toast.error(error.error || "Failed to reject report");
      }
    } catch (error) {
      console.error("Error rejecting report:", error);
      toast.error("Failed to reject report");
    } finally {
      setRejecting(false);
    }
  };

  /**
   * Handle print action
   */
  const handlePrint = () => {
    window.print();
  };

  // ==========================================================================
  // Helper Functions
  // ==========================================================================

  /**
   * Calculate patient age from date of birth
   */
  const calculateAge = (dateOfBirth: string): string => {
    if (!dateOfBirth) return "N/A";
    const age = Math.floor(
      (new Date().getTime() - new Date(dateOfBirth).getTime()) /
        (1000 * 60 * 60 * 24 * 365),
    );
    return `${age} Years`;
  };

  // ==========================================================================
  // Render Logic
  // ==========================================================================

  // Error state
  if (error) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Error Loading Report</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center justify-center py-12 space-y-4">
            <AlertCircle className="h-12 w-12 text-destructive" />
            <p className="text-sm text-muted-foreground">{error.message}</p>
            <Button onClick={() => window.location.reload()} variant="outline">
              Try Again
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (loading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Loading Report...</DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!data) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-6xl w-[95vw] h-[90vh] flex flex-col p-0 gap-0">
          {/* Header */}
          <div className="px-6 py-4 border-b flex justify-between items-start bg-muted/20">
            <div className="flex gap-4">
              {/* Logo */}
              {data.tenant?.logoUrl && (
                <div className="w-20 h-20 flex-shrink-0">
                  <img
                    src={data.tenant.logoUrl}
                    alt="Center Logo"
                    className="w-full h-full object-contain"
                  />
                </div>
              )}

              {/* Tenant and Patient Information */}
              <div>
                <DialogTitle className="text-xl">
                  Review Imaging Report: {data.orderNumber}
                </DialogTitle>
                <div className="mt-2 text-sm text-muted-foreground">
                  {data.tenant && (
                    <>
                      <p className="font-bold text-foreground text-lg">
                        {data.tenant.name}
                      </p>
                      {data.tenant.address && <p>{data.tenant.address}</p>}
                      {data.tenant.gstin && <p>GSTIN: {data.tenant.gstin}</p>}
                      {data.tenant.phone && <p>Phone: {data.tenant.phone}</p>}
                      {data.tenant.email && <p>Email: {data.tenant.email}</p>}
                      <div className="mt-2 pt-2 border-t">
                        <p className="font-bold text-foreground">
                          {data.patient.firstName} {data.patient.lastName}
                        </p>
                        <p>
                          {data.patient.gender},{" "}
                          {calculateAge(data.patient.dateOfBirth)}
                        </p>
                        <p className="font-mono text-xs">
                          MRN: {data.patient.mrn}
                        </p>
                      </div>
                    </>
                  )}
                  {!data.tenant && (
                    <>
                      <p className="font-bold text-foreground text-lg">
                        {data.patient.firstName} {data.patient.lastName}
                      </p>
                      <p>
                        {data.patient.gender},{" "}
                        {calculateAge(data.patient.dateOfBirth)}
                      </p>
                      <p className="font-mono text-xs">
                        MRN: {data.patient.mrn}
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="flex items-center gap-2 mb-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowHistory(true)}
                >
                  <History className="h-4 w-4 mr-2" />
                  History
                </Button>
                <Button variant="ghost" size="sm" onClick={handlePrint}>
                  <Printer className="h-4 w-4 mr-2" />
                  Print
                </Button>
              </div>
              {data.status !== "verified" && (
                <Badge variant="outline" className="capitalize px-3 py-1">
                  {data.status}
                </Badge>
              )}
              <p className="text-sm text-muted-foreground">
                <span className="font-medium">Date:</span>{" "}
                {format(new Date(data.reportedAt), "dd MMM yyyy")}
              </p>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Order Info */}
            <div className="grid grid-cols-2 gap-4 text-sm border rounded-lg p-4 bg-card shadow-sm">
              <div className="space-y-1">
                <p className="text-muted-foreground">
                  <span className="font-medium">Services:</span>{" "}
                  {data.items.map((item) => item.serviceName).join(", ")}
                </p>
              </div>
              <div className="text-right space-y-1">
                {data.referringProvider && (
                  <p>
                    <span className="font-medium text-muted-foreground">
                      Referred By:
                    </span>{" "}
                    <span className="font-semibold">
                      {data.referringProvider.name}
                    </span>
                  </p>
                )}
              </div>
            </div>

            {/* Findings */}
            <div className="border rounded-lg overflow-hidden shadow-sm">
              <div className="bg-primary/5 px-4 py-3 border-b">
                <h4 className="font-bold text-primary">Findings</h4>
              </div>
              <div className="p-4">
                <p className="text-sm whitespace-pre-wrap">
                  {data.findings || "No findings recorded"}
                </p>
              </div>
            </div>

            {/* Impression */}
            <div className="border rounded-lg overflow-hidden shadow-sm">
              <div className="bg-primary/5 px-4 py-3 border-b">
                <h4 className="font-bold text-primary">Impression</h4>
              </div>
              <div className="p-4">
                <p className="text-sm whitespace-pre-wrap">
                  {data.impression || "No impression recorded"}
                </p>
              </div>
            </div>

            {/* Images */}
            {data.imageUrls && data.imageUrls.length > 0 && (
              <div className="border rounded-lg overflow-hidden shadow-sm">
                <div className="bg-primary/5 px-4 py-3 border-b">
                  <h4 className="font-bold text-primary flex items-center gap-2">
                    <ImageIcon className="h-4 w-4" />
                    Images ({data.imageUrls.length})
                  </h4>
                </div>
                <div className="p-4 grid grid-cols-2 gap-4">
                  {data.imageUrls.map((url, index) => (
                    <div
                      key={index}
                      className="border rounded-lg overflow-hidden"
                    >
                      <img
                        src={url}
                        alt={`Image ${index + 1}`}
                        className="w-full h-auto"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <DialogFooter className="border-t p-4 flex items-center justify-between bg-muted/20 gap-4">
            <div className="flex-1"></div>

            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>

              {data.status === "draft" && (
                <Button
                  variant="destructive"
                  onClick={() => setShowRejectDialog(true)}
                  className="gap-2"
                >
                  <Undo2 className="h-4 w-4" />
                  Reject
                </Button>
              )}

              <Button
                onClick={handleVerifySign}
                disabled={verifying || data.status !== "draft"}
                className="gap-2 min-w-[140px]"
              >
                {verifying ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4" />
                    Verify & Sign
                  </>
                )}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rejection Dialog */}
      <Dialog
        open={showRejectDialog}
        onOpenChange={(open) => {
          setShowRejectDialog(open);
          if (!open) {
            setRejectionReason("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Report & Return to Technician</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              This will send the order back for correction. Please provide a
              reason.
            </p>
            <Textarea
              placeholder="Reason for rejection (e.g., Incomplete findings, image quality issues...)"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={3}
              autoFocus
              className="resize-none"
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setShowRejectDialog(false);
                setRejectionReason("");
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={rejecting || !rejectionReason.trim()}
            >
              {rejecting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Reject Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* History Dialog */}
      <Dialog open={showHistory} onOpenChange={setShowHistory}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Report History</DialogTitle>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto space-y-4 pr-1">
            {loadingHistory ? (
              <div className="flex justify-center p-4">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : historyData.length === 0 ? (
              <p className="text-center text-muted-foreground p-4">
                No history available.
              </p>
            ) : (
              <div className="relative border-l ml-3 pl-6 space-y-6 py-2">
                {historyData.map((item) => (
                  <div key={item.id} className="relative">
                    <div
                      className={`absolute -left-[29px] top-1 h-3 w-3 rounded-full border-2 border-background ${
                        item.status === "rejected"
                          ? "bg-red-500"
                          : item.status === "verified"
                            ? "bg-green-500"
                            : "bg-gray-400"
                      }`}
                    />
                    <div className="text-sm">
                      <div className="flex justify-between mb-1">
                        <span
                          className={`font-semibold capitalize ${
                            item.status === "rejected" ? "text-red-600" : ""
                          }`}
                        >
                          {item.status}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(item.createdAt), "dd MMM HH:mm")}
                        </span>
                      </div>
                      {item.reason && (
                        <div className="bg-muted p-2 rounded text-xs mt-1 text-foreground">
                          {item.reason}
                        </div>
                      )}
                      {item.changedBy && (
                        <p className="text-xs text-muted-foreground mt-1">
                          By: {item.changedBy}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default ImagingReportReviewDialog;
