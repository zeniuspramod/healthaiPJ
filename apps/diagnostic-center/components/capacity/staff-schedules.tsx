/**
 * Staff Schedules Component
 *
 * MANDATORY: Follows component-template.tsx structure
 */

"use client";

import { useState, useEffect } from "react";
// MANDATORY: Import UI components from shared package
import {
  Button,
  Badge,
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Calendar,
  Pagination,
  Label,
} from "@healthai/ui";
// MANDATORY: Import icons from lucide-react
import {
  Edit,
  Trash2,
  Plus,
  Loader2,
  Clock,
  XCircle,
  CalendarIcon,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { StaffScheduleDialog } from "./staff-schedule-dialog";
import { format } from "date-fns";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Staff schedule interface matching API response
 */
interface StaffSchedule {
  id: string;
  userId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  scheduleType: string;
  serviceTypes: string[];
  breaks?: Break[];
  effectiveFrom: string;
  effectiveTo?: string;
  user?: {
    firstName: string;
    lastName: string;
    role: string;
    specialty?: string;
  };
}

/**
 * Break interface for schedule breaks
 */
interface Break {
  id: string;
  startTime: string;
  endTime: string;
  type: string;
}

/**
 * User interface for staff members
 */
interface User {
  id: string;
  firstName: string;
  lastName: string;
  role: string;
  specialty?: string;
}

/**
 * Component props interface
 */
interface StaffSchedulesProps {
  // No props - standalone component
}

/**
 * Component state interface
 */
interface StaffSchedulesState {
  schedules: StaffSchedule[];
  users: User[];
  loading: boolean;
  error: string | null;

  // Pagination
  currentPage: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;

  // Filters
  selectedUserId: string | null;
  selectedDateRange: { start: Date; end: Date } | null;

  // Dialog state
  dialogOpen: boolean;
  selectedSchedule: StaffSchedule | null;
  dialogMode: "create" | "edit";

  // Delete confirmation
  deleteDialogOpen: boolean;
  scheduleToDelete: StaffSchedule | null;
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * StaffSchedules Component
 *
 * Purpose: Display and manage staff work schedules in a table format with
 * filtering, pagination, and CRUD operations
 *
 * Features:
 * - Table-based layout with columns for staff, role, day, time blocks, breaks, service types, and actions
 * - Date range and user filtering
 * - Pagination controls
 * - Create, edit, and delete schedules
 * - Support for split schedules (multiple time blocks per day)
 * - Break management within schedules
 *
 * Usage:
 * ```tsx
 * <StaffSchedules />
 * ```
 */
export function StaffSchedules() {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  // Data state
  const [schedules, setSchedules] = useState<StaffSchedule[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  // UI state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Filter state
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedDateRange, setSelectedDateRange] = useState<{
    start: Date;
    end: Date;
  } | null>(null);

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedSchedule, setSelectedSchedule] =
    useState<StaffSchedule | null>(null);
  const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");

  // Delete confirmation state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [scheduleToDelete, setScheduleToDelete] =
    useState<StaffSchedule | null>(null);

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS (If Needed)
  // ==========================================================================

  /**
   * Effect: Load initial data
   * Runs: On component mount
   */
  useEffect(() => {
    fetchUsers();
    fetchSchedules();
  }, []);

  /**
   * Effect: Reload schedules when filters or pagination change
   * Runs: When currentPage, pageSize, selectedUserId, or selectedDateRange changes
   */
  useEffect(() => {
    fetchSchedules();
  }, [currentPage, pageSize, selectedUserId, selectedDateRange]);

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Fetch schedules from API with current filters and pagination
   */
  const fetchSchedules = async () => {
    try {
      setLoading(true);
      setError(null);

      // Build query parameters
      const params = new URLSearchParams({
        page: currentPage.toString(),
        pageSize: pageSize.toString(),
      });

      if (selectedUserId) {
        params.append("userId", selectedUserId);
      }

      if (selectedDateRange) {
        params.append("startDate", selectedDateRange.start.toISOString());
        params.append("endDate", selectedDateRange.end.toISOString());
      }

      const res = await fetch(`/api/schedules/users?${params.toString()}`);

      if (!res.ok) {
        throw new Error("Failed to fetch schedules");
      }

      const responseData = await res.json();
      console.log("Staff Schedules API Response:", responseData);

      // Handle paginated response structure: { data: [...], pagination: {...} }
      if (responseData.data && responseData.pagination) {
        console.log("Setting schedules:", responseData.data.length, "records");
        setSchedules(responseData.data);
        setTotalRecords(responseData.pagination.totalRecords);
        setTotalPages(responseData.pagination.totalPages);
      } else if (Array.isArray(responseData)) {
        // Fallback for non-paginated response
        console.log(
          "Setting schedules (array):",
          responseData.length,
          "records",
        );
        setSchedules(responseData);
        setTotalRecords(responseData.length);
        setTotalPages(1);
      } else {
        // No data
        console.log("No schedules data found");
        setSchedules([]);
        setTotalRecords(0);
        setTotalPages(0);
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to load schedules";
      setError(errorMessage);
      console.error("StaffSchedules fetch error:", err);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Fetch users list for filtering and dialog
   */
  const fetchUsers = async () => {
    try {
      const res = await fetch("/api/users");

      if (!res.ok) {
        throw new Error("Failed to fetch users");
      }

      const data = await res.json();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("StaffSchedules fetch users error:", err);
      // Don't show error toast for users fetch - it's not critical
    }
  };

  /**
   * Handle create schedule button click
   */
  const handleCreate = () => {
    setSelectedSchedule(null);
    setDialogMode("create");
    setDialogOpen(true);
  };

  /**
   * Handle edit schedule button click
   *
   * @param schedule - The schedule to edit
   */
  const handleEdit = (schedule: StaffSchedule) => {
    setSelectedSchedule(schedule);
    setDialogMode("edit");
    setDialogOpen(true);
  };

  /**
   * Handle delete schedule button click
   *
   * @param schedule - The schedule to delete
   */
  const handleDelete = (schedule: StaffSchedule) => {
    setScheduleToDelete(schedule);
    setDeleteDialogOpen(true);
  };

  /**
   * Confirm and execute schedule deletion
   */
  const confirmDelete = async () => {
    if (!scheduleToDelete) return;

    try {
      const res = await fetch(`/api/schedules/users/${scheduleToDelete.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        throw new Error("Failed to delete schedule");
      }

      toast.success("Schedule deleted successfully");
      fetchSchedules();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to delete schedule";
      console.error("StaffSchedules delete error:", err);
      toast.error(errorMessage);
    } finally {
      setDeleteDialogOpen(false);
      setScheduleToDelete(null);
    }
  };

  /**
   * Handle dialog success callback
   */
  const handleDialogSuccess = () => {
    setDialogOpen(false);
    setSelectedSchedule(null);
    fetchSchedules();
  };

  /**
   * Handle page change
   *
   * @param page - The new page number
   */
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  /**
   * Handle page size change
   *
   * @param newPageSize - The new page size
   */
  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1); // Reset to first page when page size changes
  };

  /**
   * Handle user filter change
   *
   * @param userId - The selected user ID or null for all users
   */
  const handleUserFilterChange = (userId: string | null) => {
    setSelectedUserId(userId);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS (Private)
  // ==========================================================================

  /**
   * Get today's day of week (0-6, Sunday-Saturday)
   */
  const getTodayDayOfWeek = (): number => {
    return new Date().getDay();
  };

  /**
   * Get today's schedule for a user
   * Returns all time blocks for the user on today's day of week
   *
   * @param userId - User ID to get schedule for
   * @returns Array of schedules for today
   */
  const getTodaySchedule = (userId: string): StaffSchedule[] => {
    const todayDayOfWeek = getTodayDayOfWeek();
    return schedules.filter(
      (s) => s.userId === userId && s.dayOfWeek === todayDayOfWeek,
    );
  };

  /**
   * Format today's schedule time blocks for display
   *
   * @param userId - User ID
   * @returns Formatted time blocks string or "No schedule"
   */
  const formatTodaySchedule = (userId: string): string => {
    const todaySchedules = getTodaySchedule(userId);

    if (todaySchedules.length === 0) {
      return "No schedule";
    }

    return todaySchedules
      .map((s) => `${s.startTime} - ${s.endTime}`)
      .join(", ");
  };

  /**
   * Get unique users from schedules
   *
   * @returns Array of unique users
   */
  const getUniqueUsers = (): Array<{
    id: string;
    firstName: string;
    lastName: string;
    role: string;
    specialty?: string;
  }> => {
    const userMap = new Map();

    schedules.forEach((schedule) => {
      if (schedule.user && !userMap.has(schedule.userId)) {
        userMap.set(schedule.userId, schedule.user);
      }
    });

    return Array.from(userMap.values());
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  // Get unique users for table display
  const uniqueUsers = getUniqueUsers();
  const todayDayOfWeek = getTodayDayOfWeek();
  const days = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  const todayName = days[todayDayOfWeek];

  console.log(
    "Render - schedules:",
    schedules.length,
    "uniqueUsers:",
    uniqueUsers.length,
    "loading:",
    loading,
    "today:",
    todayName,
  );

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Staff Schedules</CardTitle>
            <Button onClick={handleCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Create Schedule
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {/* Error Display */}
          {error && (
            <div className="flex items-center gap-2 p-4 mb-4 bg-red-50 border border-red-200 rounded-md">
              <XCircle className="h-5 w-5 text-red-500" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* Filters */}
          <div className="flex items-end gap-4 mb-4 p-4 bg-muted/50 rounded-lg">
            {/* User Filter */}
            <div className="flex-1 space-y-2">
              <Label htmlFor="user-filter">Filter by Staff Member</Label>
              <Select
                value={selectedUserId || "all"}
                onValueChange={(value) =>
                  handleUserFilterChange(value === "all" ? null : value)
                }
              >
                <SelectTrigger id="user-filter" className="w-full">
                  <SelectValue placeholder="All staff members" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All staff members</SelectItem>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.firstName} {user.lastName} - {user.role}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Start Date Filter */}
            <div className="flex-1 space-y-2">
              <Label>Start Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {selectedDateRange?.start ? (
                      format(selectedDateRange.start, "MMM dd, yyyy")
                    ) : (
                      <span>Pick start date</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={selectedDateRange?.start}
                    onSelect={(date) => {
                      if (date) {
                        setSelectedDateRange((prev) => ({
                          start: date,
                          end: prev?.end || date,
                        }));
                        setCurrentPage(1);
                      }
                    }}
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* End Date Filter */}
            <div className="flex-1 space-y-2">
              <Label>End Date</Label>
              <div className="flex items-center gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-start text-left font-normal"
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {selectedDateRange?.end ? (
                        format(selectedDateRange.end, "MMM dd, yyyy")
                      ) : (
                        <span>Pick end date</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={selectedDateRange?.end}
                      onSelect={(date) => {
                        if (date) {
                          setSelectedDateRange((prev) => ({
                            start: prev?.start || date,
                            end: date,
                          }));
                          setCurrentPage(1);
                        }
                      }}
                    />
                  </PopoverContent>
                </Popover>
                {selectedDateRange && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedDateRange(null);
                      setCurrentPage(1);
                    }}
                    aria-label="Clear date filter"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Loading State */}
          {loading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span className="text-muted-foreground">
                Loading schedules...
              </span>
            </div>
          ) : uniqueUsers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No staff members with schedules found. Create one to get started.
            </div>
          ) : (
            <>
              {/* Table */}
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Provider</TableHead>
                      <TableHead>Today's Schedule</TableHead>
                      <TableHead>Day Type</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {uniqueUsers.map((user) => {
                      const todaySchedules = getTodaySchedule(user.id);
                      const hasTodaySchedule = todaySchedules.length > 0;
                      const todayScheduleText = formatTodaySchedule(user.id);

                      return (
                        <TableRow key={user.id}>
                          <TableCell className="font-medium">
                            <div className="flex flex-col">
                              <span>
                                {user.firstName} {user.lastName}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {user.role}
                                {user.specialty && ` • ${user.specialty}`}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span
                              className={
                                hasTodaySchedule
                                  ? "text-primary font-medium"
                                  : "text-muted-foreground"
                              }
                            >
                              {todayScheduleText}
                            </span>
                          </TableCell>
                          <TableCell>
                            {hasTodaySchedule ? (
                              <Badge
                                variant="secondary"
                                className="bg-green-100 text-green-800"
                              >
                                Working Day
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="text-muted-foreground"
                              >
                                Day Off
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  // Find any schedule for this user to edit
                                  const userSchedule = schedules.find(
                                    (s) => s.userId === user.id,
                                  );
                                  if (userSchedule) {
                                    handleEdit(userSchedule);
                                  }
                                }}
                                aria-label={`Edit schedule for ${user.firstName} ${user.lastName}`}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  // Find any schedule for this user to delete
                                  const userSchedule = schedules.find(
                                    (s) => s.userId === user.id,
                                  );
                                  if (userSchedule) {
                                    handleDelete(userSchedule);
                                  }
                                }}
                                aria-label={`Delete schedule for ${user.firstName} ${user.lastName}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination - Always visible when there are records */}
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                pageSize={pageSize}
                pageSizeOptions={[10, 20, 50, 100]}
                total={totalRecords}
                itemName="schedules"
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
                isLoading={loading}
                className="mt-4"
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Schedule Dialog */}
      <StaffScheduleDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        schedule={selectedSchedule}
        users={users}
        onSuccess={handleDialogSuccess}
        mode="day"
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Schedule</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete all schedules for this staff
              member? This action cannot be undone.
              {scheduleToDelete && (
                <div className="mt-2 p-2 bg-muted rounded">
                  <div className="text-sm font-medium text-foreground">
                    {scheduleToDelete.user?.firstName}{" "}
                    {scheduleToDelete.user?.lastName}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    This will delete all weekly schedules for this staff member
                  </div>
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default StaffSchedules;
