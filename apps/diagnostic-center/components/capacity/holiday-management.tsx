"use client";

import { useState, useEffect } from "react";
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
  Pagination,
} from "@healthai/ui";
import { Button, Badge } from "@healthai/ui";
import { Plus, Edit, Trash2, CalendarOff } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { HolidayDialog } from "./holiday-dialog";

export function HolidayManagement() {
  const [holidays, setHolidays] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedHoliday, setSelectedHoliday] = useState<any>(null);

  // Pagination state
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10); // Default page size

  useEffect(() => {
    fetchHolidays();
  }, []);

  const fetchHolidays = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/schedules/holidays");
      if (res.ok) {
        const data = await res.json();
        setHolidays(data);
      }
    } catch (error) {
      console.error("Error fetching holidays:", error);
      toast.error("Failed to load holidays");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (holidayId: string) => {
    if (!confirm("Are you sure you want to delete this holiday?")) return;

    try {
      const res = await fetch(`/api/schedules/holidays/${holidayId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        toast.success("Holiday deleted successfully");
        fetchHolidays();
      } else {
        toast.error("Failed to delete holiday");
      }
    } catch (error) {
      console.error("Error deleting holiday:", error);
      toast.error("Failed to delete holiday");
    }
  };

  const getHolidayTypeColor = (type: string) => {
    switch (type) {
      case "public_holiday":
        return "default";
      case "facility_closure":
        return "destructive";
      case "maintenance":
        return "secondary";
      default:
        return "outline";
    }
  };

  // Client-side pagination
  const totalRecords = holidays.length;
  const totalPages = Math.ceil(totalRecords / pageSize);
  const startIndex = (page - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedHolidays = holidays.slice(startIndex, endIndex);

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Holidays & Closures</CardTitle>
            <Button
              onClick={() => {
                setSelectedHoliday(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Holiday
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading...
            </div>
          ) : holidays.length === 0 ? (
            <div className="text-center py-12">
              <CalendarOff className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No holidays configured</p>
              <p className="text-sm text-muted-foreground mt-1">
                Add holidays to manage facility closures
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Holiday Name</TableHead>
                      <TableHead>Date Range</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Affected Services</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedHolidays.map((holiday) => (
                      <TableRow key={holiday.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <CalendarOff className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <div>{holiday.name}</div>
                              {holiday.description && (
                                <div className="text-xs text-muted-foreground mt-1">
                                  {holiday.description}
                                </div>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {format(new Date(holiday.startDate), "MMM d, yyyy")}
                            {holiday.startDate !== holiday.endDate && (
                              <>
                                {" "}
                                -{" "}
                                {format(
                                  new Date(holiday.endDate),
                                  "MMM d, yyyy",
                                )}
                              </>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Badge
                              variant={getHolidayTypeColor(holiday.holidayType)}
                            >
                              {holiday.holidayType.replace("_", " ")}
                            </Badge>
                            {holiday.isRecurring && (
                              <Badge variant="outline" className="text-xs">
                                Recurring
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {holiday.affectedServices &&
                          holiday.affectedServices.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {holiday.affectedServices.map(
                                (service: string, idx: number) => (
                                  <Badge
                                    key={idx}
                                    variant="outline"
                                    className="text-xs"
                                  >
                                    {service}
                                  </Badge>
                                ),
                              )}
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              All services
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedHoliday(holiday);
                                setDialogOpen(true);
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(holiday.id)}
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
                currentPage={page}
                totalPages={totalPages || 1}
                pageSize={pageSize}
                pageSizeOptions={[10, 20, 50, 100]}
                total={totalRecords}
                itemName="holidays"
                onPageChange={setPage}
                onPageSizeChange={(newSize) => {
                  setPageSize(newSize);
                  setPage(1); // Reset to first page when page size changes
                }}
                isLoading={loading}
                className="mt-4"
              />
            </>
          )}
        </CardContent>
      </Card>

      <HolidayDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        holiday={selectedHoliday}
        onSuccess={() => {
          fetchHolidays();
          setDialogOpen(false);
        }}
      />
    </>
  );
}
