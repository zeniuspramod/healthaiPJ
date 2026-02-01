"use client";

import { useState, useMemo } from "react";
import useSWR from "swr";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Pagination,
} from "@healthai/ui";
import { Button } from "@healthai/ui";
import { Badge } from "@healthai/ui";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@healthai/ui";
import { Input } from "@healthai/ui";
import {
  Search,
  Plus,
  Eye,
  CheckCircle,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface PurchaseOrder {
  id: string;
  poNumber: string;
  status: string;
  total: number;
  createdAt: string;
  vendor: {
    name: string;
  };
  _count: {
    items: number;
  };
}

const ITEMS_PER_PAGE = 10;

export function PurchaseOrderList() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ==========================================================================
  // DATA FETCHING (SWR)
  // ==========================================================================

  /**
   * Fetcher function for purchase orders
   */
  const fetcher = async (url: string) => {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("Failed to fetch purchase orders");
    }
    return response.json();
  };

  /**
   * Build API URL with filters
   */
  const apiUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (statusFilter !== "all") {
      params.append("status", statusFilter);
    }
    return `/api/purchase-orders?${params}`;
  }, [statusFilter]);

  /**
   * SWR hook for purchase orders
   */
  const {
    data: purchaseOrders = [],
    error,
    isLoading,
    mutate,
  } = useSWR<PurchaseOrder[]>(apiUrl, fetcher, {
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
    dedupingInterval: 5000,
  });

  // Show error toast if fetch fails
  if (error) {
    toast.error("Failed to load purchase orders");
  }

  const handleCreatePO = () => {
    router.push("/dashboard/purchase-orders/new");
  };

  const handleViewDetails = (poId: string) => {
    router.push(`/dashboard/purchase-orders/${poId}`);
  };

  const handleApprove = async (poId: string) => {
    try {
      const response = await fetch(`/api/purchase-orders/${poId}/approve`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approvedBy: "current-user-id" }), // TODO: Get from session
      });

      if (!response.ok) throw new Error("Failed to approve purchase order");

      toast.success("Purchase order approved successfully");
      mutate(); // Revalidate purchase orders list
    } catch (error: any) {
      toast.error(error.message || "Failed to approve purchase order");
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { className: string; label: string }> = {
      DRAFT: { className: "bg-gray-500", label: "Draft" },
      PENDING: { className: "bg-yellow-600", label: "Pending" },
      APPROVED: { className: "bg-blue-600", label: "Approved" },
      RECEIVED: { className: "bg-green-600", label: "Received" },
      CANCELLED: { className: "bg-red-600", label: "Cancelled" },
    };

    const config = statusConfig[status] || statusConfig.DRAFT;
    return <Badge className={config.className}>{config.label}</Badge>;
  };

  // ==========================================================================
  // DERIVED STATE (useMemo)
  // ==========================================================================

  // Filter and search
  const filteredPOs = useMemo(() => {
    return purchaseOrders.filter((po) => {
      const matchesSearch =
        po.poNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        po.vendor.name.toLowerCase().includes(searchTerm.toLowerCase());

      return matchesSearch;
    });
  }, [purchaseOrders, searchTerm]);

  // Pagination
  const { totalPages, startIndex, endIndex, paginatedPOs } = useMemo(() => {
    const totalPages = Math.ceil(filteredPOs.length / pageSize);
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedPOs = filteredPOs.slice(startIndex, endIndex);

    return { totalPages, startIndex, endIndex, paginatedPOs };
  }, [filteredPOs, currentPage, pageSize]);

  // Stats
  const { totalPOs, pendingPOs, approvedPOs, receivedPOs } = useMemo(() => {
    return {
      totalPOs: purchaseOrders.length,
      pendingPOs: purchaseOrders.filter((po) => po.status === "PENDING").length,
      approvedPOs: purchaseOrders.filter((po) => po.status === "APPROVED")
        .length,
      receivedPOs: purchaseOrders.filter((po) => po.status === "RECEIVED")
        .length,
    };
  }, [purchaseOrders]);

  return (
    <div className="space-y-4">
      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <span className="ml-3 text-muted-foreground">
            Loading purchase orders...
          </span>
        </div>
      )}

      {/* Error State */}
      {error && !isLoading && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-md">
          <AlertCircle className="h-5 w-5 text-red-500" />
          <div className="flex-1">
            <p className="text-sm text-red-700">
              Failed to load purchase orders
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => mutate()}>
            Retry
          </Button>
        </div>
      )}

      {/* Main Content */}
      {!isLoading && !error && (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total POs</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalPOs}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Pending</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-yellow-600">
                  {pendingPOs}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Approved</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">
                  {approvedPOs}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Received</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {receivedPOs}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters & Search */}
          <div className="flex justify-between items-center">
            <div className="flex gap-2">
              {(
                ["all", "DRAFT", "PENDING", "APPROVED", "RECEIVED"] as const
              ).map((status) => (
                <Button
                  key={status}
                  variant={statusFilter === status ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setStatusFilter(status);
                    setCurrentPage(1);
                  }}
                  className="capitalize"
                >
                  {status === "all" ? "All" : status.toLowerCase()}
                </Button>
              ))}
            </div>

            <div className="flex gap-2">
              <div className="relative w-64">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search POs..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-8"
                />
              </div>
              <Button onClick={handleCreatePO}>
                <Plus className="h-4 w-4 mr-2" />
                Create PO
              </Button>
            </div>
          </div>

          {/* Purchase Orders Table */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Purchase Orders</CardTitle>
                  <CardDescription>
                    Showing {startIndex + 1}-
                    {Math.min(endIndex, filteredPOs.length)} of{" "}
                    {filteredPOs.length} purchase orders
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>PO Number</TableHead>
                    <TableHead>Vendor</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Total Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedPOs.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="text-center text-muted-foreground"
                      >
                        No purchase orders found
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedPOs.map((po) => (
                      <TableRow key={po.id}>
                        <TableCell className="font-mono text-sm font-medium">
                          {po.poNumber}
                        </TableCell>
                        <TableCell>{po.vendor.name}</TableCell>
                        <TableCell>
                          {new Date(po.createdAt).toLocaleDateString("en-IN")}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {po._count.items} items
                          </Badge>
                        </TableCell>
                        <TableCell className="font-semibold">
                          ₹
                          {po.total.toLocaleString("en-IN", {
                            minimumFractionDigits: 2,
                          })}
                        </TableCell>
                        <TableCell>{getStatusBadge(po.status)}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleViewDetails(po.id)}
                              title="View details"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            {po.status === "PENDING" && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleApprove(po.id)}
                                title="Approve PO"
                              >
                                <CheckCircle className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>

              {/* Shared Pagination Component */}
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                pageSize={pageSize}
                pageSizeOptions={[10, 25, 50, 100]}
                total={filteredPOs.length}
                itemName="purchase orders"
                onPageChange={setCurrentPage}
                onPageSizeChange={(newSize) => {
                  setPageSize(newSize);
                  setCurrentPage(1);
                }}
                isLoading={isLoading}
              />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
