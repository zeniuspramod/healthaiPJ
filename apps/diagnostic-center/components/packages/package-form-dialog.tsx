"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@healthai/ui";
import { Button, Input, Label, Textarea, Switch } from "@healthai/ui";
import { Loader2, Plus, X } from "lucide-react";
import { useToast } from "@healthai/ui";

interface LabTest {
  id: string;
  code: string;
  name: string;
  category: string;
  price: number; // API returns "price" not "mrp"
  type?: string;
}

interface TestPackage {
  id: string;
  code: string;
  name: string;
  category: string;
  description?: string;
  mrp: number;
  individualPrice: number;
  discountedPrice?: number;
  discountPercent: number;
  isActive: boolean;
  tests: Array<{ id: string; testId: string; test: { name: string } }>;
}

interface PackageFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  package?: TestPackage | null;
  onSave: () => void;
}

export function PackageFormDialog({
  open,
  onOpenChange,
  package: pkg,
  onSave,
}: PackageFormDialogProps) {
  const [loading, setLoading] = useState(false);
  const [availableTests, setAvailableTests] = useState<LabTest[]>([]);
  const [selectedTests, setSelectedTests] = useState<LabTest[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    code: "",
    name: "",
    category: "",
    description: "",
    mrp: 0,
    b2bPrice: 0,
    isActive: true,
    isCorporate: false,
  });

  useEffect(() => {
    if (open) {
      fetchTests();
      if (pkg) {
        setFormData({
          code: pkg.code,
          name: pkg.name,
          category: pkg.category,
          description: pkg.description || "",
          mrp: pkg.mrp,
          b2bPrice: 0,
          isActive: pkg.isActive,
          isCorporate: false,
        });
        // Load selected tests from package - need to fetch full test details
        fetchPackageTests(pkg.id);
      } else {
        resetForm();
      }
    }
  }, [open, pkg]);

  const fetchPackageTests = async (packageId: string) => {
    try {
      // Fetch all tests first
      const testsRes = await fetch("/api/tests");
      if (testsRes.ok) {
        const allTests = await testsRes.json();
        // Match package test IDs with full test details
        const pkgTestIds = pkg?.tests.map((t) => t.testId) || [];
        const pkgTests = allTests
          .filter(
            (test: LabTest) =>
              (test.type === "TEST" || test.type === "IMAGING") &&
              pkgTestIds.includes(test.id),
          )
          .map((test: LabTest) => ({
            ...test,
            price:
              typeof test.price === "number"
                ? test.price
                : parseFloat(String(test.price)) || 0,
          }));
        setSelectedTests(pkgTests);
      }
    } catch (error) {
      console.error("Failed to fetch package tests", error);
    }
  };

  const fetchTests = async () => {
    try {
      const res = await fetch("/api/tests");
      if (res.ok) {
        const data = await res.json();
        setAvailableTests(data);
      }
    } catch (error) {
      console.error("Failed to fetch tests", error);
    }
  };

  const resetForm = () => {
    setFormData({
      code: "",
      name: "",
      category: "",
      description: "",
      mrp: 0,
      b2bPrice: 0,
      isActive: true,
      isCorporate: false,
    });
    setSelectedTests([]);
    setSearchQuery("");
  };

  const handleAddTest = (test: LabTest) => {
    if (!selectedTests.find((t) => t.id === test.id)) {
      // Ensure price is a number
      const testWithNumericPrice = {
        ...test,
        price:
          typeof test.price === "number"
            ? test.price
            : parseFloat(String(test.price)) || 0,
      };
      setSelectedTests([...selectedTests, testWithNumericPrice]);
    }
    setSearchQuery("");
  };

  const handleRemoveTest = (testId: string) => {
    setSelectedTests(selectedTests.filter((t) => t.id !== testId));
  };

  const individualPrice = selectedTests.reduce((sum, test) => {
    const price =
      typeof test.price === "number"
        ? test.price
        : parseFloat(String(test.price)) || 0;
    return sum + price;
  }, 0);
  const discountPercent =
    individualPrice > 0
      ? ((individualPrice - formData.mrp) / individualPrice) * 100
      : 0;

  const handleSubmit = async () => {
    if (!formData.name || !formData.code || selectedTests.length === 0) {
      toast({
        title: "Validation Error",
        description:
          "Please fill in all required fields and select at least one test",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      // Calculate discount percent for the backend
      const calculatedDiscountPercent =
        individualPrice > 0
          ? ((individualPrice - formData.mrp) / individualPrice) * 100
          : 0;

      const payload = {
        code: formData.code,
        name: formData.name,
        category: formData.category || "General",
        description: formData.description,
        discountPercent: calculatedDiscountPercent,
        isActive: formData.isActive,
        isCorporate: formData.isCorporate,
        b2bPrice: formData.b2bPrice || undefined,
        testIds: selectedTests.map((t) => t.id),
      };

      const url = pkg ? `/api/packages/${pkg.id}` : "/api/packages";
      const method = pkg ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        toast({
          title: "Success",
          description: `Package ${pkg ? "updated" : "created"} successfully`,
        });
        onSave();
        onOpenChange(false);
      } else {
        const error = await res.json();
        throw new Error(error.error || "Save failed");
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.message || `Failed to ${pkg ? "update" : "create"} package`,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredTests = availableTests.filter(
    (test) =>
      (test.type === "TEST" || test.type === "IMAGING") && // Show lab tests and imaging services
      !selectedTests.find((t) => t.id === test.id) &&
      (test.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        test.code.toLowerCase().includes(searchQuery.toLowerCase())),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{pkg ? "Edit" : "Create"} Test Package</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Basic Information */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Package Code *</Label>
              <Input
                placeholder="PKG001"
                value={formData.code}
                onChange={(e) =>
                  setFormData({ ...formData, code: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Package Name *</Label>
              <Input
                placeholder="Complete Health Checkup"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Category</Label>
            <Input
              placeholder="Health Checkup, Diabetes, Thyroid, etc."
              value={formData.category}
              onChange={(e) =>
                setFormData({ ...formData, category: e.target.value })
              }
            />
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea
              placeholder="Describe what this package includes..."
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              rows={3}
            />
          </div>

          {/* Test Selection */}
          <div className="space-y-2">
            <Label>Select Tests *</Label>
            <div className="border rounded-lg p-4 space-y-3">
              <Input
                placeholder="Search tests to add..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />

              {searchQuery && filteredTests.length > 0 && (
                <div className="max-h-40 overflow-y-auto border rounded p-2 space-y-1">
                  {filteredTests.slice(0, 10).map((test) => (
                    <div
                      key={test.id}
                      className="flex items-center justify-between p-2 hover:bg-muted rounded cursor-pointer"
                      onClick={() => handleAddTest(test)}
                    >
                      <div>
                        <div className="font-medium text-sm">{test.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {test.code}
                        </div>
                      </div>
                      <div className="text-sm font-medium">₹{test.price}</div>
                    </div>
                  ))}
                </div>
              )}

              {selectedTests.length > 0 ? (
                <div className="space-y-2">
                  <div className="text-sm font-medium">
                    Selected Tests ({selectedTests.length})
                  </div>
                  {selectedTests.map((test) => (
                    <div
                      key={test.id}
                      className="flex items-center justify-between p-2 bg-muted rounded"
                    >
                      <span className="text-sm">{test.name}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveTest(test.id)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-muted-foreground text-center py-4">
                  No tests selected. Search and click to add tests.
                </div>
              )}
            </div>
          </div>

          {/* Pricing */}
          <div className="border rounded-lg p-4 bg-muted/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">
                Individual Test Price (Sum)
              </span>
              <span className="text-lg font-bold">
                ₹{individualPrice.toLocaleString("en-IN")}
              </span>
            </div>

            <div className="space-y-2">
              <Label>Package MRP *</Label>
              <Input
                type="number"
                placeholder="0"
                value={formData.mrp || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    mrp: parseFloat(e.target.value) || 0,
                  })
                }
              />
            </div>

            {discountPercent > 0 && (
              <div className="flex items-center justify-between text-green-600">
                <span className="text-sm font-medium">Discount</span>
                <span className="text-lg font-bold">
                  {discountPercent.toFixed(1)}% OFF
                </span>
              </div>
            )}
          </div>

          {/* Toggles */}
          <div className="flex items-center justify-between">
            <Label>Active</Label>
            <Switch
              checked={formData.isActive}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, isActive: checked })
              }
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {pkg ? "Update" : "Create"} Package
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
