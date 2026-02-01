"use client";

import { useState, useEffect } from "react";
import useSWR from "swr";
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
} from "@healthai/ui";
import { Plus, Loader2, Edit } from "lucide-react";
import { toast } from "sonner";

interface AddProviderDialogProps {
  onSuccess?: () => void;
  trigger?: React.ReactNode;
  provider?: any; // For edit mode
  mode?: "create" | "edit";
}

export function AddProviderDialog({
  onSuccess,
  trigger,
  provider,
  mode = "create",
}: AddProviderDialogProps) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    type: "doctor",
    name: "",
    phone: "",
    email: "",
    hospitalName: "",
    address: "",
    city: "",
    state: "",
    commissionType: "percentage",
    commissionValue: 0,
    bankName: "",
    accountNumber: "",
    ifscCode: "",
    panNumber: "",
  });

  // ==========================================================================
  // DATA FETCHING (SWR)
  // ==========================================================================

  /**
   * Fetcher function for states
   */
  const fetcher = async (url: string) => {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error("Failed to fetch states");
    }
    const data = await res.json();
    // API returns array directly, not { states: [] }
    return Array.isArray(data) ? data.map((s: any) => s.name) : [];
  };

  /**
   * SWR hook for states
   * Only fetches when dialog is open
   */
  const { data: states = [], isLoading: loadingStates } = useSWR<string[]>(
    open ? "/api/states?countryCode=IN" : null,
    fetcher,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
    },
  );

  // ==========================================================================
  // SIDE EFFECTS
  // ==========================================================================

  // Populate form data when in edit mode
  useEffect(() => {
    if (mode === "edit" && provider) {
      setFormData({
        type: provider.type || "doctor",
        name: provider.name || "",
        phone: provider.phone || "",
        email: provider.email || "",
        hospitalName: provider.hospitalName || "",
        address: provider.address || "",
        city: provider.city || "",
        state: provider.state || "",
        commissionType: provider.commissionType || "percentage",
        commissionValue: provider.commissionValue || 0,
        bankName: provider.bankName || "",
        accountNumber: provider.accountNumber || "",
        ifscCode: provider.ifscCode || "",
        panNumber: provider.panNumber || "",
      });
    }
  }, [mode, provider]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const url =
        mode === "edit"
          ? `/api/referring-providers/${provider.id}`
          : "/api/referring-providers";

      const method = mode === "edit" ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const error = await res.text();
        throw new Error(error || `Failed to ${mode} provider`);
      }

      toast.success(
        `Provider ${mode === "edit" ? "updated" : "added"} successfully`,
      );
      setOpen(false);

      // Reset form only in create mode
      if (mode === "create") {
        setFormData({
          type: "doctor",
          name: "",
          phone: "",
          email: "",
          hospitalName: "",
          address: "",
          city: "",
          state: "",
          commissionType: "percentage",
          commissionValue: 0,
          bankName: "",
          accountNumber: "",
          ifscCode: "",
          panNumber: "",
        });
      }

      onSuccess?.();
    } catch (error: any) {
      console.error(`Error ${mode}ing provider:`, error);
      toast.error(error.message || `Failed to ${mode} provider`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button>
            {mode === "edit" ? (
              <>
                <Edit className="mr-2 h-4 w-4" />
                Edit Provider
              </>
            ) : (
              <>
                <Plus className="mr-2 h-4 w-4" />
                Add Provider
              </>
            )}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {mode === "edit"
              ? "Edit Referring Provider"
              : "Add Referring Provider"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-muted-foreground">
              Basic Information
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="type">Provider Type</Label>
                <Select
                  value={formData.type}
                  onValueChange={(value) =>
                    setFormData({ ...formData, type: value })
                  }
                >
                  <SelectTrigger id="type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="doctor">Doctor</SelectItem>
                    <SelectItem value="hospital">Hospital</SelectItem>
                    <SelectItem value="clinic">Clinic</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone *</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2 col-span-2">
                <Label htmlFor="hospitalName">Hospital/Clinic Name</Label>
                <Input
                  id="hospitalName"
                  value={formData.hospitalName}
                  onChange={(e) =>
                    setFormData({ ...formData, hospitalName: e.target.value })
                  }
                />
              </div>
            </div>
          </div>

          {/* Address Information */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-muted-foreground">
              Address
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  value={formData.city}
                  onChange={(e) =>
                    setFormData({ ...formData, city: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="state">State</Label>
                <Select
                  value={formData.state}
                  onValueChange={(value) =>
                    setFormData({ ...formData, state: value })
                  }
                  disabled={loadingStates}
                >
                  <SelectTrigger id="state">
                    <SelectValue
                      placeholder={
                        loadingStates ? "Loading states..." : "Select state"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {states.map((state) => (
                      <SelectItem key={state} value={state}>
                        {state}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Commission Information */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-muted-foreground">
              Commission
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="commissionType">Commission Type</Label>
                <Select
                  value={formData.commissionType}
                  onValueChange={(value) =>
                    setFormData({ ...formData, commissionType: value })
                  }
                >
                  <SelectTrigger id="commissionType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Percentage</SelectItem>
                    <SelectItem value="fixed">Fixed Amount</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="commissionValue">
                  Commission Value{" "}
                  {formData.commissionType === "percentage" ? "(%)" : "(₹)"}
                </Label>
                <Input
                  id="commissionValue"
                  type="number"
                  min="0"
                  step={formData.commissionType === "percentage" ? "0.1" : "1"}
                  value={formData.commissionValue}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      commissionValue: parseFloat(e.target.value) || 0,
                    })
                  }
                />
              </div>
            </div>
          </div>

          {/* Banking Information */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-muted-foreground">
              Banking Details
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="bankName">Bank Name</Label>
                <Input
                  id="bankName"
                  value={formData.bankName}
                  onChange={(e) =>
                    setFormData({ ...formData, bankName: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="accountNumber">Account Number</Label>
                <Input
                  id="accountNumber"
                  value={formData.accountNumber}
                  onChange={(e) =>
                    setFormData({ ...formData, accountNumber: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="ifscCode">IFSC Code</Label>
                <Input
                  id="ifscCode"
                  value={formData.ifscCode}
                  onChange={(e) =>
                    setFormData({ ...formData, ifscCode: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="panNumber">PAN Number</Label>
                <Input
                  id="panNumber"
                  value={formData.panNumber}
                  onChange={(e) =>
                    setFormData({ ...formData, panNumber: e.target.value })
                  }
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {mode === "edit" ? "Updating..." : "Creating..."}
                </>
              ) : (
                <>
                  {mode === "edit" ? (
                    <>
                      <Edit className="mr-2 h-4 w-4" />
                      Update Provider
                    </>
                  ) : (
                    <>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Provider
                    </>
                  )}
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
