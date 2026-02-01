"use client";

import { useState, useEffect, useMemo } from "react";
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
  Input,
  Label,
  Pagination,
} from "@healthai/ui";
import {
  DollarSign,
  TrendingUp,
  Clock,
  CheckCircle,
  Calendar,
  X,
  AlertCircle,
} from "lucide-react";
import { useTabData } from "@/lib/hooks/use-tab-data";
import { CommissionRecordingModal } from "./commission-recording-modal";

interface CommissionEntry {
  id: string;
  month: string;
  orderAmount: number;
  commissionAmount: number;
  tdsAmount: number;
  netPayable: number;
  status: string;
  paidAt?: string;
  paymentMode?: string;
  transactionRef?: string;
}

interface CommissionStats {
  totalPending: number;
  totalPayable: number;
  totalPaid: number;
  lastPaymentDate?: string;
}

interface PaginationInfo {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

interface CommissionsTabProps {
  providerId: string;
  isActive: boolean;
}

export function CommissionsTab({ providerId, isActive }: CommissionsTabProps) {
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    pageSize: 10,
    totalCount: 0,
    totalPages: 0,
  });
  const [selectedCommission, setSelectedCommission] =
    useState<CommissionEntry | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Fetch commissions using useTabData hook
  const {
    data,
    isLoading: loading,
    error,
    refetch,
  } = useTabData<{
    commissions: CommissionEntry[];
    stats: CommissionStats;
  }>(
    providerId ? `/api/referring-providers/${providerId}/commissions` : "",
    isActive && !!providerId,
  );

  const commissions = data?.commissions || [];
  const stats = data?.stats || {
    totalPending: 0,
    totalPayable: 0,
    totalPaid: 0,
  };

  // Compute filtered commissions using useMemo
  const filteredData = useMemo(() => {
    let filtered = [...commissions];

    // Apply date filters
    if (startDate) {
      filtered = filtered.filter((c) => c.month >= startDate.substring(0, 7));
    }
    if (endDate) {
      filtered = filtered.filter((c) => c.month <= endDate.substring(0, 7));
    }

    return filtered;
  }, [commissions, startDate, endDate]);

  // Compute paginated data using useMemo
  const paginatedData = useMemo(() => {
    const start = (pagination.page - 1) * pagination.pageSize;
    const end = start + pagination.pageSize;
    return filteredData.slice(start, end);
  }, [filteredData, pagination.page, pagination.pageSize]);

  // Update pagination info when filtered data changes
  useEffect(() => {
    const totalCount = filteredData.length;
    const totalPages = Math.ceil(totalCount / pagination.pageSize) || 1;

    setPagination((prev) => ({
      ...prev,
      totalCount,
      totalPages,
      // Reset to page 1 if current page exceeds total pages
      page: prev.page > totalPages ? 1 : prev.page,
    }));
  }, [filteredData.length, pagination.pageSize]);

  // Early return when tab is not active (AFTER all hooks)
  if (!isActive) return null;

  // Error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-8 space-y-4">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <div className="text-center">
          <p className="text-sm font-medium text-destructive">
            Error loading commissions
          </p>
          <p className="text-xs text-muted-foreground mt-1">{error.message}</p>
        </div>
        <Button onClick={refetch} variant="outline" size="sm">
          Try Again
        </Button>
      </div>
    );
  }

  const handlePageChange = (newPage: number) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  const handlePageSizeChange = (newPageSize: number) => {
    setPagination((prev) => ({ ...prev, pageSize: newPageSize, page: 1 }));
  };

  const handleClearFilter = () => {
    setStartDate("");
    setEndDate("");
  };

  const handleRecordPayment = (commission: CommissionEntry) => {
    setSelectedCommission(commission);
    setModalOpen(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "paid":
        return (
          <Badge variant="default" className="bg-green-600">
            Paid
          </Badge>
        );
      case "payable":
        return (
          <Badge variant="default" className="bg-blue-600">
            Payable
          </Badge>
        );
      case "pending":
        return <Badge variant="secondary">Pending</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPaymentModeLabel = (mode?: string) => {
    if (!mode) return "-";
    const labels: Record<string, string> = {
      cash: "Cash",
      bank_transfer: "Bank Transfer",
      cheque: "Cheque",
      upi: "UPI",
      neft_rtgs: "NEFT/RTGS",
    };
    return labels[mode] || mode;
  };

  if (loading) {
    return <div className="p-6 text-center">Loading commissions...</div>;
  }

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              ₹{stats.totalPending.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Not yet payable</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Payable</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              ₹{stats.totalPayable.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Ready to pay</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Paid</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              ₹{stats.totalPaid.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Total paid</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Last Payment</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold">
              {stats.lastPaymentDate
                ? new Date(stats.lastPaymentDate).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })
                : "No payments"}
            </div>
            <p className="text-xs text-muted-foreground">Most recent</p>
          </CardContent>
        </Card>
      </div>

      {/* Commission Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Monthly Commissions</CardTitle>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <Label htmlFor="commStartDate" className="text-sm">
                From:
              </Label>
              <Input
                id="commStartDate"
                type="month"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-40"
              />
              <Label htmlFor="commEndDate" className="text-sm">
                To:
              </Label>
              <Input
                id="commEndDate"
                type="month"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-40"
              />
              {(startDate || endDate) && (
                <Button variant="ghost" size="sm" onClick={handleClearFilter}>
                  <X className="h-4 w-4 mr-1" />
                  Clear
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {paginatedData.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No commission records found
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Month</TableHead>
                    <TableHead className="text-right">Order Amount</TableHead>
                    <TableHead className="text-right">Commission</TableHead>
                    <TableHead className="text-right">TDS</TableHead>
                    <TableHead className="text-right">Net Payable</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Payment Date</TableHead>
                    <TableHead>Payment Mode</TableHead>
                    <TableHead>Transaction Ref</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedData.map((commission) => (
                    <TableRow key={commission.id}>
                      <TableCell className="font-medium">
                        {commission.month}
                      </TableCell>
                      <TableCell className="text-right">
                        ₹{commission.orderAmount.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        ₹{commission.commissionAmount.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right text-orange-600">
                        ₹{commission.tdsAmount.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right font-semibold text-green-600">
                        ₹{commission.netPayable.toLocaleString()}
                      </TableCell>
                      <TableCell>{getStatusBadge(commission.status)}</TableCell>
                      <TableCell>
                        {commission.paidAt
                          ? new Date(commission.paidAt).toLocaleDateString(
                              "en-IN",
                              {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              },
                            )
                          : "-"}
                      </TableCell>
                      <TableCell>
                        {getPaymentModeLabel(commission.paymentMode)}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {commission.transactionRef || "-"}
                      </TableCell>
                      <TableCell>
                        {commission.status === "payable" ? (
                          <Button
                            size="sm"
                            onClick={() => handleRecordPayment(commission)}
                          >
                            <DollarSign className="h-4 w-4 mr-1" />
                            Record Payment
                          </Button>
                        ) : commission.status === "paid" ? (
                          <span className="text-xs text-green-600 font-medium">
                            ✓ Completed
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Not yet payable
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination Controls */}
              <Pagination
                currentPage={pagination.page}
                totalPages={pagination.totalPages}
                pageSize={pagination.pageSize}
                pageSizeOptions={[5, 10, 20, 50]}
                total={pagination.totalCount}
                itemName="commissions"
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Commission Recording Modal */}
      {selectedCommission && (
        <CommissionRecordingModal
          open={modalOpen}
          onOpenChange={setModalOpen}
          commission={selectedCommission}
          providerId={providerId}
          onSuccess={refetch}
        />
      )}
    </div>
  );
}
