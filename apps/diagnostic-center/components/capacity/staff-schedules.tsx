/**
 * Staff Schedules Component
 *
 * MANDATORY: Follows component-template.tsx structure
 */

"use client";

import { useState, useEffect, useCallback } from "react";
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
  Label,
  Pagination,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Calendar,
} from "@healthai/ui";
// MANDATORY: Import icons from lucide-react
import {
  Edit,
  Trash2,
  Plus,
  Loader2,
  Clock,
  XCircle,
  ChevronLeft,
  ChevronRight,
  CalendarIcon,
} from "lucide-react";
import { toast } from "sonner";
import { StaffScheduleDialog } from "./staff-schedule-dialog";
import { format, addDays, subDays, startOfDay } from "date-fns";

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

  // Date navigation
  selectedDate: Date;

  // Pagination
  currentPage: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;

  // Filters
  selectedUserId: string | null;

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

  // Date navigation state
  const [selectedDate, setSelectedDate] = useState<Date>(
    startOfDay(new Date()),
  );

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Filter state
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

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
   * Fetch schedules for selected date with pagination
   */
  const fetchSchedules = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Format selected date as YYYY-MM-DD
      const dateStr = format(selectedDate, "yyyy-MM-dd");

      // Build query parameters - fetch schedules for selected date with pagination
      const params = new URLSearchParams({
        startDate: dateStr,
        endDate: dateStr,
        page: currentPage.toString(),
        pageSize: pageSize.toString(),
      });

      if (selectedUserId) {
        params.append("userId", selectedUserId);
      }

      const res = await fetch(`/api/schedules/users?${params.toString()}`);

      if (!res.ok) {
        throw new Error("Failed to fetch schedules");
      }

      const responseData = await res.json();
      console.log("Staff Schedules API Response:", responseData);

      // Handle paginated response structure: { data: [...], pagination: {...} }
      if (responseData.data && Array.isArray(responseData.data)) {
        console.log("Setting schedules:", responseData.data.length, "records");
        setSchedules(responseData.data);
        setTotalRecords(
          responseData.pagination?.totalRecords || responseData.data.length,
        );
        setTotalPages(responseData.pagination?.totalPages || 1);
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
  }, [selectedDate, currentPage, pageSize, selectedUserId]);

  /**
   * Effect: Load initial data
   * Runs: On component mount
   */
  useEffect(() => {
    fetchUsers();
  }, []);

  /**
   * Effect: Reload schedules when filters or pagination change
   * Runs: When fetchSchedules changes (which depends on currentPage, pageSize, selectedUserId)
   */
  useEffect(() => {
    fetchSchedules();
  }, [fetchSchedules]);

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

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
   * Handle previous day navigation
   */
  const handlePreviousDay = () => {
    setSelectedDate((prev) => subDays(prev, 1));
    setCurrentPage(1); // Reset to first page
  };

  /**
   * Handle next day navigation
   */
  const handleNextDay = () => {
    setSelectedDate((prev) => addDays(prev, 1));
    setCurrentPage(1); // Reset to first page
  };

  /**
   * Handle today button click
   */
  const handleToday = () => {
    setSelectedDate(startOfDay(new Date()));
    setCurrentPage(1); // Reset to first page
  };

  /**
   * Handle date picker selection
   *
   * @param date - The selected date from picker
   */
  const handleDateSelect = (date: Date | undefined) => {
    if (date) {
      setSelectedDate(startOfDay(date));
      setCurrentPage(1); // Reset to first page
    }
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
   * Get formatted date string for display
   */
  const getFormattedDate = (): string => {
    return format(selectedDate, "EEEE, MMMM d, yyyy");
  };

  /**
   * Check if selected date is today
   */
  const isToday = (): boolean => {
    const today = startOfDay(new Date());
    return selectedDate.getTime() === today.getTime();
  };

  /**
   * Format breaks for display
   */
  const formatBreaks = (breaks?: Break[]): string => {
    if (!breaks || breaks.length === 0) {
      return "No breaks";
    }
    return breaks
      .map((b) => `${b.startTime}-${b.endTime} (${b.type})`)
      .join(", ");
  };

  /**
   * Get today's date string for display
   */
  const getTodayDateString = (): string => {
    return getFormattedDate();
  };

  /**
   * Get day name from day of week number
   */
  const getDayName = (dayOfWeek: number): string => {
    const days = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];
    return days[dayOfWeek];
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  const todayDateString = getTodayDateString();

  console.log(
    "Render - schedules:",
    schedules.length,
    "loading:",
    loading,
    "today:",
    todayDateString,
  );

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Staff Schedules</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {todayDateString}
              </p>
            </div>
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

          {/* Date Navigation */}
          <div className="flex items-center justify-between mb-4 p-4 bg-muted/30 rounded-lg border">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePreviousDay}
                disabled={loading}
                aria-label="Previous day"
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous Day
              </Button>
              <Button
                variant={isToday() ? "default" : "outline"}
                size="sm"
                onClick={handleToday}
                disabled={loading}
              >
                Today
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleNextDay}
                disabled={loading}
                aria-label="Next day"
              >
                Next Day
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="justify-start text-left font-normal min-w-[240px]"
                  disabled={loading}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {format(selectedDate, "PPP")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={handleDateSelect}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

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
          </div>

          {/* Loading State */}
          {loading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span className="text-muted-foreground">
                Loading today's schedules...
              </span>
            </div>
          ) : schedules.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <CalendarIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium">No schedules found</p>
              <p className="text-sm">
                No staff schedules are configured for{" "}
                {format(selectedDate, "MMMM d, yyyy")}
              </p>
            </div>
          ) : (
            <>
              {/* Table */}
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Provider</TableHead>
                      <TableHead>Time Block</TableHead>
                      <TableHead>Breaks</TableHead>
                      <TableHead>Service Types</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {schedules.map((schedule) => (
                      <TableRow key={schedule.id}>
                        <TableCell className="font-medium">
                          <div className="flex flex-col">
                            <span>
                              {schedule.user?.firstName}{" "}
                              {schedule.user?.lastName}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {schedule.user?.role}
                              {schedule.user?.specialty &&
                                ` • ${schedule.user.specialty}`}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">
                              {schedule.startTime} - {schedule.endTime}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-muted-foreground">
                            {formatBreaks(schedule.breaks)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {schedule.serviceTypes.map((type, idx) => (
                              <Badge
                                key={idx}
                                variant="secondary"
                                className="text-xs"
                              >
                                {type}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(schedule)}
                              aria-label={`Edit schedule for ${schedule.user?.firstName} ${schedule.user?.lastName}`}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(schedule)}
                              aria-label={`Delete schedule for ${schedule.user?.firstName} ${schedule.user?.lastName}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination - Always visible */}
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
              Are you sure you want to delete this schedule? This action cannot
              be undone.
              {scheduleToDelete && (
                <div className="mt-2 p-2 bg-muted rounded">
                  <div className="text-sm font-medium text-foreground">
                    {scheduleToDelete.user?.firstName}{" "}
                    {scheduleToDelete.user?.lastName}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {scheduleToDelete.startTime} - {scheduleToDelete.endTime}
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
