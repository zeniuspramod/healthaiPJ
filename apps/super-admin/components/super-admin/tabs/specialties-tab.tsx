"use client"

import { useState, useEffect } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Button,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Badge,
  Switch,
  useToast,
} from "@healthai/ui"

import { Loader2, Stethoscope } from "lucide-react"

interface SpecialtiesTabProps {
  tenantId: string
  tenantName: string
  specialties: any[]
  onRefresh: () => void
}

export function SpecialtiesTab({ tenantId, tenantName, specialties, onRefresh }: SpecialtiesTabProps) {
  const { toast } = useToast()
  const [allSpecialties, setAllSpecialties] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  useEffect(() => {
    fetchAllSpecialties()
  }, [])

  const fetchAllSpecialties = async () => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/specialties')
      if (response.ok) {
        const data = await response.json()
        // API returns array directly, not wrapped in an object
        setAllSpecialties(Array.isArray(data) ? data : [])
      }
    } catch (error) {
      console.error("Failed to fetch specialties:", error)
      toast({
        title: "Error",
        description: "Failed to load specialties",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const isAssigned = (specialtyId: string) => {
    // specialties is an array of TenantSpecialty objects with specialtyId
    return specialties.some(ts => ts.specialtyId === specialtyId)
  }

  const handleToggle = async (specialtyId: string, checked: boolean) => {
    setTogglingId(specialtyId)
    try {
      if (checked) {
        // Assign specialty
        const response = await fetch(`/api/tenants/${tenantId}/specialties`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ specialtyId }),
        })

        if (!response.ok) {
          throw new Error('Failed to assign specialty')
        }

        toast({
          title: "Success",
          description: "Specialty assigned successfully",
        })
      } else {
        // Unassign specialty
        const response = await fetch(`/api/tenants/${tenantId}/specialties/${specialtyId}`, {
          method: 'DELETE',
        })

        if (!response.ok) {
          throw new Error('Failed to unassign specialty')
        }

        toast({
          title: "Success",
          description: "Specialty unassigned successfully",
        })
      }

      onRefresh()
    } catch (error) {
      console.error("Failed to toggle specialty:", error)
      toast({
        title: "Error",
        description: checked ? "Failed to assign specialty" : "Failed to unassign specialty",
        variant: "destructive",
      })
    } finally {
      setTogglingId(null)
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-[#1E3A5F]">Specialties</CardTitle>
          <CardDescription>
            Toggle specialties on/off to assign or unassign them for {tenantName}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-[#FF6B35]" />
            </div>
          ) : allSpecialties.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {allSpecialties.map((specialty) => {
                const assigned = isAssigned(specialty.id)
                const isToggling = togglingId === specialty.id

                return (
                  <div
                    key={specialty.id}
                    className={`flex items-center justify-between p-3 border rounded-lg transition-colors ${assigned ? 'bg-green-50 border-green-200' : 'bg-gray-50 hover:bg-gray-100'
                      }`}
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <Stethoscope className="h-5 w-5 text-[#FF6B35] flex-shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-[#1E3A5F] truncate">{specialty.name}</p>
                        {specialty.description && (
                          <p className="text-sm text-muted-foreground truncate">{specialty.description}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-2 flex-shrink-0">
                      {isToggling && <Loader2 className="h-4 w-4 animate-spin text-[#FF6B35]" />}
                      <Switch
                        checked={assigned}
                        onCheckedChange={(checked) => handleToggle(specialty.id, checked)}
                        disabled={isToggling}
                        className="data-[state=checked]:bg-[#FF6B35] data-[state=unchecked]:bg-gray-300"
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <Stethoscope className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No specialties available</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
