"use client"

import * as React from "react"
import { Check, ChevronsUpDown, Search } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@healthai/ui"
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@healthai/ui"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@healthai/ui"

interface Patient {
    id: string
    firstName: string
    lastName: string
    mrn: string
}

interface PatientComboboxProps {
    patients: Patient[]
    value: string
    onChange: (value: string) => void
    disabled?: boolean
}

export function PatientCombobox({ patients, value, onChange, disabled }: PatientComboboxProps) {
    const [open, setOpen] = React.useState(false)
    const [searchQuery, setSearchQuery] = React.useState("")

    // Ensure patients is always an array
    const patientsList = Array.isArray(patients) ? patients : []

    const selectedPatient = patientsList.find((patient) => patient.id === value)

    const filteredPatients = patientsList.filter((patient) => {
        const fullName = `${patient.firstName} ${patient.lastName}`.toLowerCase()
        const mrn = patient.mrn.toLowerCase()
        const query = searchQuery.toLowerCase()
        return fullName.includes(query) || mrn.includes(query)
    })

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className="w-full justify-between"
                    disabled={disabled}
                >
                    {selectedPatient
                        ? `${selectedPatient.firstName} ${selectedPatient.lastName} (${selectedPatient.mrn})`
                        : "Select patient..."}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[400px] p-0" align="start">
                <div className="flex items-center border-b px-3" cmdk-input-wrapper="">
                    <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                    <input
                        className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
                        placeholder="Search by name or MRN..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
                <div className="max-h-[300px] overflow-y-auto overflow-x-hidden">
                    {filteredPatients.length === 0 ? (
                        <div className="py-6 text-center text-sm">No patient found.</div>
                    ) : (
                        <div className="p-1">
                            {filteredPatients.map((patient) => (
                                <div
                                    key={patient.id}
                                    className={cn(
                                        "relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-accent hover:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
                                        value === patient.id && "bg-accent text-accent-foreground"
                                    )}
                                    onClick={() => {
                                        onChange(patient.id)
                                        setOpen(false)
                                        setSearchQuery("")
                                    }}
                                >
                                    <Check
                                        className={cn(
                                            "mr-2 h-4 w-4",
                                            value === patient.id ? "opacity-100" : "opacity-0"
                                        )}
                                    />
                                    <div className="flex flex-col">
                                        <span className="font-medium">
                                            {patient.firstName} {patient.lastName}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            MRN: {patient.mrn}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </PopoverContent>
        </Popover>
    )
}
