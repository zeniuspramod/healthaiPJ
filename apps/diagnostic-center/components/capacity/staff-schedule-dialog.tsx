/**
 * Staff Schedule Dialog Component
 *
 * Purpose: Dialog for creating and editing staff schedules with support for
 * split schedules (multiple time blocks) and breaks
 *
 * Features:
 * - Day mode for single day schedules
 * - Week mode for multiple day schedules
 * - User selection dropdown
 * - Schedule type selection (regular, temporary, override)
 * - Date range selection (effectiveFrom, effectiveTo)
 * - Service type multi-select
 * - Multiple time blocks per day (split schedules)
 * - Break management within time blocks
 * - Client-side validation for overlapping time blocks and breaks
 *
 * Usage:
 * ```tsx
 * <StaffScheduleDialog
 *   open={dialogOpen}
 *   onOpenChange={setDialogOpen}
 *   schedule={selectedSchedule}
 *   users={users}
 *   onSuccess={handleSuccess}
 *   mode="day"
 * />
 * ```
 */

"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@healthai/ui";
import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Card,
  Badge,
  Alert,
  Checkbox,
  Calendar,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@healthai/ui";
import {
  Loader2,
  XCircle,
  Plus,
  Trash2,
  Calendar as CalendarIcon,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Component props interface
 */
interface StaffScheduleDialogProps {
  /** Whether the dialog is open */
  open: boolean;
  /** Callback when dialog open state changes */
  onOpenChange: (open: boolean) => void;
  /** Schedule to edit (null for create mode) */
  schedule: StaffSchedule | null;
  /** List of users to select from */
  users: User[];
  /** Callback when schedule is successfully created/updated */
  onSuccess: () => void;
  /** Dialog mode: 'day' for single day, 'week' for multiple days */
  mode?: "day" | "week";
}

/**
 * Staff schedule interface
 */
interface StaffSchedule {
  id: string;
  userId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  scheduleType: string;
  serviceTypes: string[];
  effectiveFrom: string;
  effectiveTo?: string;
  breaks?: Break[];
  user?: {
    firstName: string;
    lastName: string;
    role: string;
  };
}

/**
 * User interface
 */
interface User {
  id: string;
  firstName: string;
  lastName: string;
  role: string;
  specialty?: string;
}

/**
 * Time block interface (for split schedules)
 */
interface TimeBlock {
  id: string;
  startTime: string;
  endTime: string;
  breaks: Break[];
}

/**
 * Break interface
 */
interface Break {
  id: string;
  startTime: string;
  endTime: string;
  type: string;
}

/**
 * Form data interface
 */
interface ScheduleFormData {
  userId: string;
  scheduleType: "regular" | "temporary" | "override";
  effectiveFrom: Date;
  effectiveTo: Date | null;
  serviceTypes: string[];
  // For day mode
  dayOfWeek: number;
  timeBlocks: TimeBlock[];
  // For week mode
  weekSchedule: Map<number, TimeBlock[]>;
}

/**
 * Validation error interface
 */
interface ValidationError {
  field: string;
  message: string;
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION
// ============================================================================

export function StaffScheduleDialog({
  open,
  onOpenChange,
  schedule,
  users,
  onSuccess,
  mode = "day",
}: StaffScheduleDialogProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT
  // ==========================================================================

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>(
    [],
  );

  // Dialog mode state
  const [dialogMode, setDialogMode] = useState<"day" | "week">(mode);

  // Form state
  const [formData, setFormData] = useState<ScheduleFormData>({
    userId: "",
    scheduleType: "regular",
    effectiveFrom: new Date(),
    effectiveTo: null,
    serviceTypes: [],
    dayOfWeek: 1,
    timeBlocks: [
      {
        id: crypto.randomUUID(),
        startTime: "09:00",
        endTime: "17:00",
        breaks: [],
      },
    ],
    weekSchedule: new Map(),
  });

  // Date picker state
  const [showEffectiveFromPicker, setShowEffectiveFromPicker] = useState(false);
  const [showEffectiveToPicker, setShowEffectiveToPicker] = useState(false);

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS
  // ==========================================================================

  /**
   * Effect: Load schedule data when editing
   * Runs: When dialog opens or schedule changes
   */
  useEffect(() => {
    if (open) {
      if (schedule) {
        // Edit mode - load existing schedule
        setFormData({
          userId: schedule.userId,
          scheduleType: schedule.scheduleType as
            | "regular"
            | "temporary"
            | "override",
          effectiveFrom: new Date(schedule.effectiveFrom),
          effectiveTo: schedule.effectiveTo
            ? new Date(schedule.effectiveTo)
            : null,
          serviceTypes: schedule.serviceTypes,
          dayOfWeek: schedule.dayOfWeek,
          timeBlocks: [
            {
              id: crypto.randomUUID(),
              startTime: schedule.startTime,
              endTime: schedule.endTime,
              breaks: (schedule.breaks || []).map((breakItem: any) => ({
                ...breakItem,
                id: breakItem.id || crypto.randomUUID(),
              })),
            },
          ],
          weekSchedule: new Map(),
        });
        setDialogMode("day");
      } else {
        // Create mode - reset to defaults
        handleReset();
      }
      setError(null);
      setValidationErrors([]);
    }
  }, [schedule, open]);

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS
  // ==========================================================================

  /**
   * Handle form submission
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate form
    const errors = validateForm();
    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    setIsLoading(true);
    setError(null);
    setValidationErrors([]);

    try {
      if (schedule) {
        // Edit mode - update existing schedule
        await updateSchedule();
      } else {
        // Create mode - create new schedule(s)
        await createSchedule();
      }

      toast.success(
        schedule
          ? "Schedule updated successfully"
          : "Schedule(s) created successfully",
      );
      onSuccess();
      onOpenChange(false);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to save schedule";
      setError(errorMessage);
      console.error("StaffScheduleDialog error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Create new schedule(s)
   */
  const createSchedule = async () => {
    if (dialogMode === "day") {
      // Create schedules for single day with multiple time blocks
      await createDaySchedules();
    } else {
      // Create schedules for multiple days
      await createWeekSchedules();
    }
  };

  /**
   * Create schedules for a single day (potentially multiple time blocks)
   */
  const createDaySchedules = async () => {
    const schedules = formData.timeBlocks.map((block) => ({
      userId: formData.userId,
      scheduleType: formData.scheduleType,
      effectiveFrom: formData.effectiveFrom.toISOString(),
      effectiveTo: formData.effectiveTo?.toISOString(),
      dayOfWeek: formData.dayOfWeek,
      startTime: block.startTime,
      endTime: block.endTime,
      breaks: block.breaks,
      serviceTypes: formData.serviceTypes,
    }));

    // Create each schedule
    for (const scheduleData of schedules) {
      const response = await fetch("/api/schedules/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(scheduleData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create schedule");
      }
    }
  };

  /**
   * Create schedules for multiple days
   */
  const createWeekSchedules = async () => {
    const allSchedules: any[] = [];

    formData.weekSchedule.forEach((timeBlocks, dayOfWeek) => {
      timeBlocks.forEach((block) => {
        allSchedules.push({
          userId: formData.userId,
          scheduleType: formData.scheduleType,
          effectiveFrom: formData.effectiveFrom.toISOString(),
          effectiveTo: formData.effectiveTo?.toISOString(),
          dayOfWeek,
          startTime: block.startTime,
          endTime: block.endTime,
          breaks: block.breaks,
          serviceTypes: formData.serviceTypes,
        });
      });
    });

    // Create each schedule
    for (const scheduleData of allSchedules) {
      const response = await fetch("/api/schedules/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(scheduleData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create schedule");
      }
    }
  };

  /**
   * Update existing schedule
   */
  const updateSchedule = async () => {
    if (!schedule) return;

    const timeBlock = formData.timeBlocks[0];
    const response = await fetch(`/api/schedules/users/${schedule.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scheduleType: formData.scheduleType,
        effectiveFrom: formData.effectiveFrom.toISOString(),
        effectiveTo: formData.effectiveTo?.toISOString(),
        dayOfWeek: formData.dayOfWeek,
        startTime: timeBlock.startTime,
        endTime: timeBlock.endTime,
        breaks: timeBlock.breaks,
        serviceTypes: formData.serviceTypes,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to update schedule");
    }
  };

  /**
   * Handle form reset
   */
  const handleReset = () => {
    setFormData({
      userId: "",
      scheduleType: "regular",
      effectiveFrom: new Date(),
      effectiveTo: null,
      serviceTypes: [],
      dayOfWeek: 1,
      timeBlocks: [
        {
          id: crypto.randomUUID(),
          startTime: "09:00",
          endTime: "17:00",
          breaks: [],
        },
      ],
      weekSchedule: new Map(),
    });
    setError(null);
    setValidationErrors([]);
  };

  /**
   * Handle service type toggle
   */
  const handleServiceTypeToggle = (serviceType: string) => {
    setFormData((prev) => ({
      ...prev,
      serviceTypes: prev.serviceTypes.includes(serviceType)
        ? prev.serviceTypes.filter((st) => st !== serviceType)
        : [...prev.serviceTypes, serviceType],
    }));
  };

  /**
   * Add a new time block (for day mode)
   */
  const handleAddTimeBlock = () => {
    setFormData((prev) => ({
      ...prev,
      timeBlocks: [
        ...prev.timeBlocks,
        {
          id: crypto.randomUUID(),
          startTime: "09:00",
          endTime: "17:00",
          breaks: [],
        },
      ],
    }));
  };

  /**
   * Remove a time block
   */
  const handleRemoveTimeBlock = (blockId: string) => {
    setFormData((prev) => ({
      ...prev,
      timeBlocks: prev.timeBlocks.filter((block) => block.id !== blockId),
    }));
  };

  /**
   * Update a time block
   */
  const handleUpdateTimeBlock = (
    blockId: string,
    field: "startTime" | "endTime",
    value: string,
  ) => {
    setFormData((prev) => ({
      ...prev,
      timeBlocks: prev.timeBlocks.map((block) =>
        block.id === blockId ? { ...block, [field]: value } : block,
      ),
    }));
  };

  /**
   * Add time block to week schedule
   */
  const handleAddWeekTimeBlock = (dayOfWeek: number) => {
    setFormData((prev) => {
      const newWeekSchedule = new Map(prev.weekSchedule);
      const existingBlocks = newWeekSchedule.get(dayOfWeek) || [];
      newWeekSchedule.set(dayOfWeek, [
        ...existingBlocks,
        {
          id: crypto.randomUUID(),
          startTime: "09:00",
          endTime: "17:00",
          breaks: [],
        },
      ]);
      return { ...prev, weekSchedule: newWeekSchedule };
    });
  };

  /**
   * Remove time block from week schedule
   */
  const handleRemoveWeekTimeBlock = (dayOfWeek: number, blockId: string) => {
    setFormData((prev) => {
      const newWeekSchedule = new Map(prev.weekSchedule);
      const blocks = newWeekSchedule.get(dayOfWeek) || [];
      const updatedBlocks = blocks.filter((block) => block.id !== blockId);

      if (updatedBlocks.length === 0) {
        newWeekSchedule.delete(dayOfWeek);
      } else {
        newWeekSchedule.set(dayOfWeek, updatedBlocks);
      }

      return { ...prev, weekSchedule: newWeekSchedule };
    });
  };

  /**
   * Update time block in week schedule
   */
  const handleUpdateWeekTimeBlock = (
    dayOfWeek: number,
    blockId: string,
    field: "startTime" | "endTime",
    value: string,
  ) => {
    setFormData((prev) => {
      const newWeekSchedule = new Map(prev.weekSchedule);
      const blocks = newWeekSchedule.get(dayOfWeek) || [];
      newWeekSchedule.set(
        dayOfWeek,
        blocks.map((block) =>
          block.id === blockId ? { ...block, [field]: value } : block,
        ),
      );
      return { ...prev, weekSchedule: newWeekSchedule };
    });
  };

  /**
   * Add a break to a time block (day mode)
   */
  const handleAddBreak = (blockId: string) => {
    setFormData((prev) => ({
      ...prev,
      timeBlocks: prev.timeBlocks.map((block) =>
        block.id === blockId
          ? {
              ...block,
              breaks: [
                ...block.breaks,
                {
                  id: crypto.randomUUID(),
                  startTime: "12:00",
                  endTime: "13:00",
                  type: "lunch",
                },
              ],
            }
          : block,
      ),
    }));
  };

  /**
   * Remove a break from a time block (day mode)
   */
  const handleRemoveBreak = (blockId: string, breakId: string) => {
    setFormData((prev) => ({
      ...prev,
      timeBlocks: prev.timeBlocks.map((block) =>
        block.id === blockId
          ? {
              ...block,
              breaks: block.breaks.filter((b) => b.id !== breakId),
            }
          : block,
      ),
    }));
  };

  /**
   * Update a break in a time block (day mode)
   */
  const handleUpdateBreak = (
    blockId: string,
    breakId: string,
    field: "startTime" | "endTime" | "type",
    value: string,
  ) => {
    setFormData((prev) => ({
      ...prev,
      timeBlocks: prev.timeBlocks.map((block) =>
        block.id === blockId
          ? {
              ...block,
              breaks: block.breaks.map((b) =>
                b.id === breakId ? { ...b, [field]: value } : b,
              ),
            }
          : block,
      ),
    }));
  };

  /**
   * Add a break to a time block in week schedule
   */
  const handleAddWeekBreak = (dayOfWeek: number, blockId: string) => {
    setFormData((prev) => {
      const newWeekSchedule = new Map(prev.weekSchedule);
      const blocks = newWeekSchedule.get(dayOfWeek) || [];
      newWeekSchedule.set(
        dayOfWeek,
        blocks.map((block) =>
          block.id === blockId
            ? {
                ...block,
                breaks: [
                  ...block.breaks,
                  {
                    id: crypto.randomUUID(),
                    startTime: "12:00",
                    endTime: "13:00",
                    type: "lunch",
                  },
                ],
              }
            : block,
        ),
      );
      return { ...prev, weekSchedule: newWeekSchedule };
    });
  };

  /**
   * Remove a break from a time block in week schedule
   */
  const handleRemoveWeekBreak = (
    dayOfWeek: number,
    blockId: string,
    breakId: string,
  ) => {
    setFormData((prev) => {
      const newWeekSchedule = new Map(prev.weekSchedule);
      const blocks = newWeekSchedule.get(dayOfWeek) || [];
      newWeekSchedule.set(
        dayOfWeek,
        blocks.map((block) =>
          block.id === blockId
            ? {
                ...block,
                breaks: block.breaks.filter((b) => b.id !== breakId),
              }
            : block,
        ),
      );
      return { ...prev, weekSchedule: newWeekSchedule };
    });
  };

  /**
   * Update a break in a time block in week schedule
   */
  const handleUpdateWeekBreak = (
    dayOfWeek: number,
    blockId: string,
    breakId: string,
    field: "startTime" | "endTime" | "type",
    value: string,
  ) => {
    setFormData((prev) => {
      const newWeekSchedule = new Map(prev.weekSchedule);
      const blocks = newWeekSchedule.get(dayOfWeek) || [];
      newWeekSchedule.set(
        dayOfWeek,
        blocks.map((block) =>
          block.id === blockId
            ? {
                ...block,
                breaks: block.breaks.map((b) =>
                  b.id === breakId ? { ...b, [field]: value } : b,
                ),
              }
            : block,
        ),
      );
      return { ...prev, weekSchedule: newWeekSchedule };
    });
  };

  /**
   * Get break type options
   */
  const getBreakTypeOptions = () => [
    { value: "lunch", label: "Lunch" },
    { value: "coffee", label: "Coffee Break" },
    { value: "personal", label: "Personal" },
    { value: "other", label: "Other" },
  ];

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS
  // ==========================================================================

  /**
   * Validate form data
   */
  const validateForm = (): ValidationError[] => {
    const errors: ValidationError[] = [];

    if (!formData.userId) {
      errors.push({ field: "userId", message: "Please select a staff member" });
    }

    if (formData.serviceTypes.length === 0) {
      errors.push({
        field: "serviceTypes",
        message: "Please select at least one service type",
      });
    }

    if (dialogMode === "day") {
      // Validate time blocks for day mode
      const blockErrors = validateTimeBlocks(formData.timeBlocks);
      errors.push(...blockErrors);
    } else {
      // Validate week schedule
      if (formData.weekSchedule.size === 0) {
        errors.push({
          field: "weekSchedule",
          message: "Please add schedules for at least one day",
        });
      }

      formData.weekSchedule.forEach((timeBlocks, dayOfWeek) => {
        const blockErrors = validateTimeBlocks(timeBlocks);
        errors.push(
          ...blockErrors.map((err) => ({
            ...err,
            field: `${getDayName(dayOfWeek)}: ${err.field}`,
          })),
        );
      });
    }

    return errors;
  };

  /**
   * Validate time blocks for overlaps and breaks
   */
  const validateTimeBlocks = (timeBlocks: TimeBlock[]): ValidationError[] => {
    const errors: ValidationError[] = [];

    // Check for overlapping time blocks
    for (let i = 0; i < timeBlocks.length; i++) {
      for (let j = i + 1; j < timeBlocks.length; j++) {
        if (timeBlocksOverlap(timeBlocks[i], timeBlocks[j])) {
          errors.push({
            field: "timeBlocks",
            message: `Time blocks ${timeBlocks[i].startTime}-${timeBlocks[i].endTime} and ${timeBlocks[j].startTime}-${timeBlocks[j].endTime} overlap`,
          });
        }
      }
    }

    // Validate breaks within each time block
    timeBlocks.forEach((block, index) => {
      const breakErrors = validateBreaks(block);
      errors.push(
        ...breakErrors.map((err) => ({
          ...err,
          field: `Time block ${index + 1}: ${err.field}`,
        })),
      );
    });

    return errors;
  };

  /**
   * Check if two time blocks overlap
   */
  const timeBlocksOverlap = (block1: TimeBlock, block2: TimeBlock): boolean => {
    const start1 = timeToMinutes(block1.startTime);
    const end1 = timeToMinutes(block1.endTime);
    const start2 = timeToMinutes(block2.startTime);
    const end2 = timeToMinutes(block2.endTime);

    return start1 < end2 && end1 > start2;
  };

  /**
   * Validate breaks within a time block
   */
  const validateBreaks = (timeBlock: TimeBlock): ValidationError[] => {
    const errors: ValidationError[] = [];
    const blockStart = timeToMinutes(timeBlock.startTime);
    const blockEnd = timeToMinutes(timeBlock.endTime);

    timeBlock.breaks.forEach((breakItem, index) => {
      const breakStart = timeToMinutes(breakItem.startTime);
      const breakEnd = timeToMinutes(breakItem.endTime);

      // Check if break is within time block
      if (breakStart < blockStart || breakEnd > blockEnd) {
        errors.push({
          field: "breaks",
          message: `Break ${index + 1} (${breakItem.startTime}-${breakItem.endTime}) falls outside time block (${timeBlock.startTime}-${timeBlock.endTime})`,
        });
      }

      // Check for overlapping breaks
      for (let j = index + 1; j < timeBlock.breaks.length; j++) {
        const otherBreak = timeBlock.breaks[j];
        const otherStart = timeToMinutes(otherBreak.startTime);
        const otherEnd = timeToMinutes(otherBreak.endTime);

        if (breakStart < otherEnd && breakEnd > otherStart) {
          errors.push({
            field: "breaks",
            message: `Breaks ${index + 1} and ${j + 1} overlap`,
          });
        }
      }
    });

    return errors;
  };

  /**
   * Convert time string to minutes
   */
  const timeToMinutes = (time: string): number => {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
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

  /**
   * Get service type options
   */
  const getServiceTypeOptions = () => [
    { value: "lab_test", label: "Lab Test" },
    { value: "sonography", label: "Sonography" },
    { value: "xray", label: "X-Ray" },
    { value: "ct_scan", label: "CT Scan" },
    { value: "mri", label: "MRI" },
    { value: "consultation", label: "Consultation" },
  ];

  // ==========================================================================
  // SECTION 7: RENDER LOGIC
  // ==========================================================================

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {schedule ? "Edit Schedule" : "Create Schedule"}
          </DialogTitle>
        </DialogHeader>

        {/* Error Display */}
        {error && (
          <Alert variant="destructive" className="mb-4">
            <XCircle className="h-4 w-4" />
            <div className="ml-2">
              <p className="text-sm font-medium">Error</p>
              <p className="text-sm">{error}</p>
            </div>
          </Alert>
        )}

        {/* Validation Errors */}
        {validationErrors.length > 0 && (
          <Alert variant="destructive" className="mb-4">
            <XCircle className="h-4 w-4" />
            <div className="ml-2">
              <p className="text-sm font-medium">
                Please fix the following errors:
              </p>
              <ul className="text-sm list-disc list-inside mt-1">
                {validationErrors.map((err, index) => (
                  <li key={index}>{err.message}</li>
                ))}
              </ul>
            </div>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Mode Selection (only in create mode) */}
          {!schedule && (
            <Tabs
              value={dialogMode}
              onValueChange={(value) => setDialogMode(value as "day" | "week")}
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="day">Single Day</TabsTrigger>
                <TabsTrigger value="week">Multiple Days</TabsTrigger>
              </TabsList>
            </Tabs>
          )}

          {/* User Selection */}
          <div className="space-y-2">
            <Label htmlFor="user-select">Staff Member *</Label>
            <Select
              value={formData.userId}
              onValueChange={(value) =>
                setFormData({ ...formData, userId: value })
              }
              disabled={isLoading || !!schedule}
            >
              <SelectTrigger id="user-select">
                <SelectValue placeholder="Select staff member" />
              </SelectTrigger>
              <SelectContent>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.firstName} {user.lastName} ({user.role})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Schedule Type */}
          <div className="space-y-2">
            <Label htmlFor="schedule-type">Schedule Type *</Label>
            <Select
              value={formData.scheduleType}
              onValueChange={(value) =>
                setFormData({ ...formData, scheduleType: value as any })
              }
              disabled={isLoading}
            >
              <SelectTrigger id="schedule-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="regular">Regular</SelectItem>
                <SelectItem value="temporary">Temporary</SelectItem>
                <SelectItem value="override">Override</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Effective From *</Label>
              <Popover
                open={showEffectiveFromPicker}
                onOpenChange={setShowEffectiveFromPicker}
              >
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal"
                    disabled={isLoading}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.effectiveFrom
                      ? format(formData.effectiveFrom, "PPP")
                      : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={formData.effectiveFrom}
                    onSelect={(date) => {
                      if (date) {
                        setFormData({ ...formData, effectiveFrom: date });
                        setShowEffectiveFromPicker(false);
                      }
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label>Effective To (Optional)</Label>
              <Popover
                open={showEffectiveToPicker}
                onOpenChange={setShowEffectiveToPicker}
              >
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal"
                    disabled={isLoading}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.effectiveTo
                      ? format(formData.effectiveTo, "PPP")
                      : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={formData.effectiveTo || undefined}
                    onSelect={(date) => {
                      setFormData({ ...formData, effectiveTo: date || null });
                      setShowEffectiveToPicker(false);
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Service Types */}
          <div className="space-y-2">
            <Label>Service Types *</Label>
            <div className="grid grid-cols-2 gap-2">
              {getServiceTypeOptions().map((option) => (
                <div key={option.value} className="flex items-center space-x-2">
                  <Checkbox
                    id={`service-${option.value}`}
                    checked={formData.serviceTypes.includes(option.value)}
                    onCheckedChange={() =>
                      handleServiceTypeToggle(option.value)
                    }
                    disabled={isLoading}
                  />
                  <Label
                    htmlFor={`service-${option.value}`}
                    className="text-sm font-normal cursor-pointer"
                  >
                    {option.label}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          {/* Day/Week Content */}
          {dialogMode === "day" ? (
            <div className="space-y-4">
              {/* Day of Week Selection */}
              <div className="space-y-2">
                <Label>Day of Week *</Label>
                <Select
                  value={formData.dayOfWeek.toString()}
                  onValueChange={(value) =>
                    setFormData({ ...formData, dayOfWeek: parseInt(value) })
                  }
                  disabled={isLoading || !!schedule}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Sunday</SelectItem>
                    <SelectItem value="1">Monday</SelectItem>
                    <SelectItem value="2">Tuesday</SelectItem>
                    <SelectItem value="3">Wednesday</SelectItem>
                    <SelectItem value="4">Thursday</SelectItem>
                    <SelectItem value="5">Friday</SelectItem>
                    <SelectItem value="6">Saturday</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Time Blocks */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Time Blocks *</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddTimeBlock}
                    disabled={isLoading}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add Time Block
                  </Button>
                </div>

                <div className="space-y-3">
                  {formData.timeBlocks.map((block, index) => (
                    <Card key={block.id} className="p-4">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <Badge variant="outline">Block {index + 1}</Badge>
                          {formData.timeBlocks.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveTimeBlock(block.id)}
                              disabled={isLoading}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-2">
                            <Label htmlFor={`start-${block.id}`}>
                              Start Time
                            </Label>
                            <Input
                              id={`start-${block.id}`}
                              type="time"
                              value={block.startTime}
                              onChange={(e) =>
                                handleUpdateTimeBlock(
                                  block.id,
                                  "startTime",
                                  e.target.value,
                                )
                              }
                              disabled={isLoading}
                              required
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor={`end-${block.id}`}>End Time</Label>
                            <Input
                              id={`end-${block.id}`}
                              type="time"
                              value={block.endTime}
                              onChange={(e) =>
                                handleUpdateTimeBlock(
                                  block.id,
                                  "endTime",
                                  e.target.value,
                                )
                              }
                              disabled={isLoading}
                              required
                            />
                          </div>
                        </div>

                        {/* Breaks Management */}
                        <div className="pt-3 border-t space-y-2">
                          <div className="flex items-center justify-between">
                            <Label className="text-sm">Breaks</Label>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleAddBreak(block.id)}
                              disabled={isLoading}
                            >
                              <Plus className="h-3 w-3 mr-1" />
                              Add Break
                            </Button>
                          </div>

                          {block.breaks.length > 0 ? (
                            <div className="space-y-2">
                              {block.breaks.map((breakItem, breakIndex) => (
                                <div
                                  key={breakItem.id}
                                  className="flex items-start gap-2 p-2 bg-muted/50 rounded"
                                >
                                  <div className="flex-1 space-y-2">
                                    <div className="grid grid-cols-2 gap-2">
                                      <div className="space-y-1">
                                        <Label
                                          htmlFor={`break-start-${breakItem.id}`}
                                          className="text-xs"
                                        >
                                          Start
                                        </Label>
                                        <Input
                                          id={`break-start-${breakItem.id}`}
                                          type="time"
                                          value={breakItem.startTime}
                                          onChange={(e) =>
                                            handleUpdateBreak(
                                              block.id,
                                              breakItem.id,
                                              "startTime",
                                              e.target.value,
                                            )
                                          }
                                          disabled={isLoading}
                                          className="h-8"
                                          required
                                        />
                                      </div>
                                      <div className="space-y-1">
                                        <Label
                                          htmlFor={`break-end-${breakItem.id}`}
                                          className="text-xs"
                                        >
                                          End
                                        </Label>
                                        <Input
                                          id={`break-end-${breakItem.id}`}
                                          type="time"
                                          value={breakItem.endTime}
                                          onChange={(e) =>
                                            handleUpdateBreak(
                                              block.id,
                                              breakItem.id,
                                              "endTime",
                                              e.target.value,
                                            )
                                          }
                                          disabled={isLoading}
                                          className="h-8"
                                          required
                                        />
                                      </div>
                                    </div>
                                    <div className="space-y-1">
                                      <Label
                                        htmlFor={`break-type-${breakItem.id}`}
                                        className="text-xs"
                                      >
                                        Type
                                      </Label>
                                      <Select
                                        value={breakItem.type}
                                        onValueChange={(value) =>
                                          handleUpdateBreak(
                                            block.id,
                                            breakItem.id,
                                            "type",
                                            value,
                                          )
                                        }
                                        disabled={isLoading}
                                      >
                                        <SelectTrigger
                                          id={`break-type-${breakItem.id}`}
                                          className="h-8"
                                        >
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {getBreakTypeOptions().map(
                                            (option) => (
                                              <SelectItem
                                                key={option.value}
                                                value={option.value}
                                              >
                                                {option.label}
                                              </SelectItem>
                                            ),
                                          )}
                                        </SelectContent>
                                      </Select>
                                    </div>
                                  </div>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                      handleRemoveBreak(block.id, breakItem.id)
                                    }
                                    disabled={isLoading}
                                    className="mt-5"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-muted-foreground">
                              No breaks added
                            </p>
                          )}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>

                {!schedule && (
                  <p className="text-xs text-muted-foreground">
                    Add multiple time blocks to create a split schedule for this
                    day
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Week Schedule */}
              <div className="space-y-3">
                <Label>Weekly Schedule *</Label>
                <p className="text-sm text-muted-foreground">
                  Select days and add time blocks for each day
                </p>

                <div className="space-y-3">
                  {[0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => {
                    const dayBlocks =
                      formData.weekSchedule.get(dayOfWeek) || [];
                    const hasBlocks = dayBlocks.length > 0;

                    return (
                      <Card key={dayOfWeek} className="p-4">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Badge
                                variant={hasBlocks ? "default" : "outline"}
                              >
                                {getDayName(dayOfWeek)}
                              </Badge>
                              {hasBlocks && (
                                <span className="text-xs text-muted-foreground">
                                  {dayBlocks.length} block(s)
                                </span>
                              )}
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleAddWeekTimeBlock(dayOfWeek)}
                              disabled={isLoading}
                            >
                              <Plus className="h-4 w-4 mr-1" />
                              Add Block
                            </Button>
                          </div>

                          {hasBlocks && (
                            <div className="space-y-3 pl-4 border-l-2">
                              {dayBlocks.map((block, index) => (
                                <Card key={block.id} className="p-3">
                                  <div className="space-y-3">
                                    <div className="flex items-center gap-2">
                                      <div className="flex-1 grid grid-cols-2 gap-2">
                                        <Input
                                          type="time"
                                          value={block.startTime}
                                          onChange={(e) =>
                                            handleUpdateWeekTimeBlock(
                                              dayOfWeek,
                                              block.id,
                                              "startTime",
                                              e.target.value,
                                            )
                                          }
                                          disabled={isLoading}
                                          required
                                        />
                                        <Input
                                          type="time"
                                          value={block.endTime}
                                          onChange={(e) =>
                                            handleUpdateWeekTimeBlock(
                                              dayOfWeek,
                                              block.id,
                                              "endTime",
                                              e.target.value,
                                            )
                                          }
                                          disabled={isLoading}
                                          required
                                        />
                                      </div>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                          handleRemoveWeekTimeBlock(
                                            dayOfWeek,
                                            block.id,
                                          )
                                        }
                                        disabled={isLoading}
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </div>

                                    {/* Breaks for week mode */}
                                    <div className="space-y-2">
                                      <div className="flex items-center justify-between">
                                        <Label className="text-xs">
                                          Breaks
                                        </Label>
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          onClick={() =>
                                            handleAddWeekBreak(
                                              dayOfWeek,
                                              block.id,
                                            )
                                          }
                                          disabled={isLoading}
                                        >
                                          <Plus className="h-3 w-3 mr-1" />
                                          Add
                                        </Button>
                                      </div>

                                      {block.breaks.length > 0 && (
                                        <div className="space-y-2">
                                          {block.breaks.map((breakItem) => (
                                            <div
                                              key={breakItem.id}
                                              className="flex items-center gap-2 p-2 bg-muted/30 rounded"
                                            >
                                              <div className="flex-1 grid grid-cols-3 gap-1">
                                                <Input
                                                  type="time"
                                                  value={breakItem.startTime}
                                                  onChange={(e) =>
                                                    handleUpdateWeekBreak(
                                                      dayOfWeek,
                                                      block.id,
                                                      breakItem.id,
                                                      "startTime",
                                                      e.target.value,
                                                    )
                                                  }
                                                  disabled={isLoading}
                                                  className="h-7 text-xs"
                                                  required
                                                />
                                                <Input
                                                  type="time"
                                                  value={breakItem.endTime}
                                                  onChange={(e) =>
                                                    handleUpdateWeekBreak(
                                                      dayOfWeek,
                                                      block.id,
                                                      breakItem.id,
                                                      "endTime",
                                                      e.target.value,
                                                    )
                                                  }
                                                  disabled={isLoading}
                                                  className="h-7 text-xs"
                                                  required
                                                />
                                                <Select
                                                  value={breakItem.type}
                                                  onValueChange={(value) =>
                                                    handleUpdateWeekBreak(
                                                      dayOfWeek,
                                                      block.id,
                                                      breakItem.id,
                                                      "type",
                                                      value,
                                                    )
                                                  }
                                                  disabled={isLoading}
                                                >
                                                  <SelectTrigger className="h-7 text-xs">
                                                    <SelectValue />
                                                  </SelectTrigger>
                                                  <SelectContent>
                                                    {getBreakTypeOptions().map(
                                                      (option) => (
                                                        <SelectItem
                                                          key={option.value}
                                                          value={option.value}
                                                        >
                                                          {option.label}
                                                        </SelectItem>
                                                      ),
                                                    )}
                                                  </SelectContent>
                                                </Select>
                                              </div>
                                              <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                  handleRemoveWeekBreak(
                                                    dayOfWeek,
                                                    block.id,
                                                    breakItem.id,
                                                  )
                                                }
                                                disabled={isLoading}
                                              >
                                                <Trash2 className="h-3 w-3" />
                                              </Button>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </Card>
                              ))}
                            </div>
                          )}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Dialog Footer */}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {schedule ? "Update Schedule" : "Create Schedule"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// SECTION 8: EXPORT
// ============================================================================

export default StaffScheduleDialog;
