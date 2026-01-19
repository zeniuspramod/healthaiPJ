"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button, Badge, Input } from "@healthai/ui"
import { Plus, Edit, Trash2, CalendarOff } from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"
import { HolidayDialog } from "./holiday-dialog"

export function HolidayManagement() {
    const [holidays, setHolidays] = useState<any[]>([])
    const [loading, setLoading] = useState(false)
    const [dialogOpen, setDialogOpen] = useState(false)
    const [selectedHoliday, setSelectedHoliday] = useState<any>(null)

    useEffect(() => {
        fetchHolidays()
    }, [])

    const fetchHolidays = async () => {
        setLoading(true)
        try {
            const res = await fetch('/api/schedules/holidays')
            if (res.ok) {
                const data = await res.json()
                setHolidays(data)
            }
        } catch (error) {
            console.error('Error fetching holidays:', error)
            toast.error('Failed to load holidays')
        } finally {
            setLoading(false)
        }
    }

    const handleDelete = async (holidayId: string) => {
        if (!confirm('Are you sure you want to delete this holiday?')) return

        try {
            const res = await fetch(`/api/schedules/holidays/${holidayId}`, {
                method: 'DELETE'
            })

            if (res.ok) {
                toast.success('Holiday deleted successfully')
                fetchHolidays()
            } else {
                toast.error('Failed to delete holiday')
            }
        } catch (error) {
            console.error('Error deleting holiday:', error)
            toast.error('Failed to delete holiday')
        }
    }

    const getHolidayTypeColor = (type: string) => {
        switch (type) {
            case 'public_holiday':
                return 'default'
            case 'facility_closure':
                return 'destructive'
            case 'maintenance':
                return 'secondary'
            default:
                return 'outline'
        }
    }

    const upcomingHolidays = holidays.filter(h => new Date(h.startDate) >= new Date())
    const pastHolidays = holidays.filter(h => new Date(h.startDate) < new Date())

    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle>Holidays & Closures</CardTitle>
                        <Button onClick={() => {
                            setSelectedHoliday(null)
                            setDialogOpen(true)
                        }}>
                            <Plus className="mr-2 h-4 w-4" />
                            Add Holiday
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="text-center py-8 text-muted-foreground">Loading...</div>
                    ) : holidays.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            No holidays configured. Add one to get started.
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {/* Upcoming Holidays */}
                            {upcomingHolidays.length > 0 && (
                                <div>
                                    <h3 className="font-semibold mb-3">Upcoming Holidays</h3>
                                    <div className="space-y-2">
                                        {upcomingHolidays.map((holiday) => (
                                            <div
                                                key={holiday.id}
                                                className="flex items-center justify-between p-4 border rounded-lg"
                                            >
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <CalendarOff className="h-4 w-4 text-muted-foreground" />
                                                        <h4 className="font-semibold">{holiday.name}</h4>
                                                        <Badge variant={getHolidayTypeColor(holiday.holidayType)}>
                                                            {holiday.holidayType.replace('_', ' ')}
                                                        </Badge>
                                                        {holiday.isRecurring && (
                                                            <Badge variant="outline">Recurring</Badge>
                                                        )}
                                                    </div>
                                                    {holiday.description && (
                                                        <p className="text-sm text-muted-foreground mb-2">
                                                            {holiday.description}
                                                        </p>
                                                    )}
                                                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                                        <span>
                                                            {format(new Date(holiday.startDate), 'MMM d, yyyy')}
                                                            {holiday.startDate !== holiday.endDate && (
                                                                <> - {format(new Date(holiday.endDate), 'MMM d, yyyy')}</>
                                                            )}
                                                        </span>
                                                        {holiday.affectedServices.length > 0 && (
                                                            <span>
                                                                Affects: {holiday.affectedServices.join(', ')}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => {
                                                            setSelectedHoliday(holiday)
                                                            setDialogOpen(true)
                                                        }}
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleDelete(holiday.id)}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Past Holidays */}
                            {pastHolidays.length > 0 && (
                                <div>
                                    <h3 className="font-semibold mb-3 text-muted-foreground">Past Holidays</h3>
                                    <div className="space-y-2 opacity-60">
                                        {pastHolidays.slice(0, 5).map((holiday) => (
                                            <div
                                                key={holiday.id}
                                                className="flex items-center justify-between p-3 border rounded-lg"
                                            >
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-medium">{holiday.name}</span>
                                                        <Badge variant="outline" className="text-xs">
                                                            {format(new Date(holiday.startDate), 'MMM d, yyyy')}
                                                        </Badge>
                                                    </div>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => handleDelete(holiday.id)}
                                                >
                                                    <Trash2 className="h-3 w-3" />
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>

            <HolidayDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                holiday={selectedHoliday}
                onSuccess={() => {
                    fetchHolidays()
                    setDialogOpen(false)
                }}
            />
        </>
    )
}
