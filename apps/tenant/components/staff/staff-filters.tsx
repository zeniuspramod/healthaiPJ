"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

export interface StaffFiltersState {
    department?: string
    role?: string
    employmentType?: string
}

interface StaffFiltersProps {
    filters: StaffFiltersState
    onFiltersChange: (filters: StaffFiltersState) => void
    className?: string
}

export function StaffFilters({
    filters,
    onFiltersChange,
    className,
}: StaffFiltersProps) {
    const handleFilterChange = (key: keyof StaffFiltersState, value: any) => {
        onFiltersChange({
            ...filters,
            [key]: value === "all" ? undefined : value,
        })
    }

    const clearFilters = () => {
        onFiltersChange({})
    }

    const hasActiveFilters = Object.values(filters).some((v) => v !== undefined)

    return (
        <div className={cn("flex flex-col gap-4 p-4", className)}>
            <div className="flex items-center justify-between">
                <h4 className="font-medium leading-none">Filters</h4>
                {hasActiveFilters && (
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-auto p-0 text-muted-foreground hover:text-primary"
                        onClick={clearFilters}
                    >
                        Clear all
                    </Button>
                )}
            </div>
            <div className="grid gap-4">
                <div className="grid gap-2">
                    <Label htmlFor="department">Department</Label>
                    <Select
                        value={filters.department || "all"}
                        onValueChange={(value) => handleFilterChange("department", value)}
                    >
                        <SelectTrigger id="department">
                            <SelectValue placeholder="All Departments" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Departments</SelectItem>
                            <SelectItem value="Cardiology">Cardiology</SelectItem>
                            <SelectItem value="Neurology">Neurology</SelectItem>
                            <SelectItem value="Pediatrics">Pediatrics</SelectItem>
                            <SelectItem value="Orthopedics">Orthopedics</SelectItem>
                            <SelectItem value="Emergency">Emergency</SelectItem>
                            <SelectItem value="Surgery">Surgery</SelectItem>
                            <SelectItem value="Radiology">Radiology</SelectItem>
                            <SelectItem value="Laboratory">Laboratory</SelectItem>
                            <SelectItem value="Pharmacy">Pharmacy</SelectItem>
                            <SelectItem value="Nursing">Nursing</SelectItem>
                            <SelectItem value="Administration">Administration</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="role">Role</Label>
                    <Select
                        value={filters.role || "all"}
                        onValueChange={(value) => handleFilterChange("role", value)}
                    >
                        <SelectTrigger id="role">
                            <SelectValue placeholder="All Roles" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Roles</SelectItem>
                            <SelectItem value="doctor">Doctor</SelectItem>
                            <SelectItem value="surgeon">Surgeon</SelectItem>
                            <SelectItem value="nurse">Nurse</SelectItem>
                            <SelectItem value="admin">Administrator</SelectItem>
                            <SelectItem value="receptionist">Receptionist</SelectItem>
                            <SelectItem value="pharmacist">Pharmacist</SelectItem>
                            <SelectItem value="lab_technician">Lab Technician</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="employmentType">Employment Type</Label>
                    <Select
                        value={filters.employmentType || "all"}
                        onValueChange={(value) => handleFilterChange("employmentType", value)}
                    >
                        <SelectTrigger id="employmentType">
                            <SelectValue placeholder="All Types" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Types</SelectItem>
                            <SelectItem value="full-time">Full Time</SelectItem>
                            <SelectItem value="part-time">Part Time</SelectItem>
                            <SelectItem value="contract">Contract</SelectItem>
                            <SelectItem value="intern">Intern</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
        </div>
    )
}
