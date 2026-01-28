"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Checkbox,
  Badge,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@healthai/ui";
import { Calendar, Loader2, X, ChevronDown, Check } from "lucide-react";
import { toast } from "sonner";

interface CreateHomeCollectionSlotsDialogProps {
  children: React.ReactNode;
  onSuccess?: () => void;
}

interface ServiceableArea {
  id: string;
  pincode: string;
  areaName: string;
}

export function CreateHomeCollectionSlotsDialog({
  children,
  onSuccess,
}: CreateHomeCollectionSlotsDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // Areas state
  const [areas, setAreas] = useState<ServiceableArea[]>([]);
  const [loadingAreas, setLoadingAreas] = useState(false);
  const [areaSearchQuery, setAreaSearchQuery] = useState("");
  const [areaPopoverOpen, setAreaPopoverOpen] = useState(false);

  const [formData, setFormData] = useState({
    startDate: "",
    endDate: "",
    areaCodes: [] as string[], // Multiple area codes
    areaNames: [] as string[], // Multiple area names
    maxCollections: "8",
    startHour: "7", // 7 AM default for home collection
    endHour: "19", // 7 PM
    windowDuration: "2", // 1, 2, 3, or 4 hours
    skipHolidays: false,
  });

  useEffect(() => {
    if (open) {
      fetchAreas();
    }
  }, [open]);

  const fetchAreas = async () => {
    setLoadingAreas(true);
    try {
      const res = await fetch("/api/serviceable-areas");
      if (res.ok) {
        const data = await res.json();
        // Filter only active areas? Assuming API returns relevant ones.
        const active = data.filter((a: any) => a.isActive);
        setAreas(active);
      }
    } catch (error) {
      console.error("Error fetching areas", error);
      toast.error("Failed to load serviceable areas");
    } finally {
      setLoadingAreas(false);
    }
  };

  const handleAreaChange = (areaId: string) => {
    const area = areas.find((a) => a.id === areaId);
    if (area) {
      // Toggle area selection
      const isSelected = formData.areaCodes.includes(area.pincode);
      if (isSelected) {
        // Remove area
        setFormData({
          ...formData,
          areaCodes: formData.areaCodes.filter((code) => code !== area.pincode),
          areaNames: formData.areaNames.filter(
            (name) => name !== area.areaName,
          ),
        });
      } else {
        // Add area
        setFormData({
          ...formData,
          areaCodes: [...formData.areaCodes, area.pincode],
          areaNames: [...formData.areaNames, area.areaName],
        });
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.areaCodes.length === 0) {
      toast.error("Please select at least one serviceable area");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/home-collection/slots/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startDate: new Date(formData.startDate),
          endDate: new Date(formData.endDate),
          areaCodes: formData.areaCodes,
          areaNames: formData.areaNames,
          maxCollections: parseInt(formData.maxCollections),
          startHour: parseInt(formData.startHour),
          endHour: parseInt(formData.endHour),
          windowDuration: parseInt(formData.windowDuration),
          skipHolidays: formData.skipHolidays,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to create slots");
      }

      // Build success message
      let message = `Created ${data.slotsCreated} home collection slots`;
      if (data.daysSkipped > 0) {
        message += `\n(Skipped ${data.daysSkipped} days)`;
      }

      toast.success(message);
      setOpen(false);
      // Reset form
      setFormData({
        ...formData,
        startDate: "",
        endDate: "",
        areaCodes: [],
        areaNames: [],
        skipHolidays: false,
      });
      onSuccess?.();
    } catch (error: any) {
      console.error("Error creating slots:", error);
      toast.error(error.message || "Failed to create slots");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Create Home Collection Slots
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startDate">Start Date</Label>
              <Input
                id="startDate"
                type="date"
                value={formData.startDate}
                onChange={(e) =>
                  setFormData({ ...formData, startDate: e.target.value })
                }
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate">End Date</Label>
              <Input
                id="endDate"
                type="date"
                value={formData.endDate}
                onChange={(e) =>
                  setFormData({ ...formData, endDate: e.target.value })
                }
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Serviceable Areas (Select Multiple)</Label>
            <Popover open={areaPopoverOpen} onOpenChange={setAreaPopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={areaPopoverOpen}
                  className="w-full justify-between h-auto min-h-[40px] text-sm font-normal"
                >
                  <span className="truncate">
                    {formData.areaCodes.length === 0
                      ? "Select areas..."
                      : `${formData.areaCodes.length} area${formData.areaCodes.length === 1 ? "" : "s"} selected`}
                  </span>
                  <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[400px] p-0" align="start">
                <Command shouldFilter={false}>
                  <CommandInput
                    placeholder="Search areas..."
                    value={areaSearchQuery}
                    onValueChange={setAreaSearchQuery}
                  />
                  <CommandList>
                    {loadingAreas ? (
                      <div className="p-4 text-sm text-muted-foreground text-center">
                        Loading areas...
                      </div>
                    ) : (
                      (() => {
                        const filteredAreas = areas.filter(
                          (area) =>
                            area.areaName
                              .toLowerCase()
                              .includes(areaSearchQuery.toLowerCase()) ||
                            area.pincode
                              .toLowerCase()
                              .includes(areaSearchQuery.toLowerCase()),
                        );

                        if (filteredAreas.length === 0) {
                          return (
                            <CommandEmpty>
                              No areas found matching "{areaSearchQuery}"
                            </CommandEmpty>
                          );
                        }

                        return (
                          <CommandGroup>
                            {filteredAreas.map((area) => (
                              <CommandItem
                                key={area.id}
                                value={area.id}
                                onSelect={() => handleAreaChange(area.id)}
                                className="cursor-pointer"
                              >
                                <div className="flex items-center gap-2 flex-1">
                                  <div
                                    className={`h-4 w-4 border rounded flex items-center justify-center ${
                                      formData.areaCodes.includes(area.pincode)
                                        ? "bg-primary border-primary"
                                        : "border-input"
                                    }`}
                                  >
                                    {formData.areaCodes.includes(
                                      area.pincode,
                                    ) && (
                                      <Check className="h-3 w-3 text-primary-foreground" />
                                    )}
                                  </div>
                                  <div className="flex-1">
                                    <div className="text-sm font-medium">
                                      {area.areaName}
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                      {area.pincode}
                                    </div>
                                  </div>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        );
                      })()
                    )}
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            {formData.areaCodes.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {formData.areaNames.map((name, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="flex items-center gap-1"
                  >
                    {name}
                    <X
                      className="h-3 w-3 cursor-pointer"
                      onClick={() => {
                        setFormData({
                          ...formData,
                          areaCodes: formData.areaCodes.filter(
                            (_, i) => i !== index,
                          ),
                          areaNames: formData.areaNames.filter(
                            (_, i) => i !== index,
                          ),
                        });
                      }}
                    />
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="maxCollections">Max Collections per Slot</Label>
            <Input
              id="maxCollections"
              type="number"
              min="1"
              max="20"
              value={formData.maxCollections}
              onChange={(e) =>
                setFormData({ ...formData, maxCollections: e.target.value })
              }
              required
            />
            <p className="text-xs text-muted-foreground">
              Maximum number of visits per 2-hour window (typically 8)
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startHour">Start Hour</Label>
              <Select
                value={formData.startHour}
                onValueChange={(value) =>
                  setFormData({ ...formData, startHour: value })
                }
              >
                <SelectTrigger id="startHour">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 24 }, (_, i) => (
                    <SelectItem key={i} value={i.toString()}>
                      {i.toString().padStart(2, "0")}:00
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="endHour">End Hour</Label>
              <Select
                value={formData.endHour}
                onValueChange={(value) =>
                  setFormData({ ...formData, endHour: value })
                }
              >
                <SelectTrigger id="endHour">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 24 }, (_, i) => (
                    <SelectItem key={i} value={i.toString()}>
                      {i.toString().padStart(2, "0")}:00
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="windowDuration">Time Window Duration</Label>
            <Select
              value={formData.windowDuration}
              onValueChange={(value) =>
                setFormData({ ...formData, windowDuration: value })
              }
            >
              <SelectTrigger id="windowDuration">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">1 hour</SelectItem>
                <SelectItem value="2">2 hours</SelectItem>
                <SelectItem value="3">3 hours</SelectItem>
                <SelectItem value="4">4 hours</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Duration of each time slot (e.g., 2 hours = 7-9, 9-11, 11-13)
            </p>
          </div>

          <div className="space-y-3 border-t pt-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="skipHolidays">
                  Skip holidays automatically
                </Label>
                <p className="text-xs text-muted-foreground">
                  Don't create slots on public holidays
                </p>
              </div>
              <Switch
                id="skipHolidays"
                checked={formData.skipHolidays}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, skipHolidays: checked })
                }
              />
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Slots"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
