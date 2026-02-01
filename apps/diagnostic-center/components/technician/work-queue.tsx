"use client";

import { useState, useEffect } from "react";
import useSWR from "swr";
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
  AlertDialogTrigger,
  Pagination,
} from "@healthai/ui";
import {
  TestTube,
  Play,
  FileText,
  CheckCircle,
  Clock,
  Trash2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { SampleCollectionModal } from "./sample-collection-modal";
import { EnhancedResultEntryModal } from "./enhanced-result-entry-modal";
import { toast } from "sonner";

interface QueueItem {
  id: string;
  token: string;
  orderNumber: string;
  patientName: string;
  patientAge: number;
  patientGender: "male" | "female" | "other";
  mrn: string;
  tests: string[];
  testIds: string[]; // Array of test/package IDs for EnhancedResultEntryModal
  parameters: any[]; // Store the full parameter objects for the modal
  status: "pending" | "collecting" | "collected" | "processing" | "completed";
  priority: "normal" | "urgent";
  waitTime: string;
}

/**
 * Calculate wait time from created date
 */
const calculateWaitTime = (createdAt: string) => {
  if (!createdAt) return "0m";
  const diff = Date.now() - new Date(createdAt).getTime();
  const minutes = Math.floor(diff / 60000);
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h`;
};

/**
 * Fetcher function for SWR
 * Handles API calls, error responses, and data transformation
 */
const fetcher = async (url: string) => {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const data = await response.json();

  // Transform data to QueueItem[]
  return (data || []).map((order: any) => {
    // Collect all parameters from all tests in the order
    // Handle both packages (with parameters) and simple tests (test itself is the parameter)
    const allParameters = (order.items || []).flatMap((item: any) => {
      // Handle package items
      if (item.package) {
        const packageName = item.package.name || "Unknown Package";
        const params = item.package.parameters || [];

        return params.map((param: any) => ({
          ...param,
          testName: packageName, // Package name
          parameterName: param.name, // Parameter name
        }));
      }

      // Handle test items
      if (item.test) {
        const testName = item.test.name || "Unknown Test";
        const params = item.test.parameters || [];

        if (params.length > 0) {
          // Test with multiple parameters
          return params.map((param: any) => ({
            ...param,
            testName: testName, // Test name
            parameterName: param.name, // Parameter name
          }));
        } else {
          // Simple test - the test itself is the parameter
          return [
            {
              id: item.test.id || item.id,
              testName: testName,
              parameterName: testName, // For simple tests, parameter name = test name
              name: testName,
              unit: item.test.unit || "",
              referenceRange:
                item.test.referenceRange || item.test.normalRange || "",
              criticalMin: item.test.criticalValueMin,
              criticalMax: item.test.criticalValueMax,
            },
          ];
        }
      }

      // Fallback for unknown item types
      return [];
    });

    return {
      id: order.id,
      token: order.queueToken || "-",
      orderNumber: order.orderNumber || "N/A",
      mrn: order.patient?.mrn || "N/A",
      patientName: order.patient
        ? `${order.patient.firstName} ${order.patient.lastName}`
        : "Unknown",
      patientAge: order.patient?.age || 0,
      patientGender: order.patient?.gender || "other",
      tests:
        order.items?.map(
          (item: any) => item.test?.name || item.package?.name || item.name,
        ) || [],
      testIds:
        order.items?.map(
          (item: any) => item.test?.id || item.package?.id || item.id,
        ) || [],
      parameters: allParameters,
      status: order.status,
      priority: order.priority || "normal",
      waitTime: calculateWaitTime(order.createdAt),
    };
  });
};

export function TechnicianWorkQueue() {
  const [activeTab, setActiveTab] = useState<"collection" | "processing">(
    "collection",
  );
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [pageSizeOptions] = useState([10, 25, 50, 100]);

  // Fetch lab orders using SWR
  const status =
    activeTab === "collection" ? "pending,collecting" : "collected,processing";

  const {
    data: items,
    error,
    isLoading: loading,
    mutate,
  } = useSWR<QueueItem[]>(`/api/lab-orders?status=${status}`, fetcher, {
    refreshInterval: 30000, // Auto-refresh every 30 seconds
    revalidateOnFocus: true, // Refetch on window focus
    dedupingInterval: 5000, // Dedupe requests within 5 seconds
  });

  // Reset to first page on tab change
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab]);

  // Socket.IO real-time updates
  useEffect(() => {
    const handleLabOrderUpdate = () => {
      mutate(); // Trigger SWR revalidation
    };

    if (typeof window !== "undefined") {
      const socket = (window as any).socket;
      if (socket) {
        socket.on("lab-order:collected", handleLabOrderUpdate);
        socket.on("lab-order:results-entered", handleLabOrderUpdate);
        socket.on("queue:item:added", handleLabOrderUpdate);
        socket.on("queue:updated", handleLabOrderUpdate);

        return () => {
          socket.off("lab-order:collected", handleLabOrderUpdate);
          socket.off("lab-order:results-entered", handleLabOrderUpdate);
          socket.off("queue:item:added", handleLabOrderUpdate);
          socket.off("queue:updated", handleLabOrderUpdate);
        };
      }
    }
  }, [mutate]);

  const handleDeleteOrder = async (orderId: string) => {
    try {
      const res = await fetch(`/api/lab-orders/${orderId}/cancel`, {
        method: "DELETE",
      });

      if (res.ok) {
        toast.success("Order deleted successfully");
        mutate(); // Trigger SWR revalidation
      } else {
        const error = await res.text();
        toast.error("Failed to delete order: " + error);
      }
    } catch (error: any) {
      console.error("Error deleting order:", error);
      toast.error("Failed to delete order");
    }
  };

  // Filter and paginate
  const filteredItems = (items || []).filter((item) => {
    const tabMatch =
      activeTab === "collection"
        ? item.status === "pending" || item.status === "collecting"
        : item.status === "collected" || item.status === "processing";

    const statusMatch =
      statusFilter === "all" || item.priority === statusFilter;
    return tabMatch && statusMatch;
  });

  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
  const paginatedItems = filteredItems.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePageSizeChange = (pageSize: number) => {
    setItemsPerPage(pageSize);
    setCurrentPage(1); // Reset to first page when changing page size
  };

  // Error state
  if (error) {
    return (
      <Card className="h-full">
        <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <div className="text-center">
            <p className="text-sm font-medium text-destructive">
              Error loading work queue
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
    <Card className="h-full">
      <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <CardTitle className="flex items-center gap-2">
          <TestTube className="h-5 w-5 text-primary" />
          Technician Work Queue
        </CardTitle>
        <div className="flex items-center gap-3">
          {/* Status Filter */}
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priority</SelectItem>
              <SelectItem value="urgent">Urgent Only</SelectItem>
              <SelectItem value="normal">Normal Only</SelectItem>
            </SelectContent>
          </Select>

          {/* Tab Switcher */}
          <div className="flex p-1 bg-muted rounded-lg">
            <button
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === "collection" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              onClick={() => setActiveTab("collection")}
            >
              Sample Collection
            </button>
            <button
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === "processing" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              onClick={() => setActiveTab("processing")}
            >
              Processing / Results
            </button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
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
                  <TableHead>Tests</TableHead>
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
                    <TableCell className="max-w-[300px]">
                      <div className="truncate" title={item.tests.join(", ")}>
                        {item.tests.join(", ")}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {item.waitTime}
                      </div>
                    </TableCell>
                    <TableCell>
                      {item.priority === "urgent" ? (
                        <Badge variant="destructive" className="text-xs">
                          URGENT
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs">
                          Normal
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {activeTab === "collection" ? (
                          item.status === "collecting" ? (
                            <SampleCollectionModal
                              orderId={item.id}
                              orderNumber={item.token}
                              patientName={item.patientName}
                              onSuccess={() => {
                                // Delay refresh to allow modal to close properly
                                setTimeout(() => {
                                  mutate();
                                }, 500);
                              }}
                              trigger={
                                <Button
                                  size="sm"
                                  className="gap-2 bg-green-600 hover:bg-green-700"
                                >
                                  Collect Sample{" "}
                                  <CheckCircle className="h-3 w-3" />
                                </Button>
                              }
                            />
                          ) : (
                            <Button
                              size="sm"
                              className="gap-2 bg-purple-600 hover:bg-purple-700"
                              onClick={async () => {
                                await fetch(`/api/lab-orders/${item.id}`, {
                                  method: "PATCH",
                                  body: JSON.stringify({
                                    action: "start_collection",
                                  }),
                                });
                                mutate();
                              }}
                            >
                              Start <Play className="h-3 w-3" />
                            </Button>
                          )
                        ) : item.status === "processing" ? (
                          <EnhancedResultEntryModal
                            orderId={item.id}
                            orderNumber={item.token}
                            patientName={item.patientName}
                            patientAge={item.patientAge}
                            patientGender={item.patientGender}
                            testIds={item.testIds}
                            onSuccess={() => {
                              // Delay refresh to allow modal to close properly
                              setTimeout(() => {
                                mutate();
                              }, 500);
                            }}
                            trigger={
                              <Button
                                size="sm"
                                className="gap-2 bg-green-600 hover:bg-green-700"
                              >
                                Enter Result <FileText className="h-3 w-3" />
                              </Button>
                            }
                          />
                        ) : (
                          <Button
                            size="sm"
                            className="gap-2 bg-purple-600 hover:bg-purple-700"
                            onClick={async () => {
                              await fetch(`/api/lab-orders/${item.id}`, {
                                method: "PATCH",
                                body: JSON.stringify({
                                  action: "start_processing",
                                }),
                              });
                              mutate();
                            }}
                          >
                            Start Processing <Play className="h-3 w-3" />
                          </Button>
                        )}

                        {/* Delete button - show for pending and collected status */}
                        {(item.status === "pending" ||
                          item.status === "collected") && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                                title="Delete order"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  Delete Lab Order
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete order{" "}
                                  <strong>{item.orderNumber}</strong> (Token:{" "}
                                  <strong>{item.token}</strong>)?
                                  <br />
                                  This action cannot be undone and will
                                  permanently remove the order and all
                                  associated data.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeleteOrder(item.id)}
                                  className="bg-red-600 hover:bg-red-700"
                                >
                                  Delete Order
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {/* Pagination - Always visible */}
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages || 1}
              pageSize={itemsPerPage}
              pageSizeOptions={pageSizeOptions}
              total={filteredItems.length}
              itemName={activeTab === "collection" ? "samples" : "results"}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
              isLoading={loading}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}
