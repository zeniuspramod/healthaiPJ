'use client'

import { useEffect, useState } from 'react'
import { StepProps } from '../tenant-onboarding-wizard'
import { Button, Checkbox, Label } from '@healthai/ui'
import { Loader2 } from 'lucide-react'

interface Specialty {
  id: string
  name: string
  description?: string
}

export function SpecialtiesStep({ data, onChange }: StepProps) {
  const [specialties, setSpecialties] = useState<Specialty[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Only show specialties for "clinic" organization type
  const shouldShowSpecialties = data.type === 'clinic'

  useEffect(() => {
    if (shouldShowSpecialties) {
      fetchSpecialties()
    } else {
      setIsLoading(false)
    }
  }, [shouldShowSpecialties])

  const fetchSpecialties = async () => {
    try {
      const response = await fetch('/api/specialties')
      const result = await response.json()
      // API returns array directly, not wrapped in object
      setSpecialties(Array.isArray(result) ? result : [])
    } catch (error) {
      console.error('Error fetching specialties:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const toggleSpecialty = (specialtyId: string) => {
    const currentIds = data.specialtyIds || []
    const newIds = currentIds.includes(specialtyId)
      ? currentIds.filter((id) => id !== specialtyId)
      : [...currentIds, specialtyId]

    onChange({ specialtyIds: newIds })
  }

  // If not a clinic, show message and allow skipping
  if (!shouldShowSpecialties) {
    return (
      <div className="space-y-6">
        <div className="text-center py-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
            <svg
              className="w-8 h-8 text-muted-foreground"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-semibold mb-2 text-[#1E3A5F]">
            Specialty Selection Not Available
          </h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Specialty selection is only available for <strong>Clinic</strong> organization types.
            You selected <strong className="capitalize">{data.type || 'Unknown'}</strong>.
          </p>
          <p className="text-xs text-muted-foreground mt-4">Click "Next" or "Skip" to continue.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2 text-[#1E3A5F]">
          Medical Specialties (Optional)
        </h3>
        <p className="text-sm text-muted-foreground">
          Select the medical specialties and services offered by this clinic. You can skip this step
          and configure specialties later.
        </p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : specialties.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <p>No specialties available.</p>
          <p className="text-sm mt-2">
            Please create specialties from the Specialties management page first.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {specialties.map((specialty) => (
            <div
              key={specialty.id}
              className="flex items-start space-x-3 p-4 border rounded-lg hover:bg-accent/50 transition-colors"
            >
              <Checkbox
                id={specialty.id}
                checked={data.specialtyIds?.includes(specialty.id)}
                onCheckedChange={() => toggleSpecialty(specialty.id)}
              />
              <div className="flex-1">
                <Label htmlFor={specialty.id} className="font-medium cursor-pointer">
                  {specialty.name}
                </Label>
                {specialty.description && (
                  <p className="text-sm text-muted-foreground mt-1">{specialty.description}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {data.specialtyIds && data.specialtyIds.length > 0 && (
        <div className="text-sm text-muted-foreground">
          {data.specialtyIds.length} {data.specialtyIds.length === 1 ? 'specialty' : 'specialties'}{' '}
          selected
        </div>
      )}
    </div>
  )
}
