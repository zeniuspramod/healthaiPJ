"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Pagination,
} from "@healthai/ui";
import {
  Camera,
  Play,
  FileText,
  CheckCircle,
  Clock,
  Scan,
  Ban,
  Trash2,
} from "lucide-react";
import { UploadReportModal } from "./upload-report-modal";
import { toast } from "sonner";

interface ImagingQueueItem {
  id: string;
  token: string;
  orderNumber: string;
  patientName: string;
  mrn: string;
  services: string[];
  status:
    | "scheduled"
    | "in_progress"
    | "completed"
    | "draft"
    | "verified"
    | "released";
  priority: "routine" | "urgent" | "stat";
  waitTime: string;
  category: string;
}

export function ImagingWorkQueue() {
  const [activeTab, setActiveTab] = useState<"imaging" | "reporting">(
    "imaging",
  );
  const [items, setItems] = useState<ImagingQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Upload modal state
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<ImagingQueueItem | null>(
    null,
  );

  // Alert dialog state
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [orderToCancel, setOrderToCancel] = useState<string | null>(null);
  const [orderToDelete, setOrderToDelete] = useState<string | null>(null);

  // Fetch imaging orders
  const fetchQueue = async () => {
    try {
      // Imaging tab shows scheduled AND in_progress (active scans)
      // Reporting tab shows completed (scans done, waiting for report upload)
      // Draft reports (uploaded, awaiting verification) appear in Results page only
      const status =
        activeTab === "imaging" ? "scheduled,in_progress" : "completed";
      const res = await fetch(`/api/imaging-orders?status=${status}`);

      if (res.ok) {
        const data = await res.json();
        const queueItems = (data || []).map((order: any) => ({
          id: order.id,
          token: order.queueToken || "-",
          orderNumber: order.orderNumber || "N/A",
          mrn: order.patient?.mrn || "N/A",
          patientName: order.patient
            ? `${order.patient.firstName} ${order.patient.lastName}`
            : "Unknown",
          services: [
            order.service?.name,
            ...(order.items?.map(
              (item: any) => item.serviceName || item.service?.name,
            ) || []),
          ]
            .filter(Boolean)
            .filter(
              (value: string, index: number, self: string[]) =>
                self.indexOf(value) === index,
            ),
          status: order.status,
          priority: order.priority || "routine",
          waitTime: calculateWaitTime(order.createdAt),
          category: order.category || order.service?.category || "General",
          startedAt: order.imagingStartedAt, // Ensure API returns this
        }));
        setItems(queueItems);
      }
    } catch (error) {
      console.error("Error fetching imaging orders:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
    setCurrentPage(1); // Reset to first page on tab change
  }, [activeTab]);

  // Real-time updates via Socket.IO
  useEffect(() => {
    const handleImagingUpdate = () => {
      fetchQueue();
    };

    if (typeof window !== "undefined") {
      const socket = (window as any).socket;
      if (socket) {
        socket.on("imaging-order:created", handleImagingUpdate);
        socket.on("imaging-order:started", handleImagingUpdate);
        socket.on("imaging-order:completed", handleImagingUpdate);
        socket.on("queue:item:added", handleImagingUpdate);
        socket.on("queue:updated", handleImagingUpdate); // Listen for general updates

        return () => {
          socket.off("imaging-order:created", handleImagingUpdate);
          socket.off("imaging-order:started", handleImagingUpdate);
          socket.off("imaging-order:completed", handleImagingUpdate);
          socket.off("queue:item:added", handleImagingUpdate);
          socket.off("queue:updated", handleImagingUpdate);
        };
      }
    }

    // Fallback polling
    const interval = setInterval(fetchQueue, 30000);
    return () => clearInterval(interval);
  }, [activeTab]);

  const calculateWaitTime = (createdAt: string) => {
    if (!createdAt) return "0m";
    const diff = Date.now() - new Date(createdAt).getTime();
    const minutes = Math.floor(diff / 60000);
    return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h`;
  };

  // Filter and paginate
  const filteredItems = items.filter((item) => {
    const tabMatch =
      activeTab === "imaging"
        ? item.status === "scheduled" || item.status === "in_progress"
        : item.status === "completed"; // Only show completed (not draft)

    const statusMatch =
      statusFilter === "all" || item.priority === statusFilter;
    return tabMatch && statusMatch;
  });

  const totalPages = Math.ceil(filteredItems.length / pageSize);
  const paginatedItems = filteredItems.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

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

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "stat":
        return (
          <Badge variant="destructive" className="text-xs font-semibold">
            STAT
          </Badge>
        );
      case "urgent":
        return (
          <Badge variant="destructive" className="text-xs">
            URGENT
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-xs">
            Routine
          </Badge>
        );
    }
  };

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/imaging-orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        fetchQueue(); // Refresh the queue
      } else {
        console.error(`Failed to update status to ${newStatus}`);
      }
    } catch (error) {
      console.error("Error updating status:", error);
    }
  };

  const handleUploadReport = (orderId: string) => {
    const order = items.find((item) => item.id === orderId);
    if (order) {
      setSelectedOrder(order);
      setUploadModalOpen(true);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    setOrderToCancel(orderId);
    setCancelDialogOpen(true);
  };

  const confirmCancelOrder = async () => {
    if (!orderToCancel) return;

    try {
      const res = await fetch(`/api/imaging-orders/${orderToCancel}/cancel`, {
        method: "POST",
      });

      if (res.ok) {
        toast.success("Order cancelled successfully");
        fetchQueue(); // Refresh the queue
      } else {
        const error = await res.json();
        toast.error(`Failed to cancel order: ${error.error}`);
      }
    } catch (error) {
      console.error("Error cancelling order:", error);
      toast.error("Failed to cancel order");
    } finally {
      setCancelDialogOpen(false);
      setOrderToCancel(null);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setOrderToDelete(orderId);
    setDeleteDialogOpen(true);
  };

  const confirmDeleteOrder = async () => {
    if (!orderToDelete) return;

    try {
      const res = await fetch(`/api/imaging-orders/${orderToDelete}/cancel`, {
        method: "DELETE",
      });

      if (res.ok) {
        toast.success("Order deleted successfully");
        fetchQueue(); // Refresh the queue
      } else {
        const error = await res.json();
        toast.error(`Failed to delete order: ${error.error}`);
      }
    } catch (error) {
      console.error("Error deleting order:", error);
      toast.error("Failed to delete order");
    } finally {
      setDeleteDialogOpen(false);
      setOrderToDelete(null);
    }
  };

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <CardTitle className="flex items-center gap-2">
          <Scan className="h-5 w-5 text-purple-600" />
          Imaging Work Queue
        </CardTitle>
        <div className="flex items-center gap-3">
          {/* Priority Filter */}
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priority</SelectItem>
              <SelectItem value="stat">STAT Only</SelectItem>
              <SelectItem value="urgent">Urgent Only</SelectItem>
              <SelectItem value="routine">Routine Only</SelectItem>
            </SelectContent>
          </Select>

          {/* Tab Switcher */}
          <div className="flex p-1 bg-muted rounded-lg">
            <button
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === "imaging" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              onClick={() => setActiveTab("imaging")}
            >
              Imaging
            </button>
            <button
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === "reporting" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              onClick={() => setActiveTab("reporting")}
            >
              Reporting
            </button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
          </div>
        ) : paginatedItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <CheckCircle className="h-12 w-12 mb-2 opacity-20" />
            <p>No pending items in {activeTab}</p>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px]">Token #</TableHead>
                  <TableHead className="w-[120px]">Order #</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>MRN</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead className="w-[100px]">Category</TableHead>
                  <TableHead className="w-[100px]">Wait Time</TableHead>
                  <TableHead className="w-[100px]">Priority</TableHead>
                  <TableHead className="w-[220px] text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedItems.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className="font-mono font-bold text-base"
                      >
                        {item.token}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium text-muted-foreground">
                      {item.orderNumber}
                    </TableCell>
                    <TableCell>{item.patientName}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {item.mrn}
                    </TableCell>
                    <TableCell className="max-w-[250px]">
                      <div
                        className="truncate"
                        title={item.services.join(", ")}
                      >
                        {item.services.join(", ")}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-xs capitalize">
                        {item.category}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {item.waitTime}
                      </div>
                    </TableCell>
                    <TableCell>{getPriorityBadge(item.priority)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-2 justify-end">
                        {activeTab === "imaging" ? (
                          item.status === "in_progress" ? (
                            <>
                              <Button
                                size="sm"
                                className="gap-2 bg-green-600 hover:bg-green-700"
                                onClick={() =>
                                  handleUpdateStatus(item.id, "completed")
                                }
                              >
                                Complete <CheckCircle className="h-3 w-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                className="gap-2"
                                onClick={() => handleCancelOrder(item.id)}
                                title="Cancel order"
                              >
                                <Ban className="h-3 w-3" />
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button
                                size="sm"
                                className="gap-2 bg-purple-600 hover:bg-purple-700"
                                onClick={() =>
                                  handleUpdateStatus(item.id, "in_progress")
                                }
                              >
                                Start <Play className="h-3 w-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="gap-2"
                                onClick={() => handleCancelOrder(item.id)}
                                title="Cancel order"
                              >
                                <Ban className="h-3 w-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                className="gap-2"
                                onClick={() => handleDeleteOrder(item.id)}
                                title="Delete order permanently"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </>
                          )
                        ) : (
                          // Reporting tab - only completed orders show here
                          <Button
                            size="sm"
                            className="gap-2 bg-blue-600 hover:bg-blue-700"
                            onClick={() => handleUploadReport(item.id)}
                          >
                            Upload <FileText className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {/* Pagination Controls */}
            {filteredItems.length > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                pageSize={pageSize}
                pageSizeOptions={[10, 25, 50, 100]}
                total={filteredItems.length}
                itemName="orders"
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
                isLoading={loading}
              />
            )}
          </>
        )}
      </CardContent>

      {/* Upload Report Modal */}
      {selectedOrder && (
        <UploadReportModal
          open={uploadModalOpen}
          onClose={() => {
            setUploadModalOpen(false);
            setSelectedOrder(null);
          }}
          orderId={selectedOrder.id}
          orderNumber={selectedOrder.orderNumber}
          patientName={selectedOrder.patientName}
          onSuccess={fetchQueue}
        />
      )}

      {/* Cancel Order Confirmation Dialog */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Imaging Order</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to cancel this imaging order? This will
              update the order status to cancelled and cancel any associated
              payments.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setOrderToCancel(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmCancelOrder}>
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Order Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Imaging Order</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete this imaging order?
              This action cannot be undone and will remove all associated
              records including payments.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setOrderToDelete(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteOrder}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
``;
