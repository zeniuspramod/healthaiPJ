"use client"

import { useState } from "react"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui"
import { Check, Search, UserPlus } from "lucide-react"
import { usePatients } from "@/lib/hooks/use-patients"
import { QuickAddPatientForm } from "./quick-add-patient-form"

interface PatientSearchSelectorProps {
  value?: string
  onChange?: (patientId: string) => void
  label?: string
  placeholder?: string
  required?: boolean
}

export function PatientSearchSelector({
  value,
  onChange,
  label = "Patient",
  placeholder = "Search patient...",
  required = false,
}: PatientSearchSelectorProps) {
  const [open, setOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [showQuickAdd, setShowQuickAdd] = useState(false)

  const { patients, mutate: mutatePatients } = usePatients()

  // Filter patients based on search query (minimum 3 characters)
  const filteredPatients =
    searchQuery.length >= 3
      ? patients?.filter((patient) => {
          const searchLower = searchQuery.toLowerCase()
          const fullName = `${patient.firstName} ${patient.lastName}`.toLowerCase()
          const email = patient.email?.toLowerCase() || ""
          const phone = patient.phone || ""
          return fullName.includes(searchLower) || email.includes(searchLower) || phone.includes(searchLower)
        })
      : patients

  // Get selected patient name for display
  const selectedPatient = patients?.find((p) => p.id === value)
  const selectedPatientName = selectedPatient ? `${selectedPatient.firstName} ${selectedPatient.lastName}` : ""

  const handlePatientCreated = async () => {
    // Refresh patients list
    await mutatePatients()
  }

  const handlePatientSelected = (patientId: string) => {
    onChange?.(patientId)
    setOpen(false)
    setSearchQuery("")
  }

  const handleQuickAddSuccess = (patientId: string) => {
    onChange?.(patientId)
    setShowQuickAdd(false)
    setOpen(false)
    setSearchQuery("")
  }

  return (
    <div className="space-y-2">
      {label && (
        <Label>
          {label} {required && "*"}
        </Label>
      )}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between">
            {selectedPatientName || placeholder}
            <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[400px] p-0" align="start">
          {!showQuickAdd ? (
            <div className="flex flex-col max-h-[400px]">
              <div className="p-3 border-b">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Type at least 3 characters..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>
              <div className="overflow-y-auto flex-1">
                {searchQuery.length < 3 ? (
                  <div className="py-8 text-center text-sm text-muted-foreground">
                    Type at least 3 characters to search patients
                  </div>
                ) : filteredPatients && filteredPatients.length > 0 ? (
                  <div className="p-2">
                    {filteredPatients.map((patient) => (
                      <button
                        key={patient.id}
                        onClick={() => handlePatientSelected(patient.id)}
                        className="w-full flex items-center gap-2 p-2 rounded hover:bg-accent text-left"
                      >
                        <Check className={`h-4 w-4 shrink-0 ${value === patient.id ? "opacity-100" : "opacity-0"}`} />
                        <div className="flex flex-col flex-1 min-w-0">
                          <span className="font-medium truncate">
                            {patient.firstName} {patient.lastName}
                          </span>
                          <span className="text-xs text-muted-foreground truncate">
                            {patient.phone} {patient.email && `• ${patient.email}`}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center">
                    <p className="text-sm text-muted-foreground mb-3">No patient found</p>
                    <Button size="sm" onClick={() => setShowQuickAdd(true)}>
                      <UserPlus className="mr-2 h-4 w-4" />
                      Add New Patient
                    </Button>
                  </div>
                )}
              </div>
              {searchQuery.length >= 3 && filteredPatients && filteredPatients.length > 0 && (
                <div className="border-t p-2">
                  <Button size="sm" variant="ghost" onClick={() => setShowQuickAdd(true)} className="w-full">
                    <UserPlus className="mr-2 h-4 w-4" />
                    Add New Patient
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <QuickAddPatientForm
              onSuccess={handleQuickAddSuccess}
              onCancel={() => setShowQuickAdd(false)}
              onPatientCreated={handlePatientCreated}
            />
          )}
        </PopoverContent>
      </Popover>
    </div>
  )
}
