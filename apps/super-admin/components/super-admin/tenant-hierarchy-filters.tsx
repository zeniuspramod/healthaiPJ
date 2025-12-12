"use client"

import { Label } from "@/components/ui"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui"
import { Badge } from "@/components/ui"
import { X } from "lucide-react"
import { Button } from "@/components/ui"

interface Specialty {
  id: string
  name: string
}

interface TenantHierarchyFiltersProps {
  organizationType: string
  onOrganizationTypeChange: (value: string) => void
  specialtyId: string
  onSpecialtyChange: (value: string) => void
  specialties: Specialty[]
  onClearFilters: () => void
}

export function TenantHierarchyFilters({
  organizationType,
  onOrganizationTypeChange,
  specialtyId,
  onSpecialtyChange,
  specialties,
  onClearFilters,
}: TenantHierarchyFiltersProps) {
  const hasActiveFilters = organizationType !== "all" || specialtyId !== "all"

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[#1E3A5F]">Filters</h3>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            className="h-8 text-xs"
          >
            <X className="h-3 w-3 mr-1" />
            Clear All
          </Button>
        )}
      </div>

      <div className="space-y-3">
        {/* Organization Type Filter */}
        <div className="space-y-2">
          <Label htmlFor="org-type-filter" className="text-xs">
            Organization Type
          </Label>
          <Select value={organizationType} onValueChange={onOrganizationTypeChange}>
            <SelectTrigger id="org-type-filter" className="h-9">
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="hospital">Hospital</SelectItem>
              <SelectItem value="clinic">Clinic</SelectItem>
              <SelectItem value="practice">Practice</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Specialty Filter */}
        <div className="space-y-2">
          <Label htmlFor="specialty-filter" className="text-xs">
            Specialty
          </Label>
          <Select value={specialtyId} onValueChange={onSpecialtyChange}>
            <SelectTrigger id="specialty-filter" className="h-9">
              <SelectValue placeholder="All Specialties" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Specialties</SelectItem>
              {specialties.map((specialty) => (
                <SelectItem key={specialty.id} value={specialty.id}>
                  {specialty.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Active Filters Display */}
      {hasActiveFilters && (
        <div className="pt-3 border-t">
          <p className="text-xs text-muted-foreground mb-2">Active Filters:</p>
          <div className="flex flex-wrap gap-2">
            {organizationType !== "all" && (
              <Badge variant="secondary" className="text-xs">
                Type: {organizationType}
                <button
                  onClick={() => onOrganizationTypeChange("all")}
                  className="ml-1 hover:text-destructive"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            )}
            {specialtyId !== "all" && (
              <Badge variant="secondary" className="text-xs">
                Specialty: {specialties.find((s) => s.id === specialtyId)?.name || "Unknown"}
                <button
                  onClick={() => onSpecialtyChange("all")}
                  className="ml-1 hover:text-destructive"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

