"use client"

import { Card } from "@healthai/ui"
import { Calendar, Home, UserCheck } from "lucide-react"

interface BookingTypeSelectorProps {
    onSelect: (type: 'walk_in' | 'scheduled' | 'home_collection') => void
}

export function BookingTypeSelector({ onSelect }: BookingTypeSelectorProps) {
    const bookingTypes = [
        {
            type: 'walk_in' as const,
            icon: UserCheck,
            title: 'Walk-in',
            description: 'Patient is present at center',
            color: 'text-blue-600',
            bgColor: 'bg-blue-50 hover:bg-blue-100',
            borderColor: 'border-blue-200 hover:border-blue-300'
        },
        {
            type: 'scheduled' as const,
            icon: Calendar,
            title: 'Scheduled',
            description: 'Book appointment for later',
            color: 'text-green-600',
            bgColor: 'bg-green-50 hover:bg-green-100',
            borderColor: 'border-green-200 hover:border-green-300'
        },
        {
            type: 'home_collection' as const,
            icon: Home,
            title: 'Home Collection',
            description: 'Sample collection at home',
            color: 'text-purple-600',
            bgColor: 'bg-purple-50 hover:bg-purple-100',
            borderColor: 'border-purple-200 hover:border-purple-300'
        }
    ]

    return (
        <div className="space-y-4">
            <div className="text-center mb-6">
                <h3 className="text-lg font-semibold mb-2">Select Booking Type</h3>
                <p className="text-sm text-muted-foreground">
                    Choose how you want to register this patient
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {bookingTypes.map((booking) => {
                    const Icon = booking.icon
                    return (
                        <Card
                            key={booking.type}
                            className={`p-6 cursor-pointer transition-all border-2 ${booking.bgColor} ${booking.borderColor}`}
                            onClick={() => onSelect(booking.type)}
                        >
                            <div className="flex flex-col items-center text-center space-y-3">
                                <div className={`p-3 rounded-full bg-white ${booking.color}`}>
                                    <Icon className="h-8 w-8" />
                                </div>
                                <div>
                                    <h4 className="font-semibold text-base mb-1">{booking.title}</h4>
                                    <p className="text-xs text-muted-foreground">
                                        {booking.description}
                                    </p>
                                </div>
                            </div>
                        </Card>
                    )
                })}
            </div>

            <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-xs text-blue-900">
                    <strong>Note:</strong> Walk-in requires full payment. Scheduled and Home Collection allow optional payment.
                </p>
            </div>
        </div>
    )
}
