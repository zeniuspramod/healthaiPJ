"use client"

import { useState, useEffect } from "react"
import { Bell, X, CheckCircle, AlertCircle, Info } from "lucide-react"
import { Button, Badge } from "@healthai/ui"
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui"
import { ScrollArea } from "@healthai/ui"
import { useNotifications } from "@/lib/use-socket"
import { formatDistanceToNow } from "date-fns"

interface Notification {
    id: string
    type: "info" | "success" | "warning" | "error"
    title: string
    message: string
    timestamp: Date
    read: boolean
}

export function NotificationCenter() {
    const [notifications, setNotifications] = useState<Notification[]>([])
    const [open, setOpen] = useState(false)

    // Listen for real-time notifications
    useNotifications((notification) => {
        setNotifications(prev => [
            {
                ...notification,
                timestamp: new Date(notification.timestamp),
                read: false,
            },
            ...prev,
        ])
    })

    // Fetch existing notifications on mount
    useEffect(() => {
        fetchNotifications()
    }, [])

    const fetchNotifications = async () => {
        try {
            const res = await fetch("/api/notifications")
            if (res.ok) {
                const data = await res.json()
                setNotifications(data.map((n: any) => ({
                    ...n,
                    timestamp: new Date(n.timestamp),
                })))
            }
        } catch (error) {
            console.error("Failed to fetch notifications", error)
        }
    }

    const markAsRead = async (id: string) => {
        try {
            await fetch(`/api/notifications/${id}/read`, { method: "PUT" })
            setNotifications(prev =>
                prev.map(n => n.id === id ? { ...n, read: true } : n)
            )
        } catch (error) {
            console.error("Failed to mark notification as read", error)
        }
    }

    const markAllAsRead = async () => {
        try {
            await fetch("/api/notifications/read-all", { method: "PUT" })
            setNotifications(prev => prev.map(n => ({ ...n, read: true })))
        } catch (error) {
            console.error("Failed to mark all as read", error)
        }
    }

    const unreadCount = notifications.filter(n => !n.read).length

    const getIcon = (type: string) => {
        switch (type) {
            case "success": return <CheckCircle className="h-4 w-4 text-green-600" />
            case "warning": return <AlertCircle className="h-4 w-4 text-yellow-600" />
            case "error": return <AlertCircle className="h-4 w-4 text-red-600" />
            default: return <Info className="h-4 w-4 text-blue-600" />
        }
    }

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="sm" className="relative">
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                        <Badge
                            variant="destructive"
                            className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
                        >
                            {unreadCount > 9 ? "9+" : unreadCount}
                        </Badge>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-96 p-0" align="end">
                <div className="flex items-center justify-between p-4 border-b">
                    <h3 className="font-semibold">Notifications</h3>
                    {unreadCount > 0 && (
                        <Button variant="ghost" size="sm" onClick={markAllAsRead}>
                            Mark all as read
                        </Button>
                    )}
                </div>
                <ScrollArea className="h-[400px]">
                    {notifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <Bell className="h-12 w-12 text-muted-foreground opacity-20 mb-2" />
                            <p className="text-sm text-muted-foreground">No notifications</p>
                        </div>
                    ) : (
                        <div className="divide-y">
                            {notifications.map((notification) => (
                                <div
                                    key={notification.id}
                                    className={`p-4 hover:bg-muted/50 cursor-pointer transition-colors ${!notification.read ? "bg-blue-50/50" : ""
                                        }`}
                                    onClick={() => !notification.read && markAsRead(notification.id)}
                                >
                                    <div className="flex items-start gap-3">
                                        <div className="mt-0.5">{getIcon(notification.type)}</div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-start justify-between gap-2">
                                                <p className="font-medium text-sm">{notification.title}</p>
                                                {!notification.read && (
                                                    <div className="h-2 w-2 rounded-full bg-blue-600 flex-shrink-0 mt-1" />
                                                )}
                                            </div>
                                            <p className="text-sm text-muted-foreground mt-1">
                                                {notification.message}
                                            </p>
                                            <p className="text-xs text-muted-foreground mt-2">
                                                {formatDistanceToNow(notification.timestamp, { addSuffix: true })}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </ScrollArea>
            </PopoverContent>
        </Popover>
    )
}
