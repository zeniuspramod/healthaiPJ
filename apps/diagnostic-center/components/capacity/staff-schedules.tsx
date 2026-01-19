"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button, Badge } from "@healthai/ui"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@healthai/ui"
import { Edit, Trash2, Plus, Clock, Users as UsersIcon } from "lucide-react"
import { toast } from "sonner"
import { StaffScheduleDialog } from "./staff-schedule-dialog"

interface StaffSchedule {
    id: string
    userId: string
    dayOfWeek: number
    startTime: string
    endTime: string
    scheduleType: string
    serviceTypes: string[]
    user?: {
        firstName: string
        lastName: string
        role: string
        specialty?: string
    }
}

interface User {
    id: string
    firstName: string
    lastName: string
    role: string
    specialty?: string
}

export function StaffSchedules() {
    const [schedules, setSchedules] = useState<StaffSchedule[]>([])
    const [users, setUsers] = useState<User[]>([])
    const [loading, setLoading] = useState(true)
    const [dialogOpen, setDialogOpen] = useState(false)
    const [selectedSchedule, setSelectedSchedule] = useState<StaffSchedule | null>(null)
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
    const [scheduleToDelete, setScheduleToDelete] = useState<StaffSchedule | null>(null)

    useEffect(() => {
        fetchSchedules()
        fetchUsers()
    }, [])

    const fetchSchedules = async () => {
        setLoading(true)
        try {
            const res = await fetch('/api/schedules/users')
            if (res.ok) {
                const data = await res.json()
                setSchedules(data)
            }
        } catch (error) {
            console.error('Error fetching schedules:', error)
            toast.error('Failed to load schedules')
        } finally {
            setLoading(false)
        }
    }

    const fetchUsers = async () => {
        try {
            const res = await fetch('/api/users')
            if (res.ok) {
                const data = await res.json()
                setUsers(data)
            }
        } catch (error) {
            console.error('Error fetching users:', error)
        }
    }

    const handleDelete = async (schedule: StaffSchedule) => {
        setScheduleToDelete(schedule)
        setDeleteDialogOpen(true)
    }

    const confirmDelete = async () => {
        if (!scheduleToDelete) return

        try {
            const res = await fetch(`/api/schedules/users/${scheduleToDelete.id}`, {
                method: 'DELETE'
            })

            if (res.ok) {
                toast.success('Schedule deleted')
                fetchSchedules()
            } else {
                toast.error('Failed to delete schedule')
            }
        } catch (error) {
            console.error('Error deleting schedule:', error)
            toast.error('Failed to delete schedule')
        } finally {
            setDeleteDialogOpen(false)
            setScheduleToDelete(null)
        }
    }

    const getDayName = (dayOfWeek: number) => {
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
        return days[dayOfWeek]
    }

    const groupedSchedules = schedules.reduce((acc, schedule) => {
        const userId = schedule.userId
        if (!acc[userId]) {
            acc[userId] = []
        }
        acc[userId].push(schedule)
        return acc
    }, {} as Record<string, StaffSchedule[]>)

    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle>Staff Schedules</CardTitle>
                        <Button onClick={() => {
                            setSelectedSchedule(null)
                            setDialogOpen(true)
                        }}>
                            <Plus className="mr-2 h-4 w-4" />
                            Add Schedule
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="text-center py-8 text-muted-foreground">Loading...</div>
                    ) : Object.keys(groupedSchedules).length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            No schedules found. Create one to get started.
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {Object.entries(groupedSchedules).map(([userId, userSchedules]) => {
                                const user = userSchedules[0]?.user

                                return (
                                    <div key={userId} className="border rounded-lg p-4">
                                        <div className="flex items-center justify-between mb-4">
                                            <div>
                                                <h3 className="font-semibold text-lg">
                                                    {user?.firstName} {user?.lastName}
                                                </h3>
                                                <p className="text-sm text-muted-foreground">
                                                    {user?.role} {user?.specialty && `• ${user.specialty}`}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            {userSchedules.map((schedule) => (
                                                <div
                                                    key={schedule.id}
                                                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                                                >
                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <Badge variant="outline">
                                                                {getDayName(schedule.dayOfWeek)}
                                                            </Badge>
                                                            <Badge>
                                                                {schedule.scheduleType}
                                                            </Badge>
                                                        </div>
                                                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                                            <span className="flex items-center gap-1">
                                                                <Clock className="h-3 w-3" />
                                                                {schedule.startTime} - {schedule.endTime}
                                                            </span>
                                                            <span className="flex items-center gap-1">
                                                                <UsersIcon className="h-3 w-3" />
                                                                {schedule.serviceTypes.join(', ')}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => {
                                                                setSelectedSchedule(schedule)
                                                                setDialogOpen(true)
                                                            }}
                                                        >
                                                            <Edit className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => handleDelete(schedule)}
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </CardContent>
            </Card>

            <StaffScheduleDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                schedule={selectedSchedule}
                users={users}
                onSuccess={() => {
                    setDialogOpen(false)
                    setSelectedSchedule(null)
                    fetchSchedules()
                }}
            />

            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Schedule</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete this schedule? This action cannot be undone.
                            {scheduleToDelete && (
                                <div className="mt-2 p-2 bg-muted rounded">
                                    <div className="text-sm font-medium text-foreground">
                                        {scheduleToDelete.user?.firstName} {scheduleToDelete.user?.lastName}
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                        {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][scheduleToDelete.dayOfWeek]} • {scheduleToDelete.startTime} - {scheduleToDelete.endTime}
                                    </div>
                                </div>
                            )}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
