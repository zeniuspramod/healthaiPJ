
"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, Badge, Button, Input } from "@healthai/ui"
import { UserDialog } from "@/components/settings/user-dialog"
import { Search, Edit, Mail, Phone, Trash2, Key, RefreshCcw } from "lucide-react"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@healthai/ui"

// Correct import if table is in shared UI and exported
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
import { toast } from "sonner"

interface User {
    id: string
    firstName: string
    lastName: string
    email: string
    role: string
    phone: string
    specialty?: string
    isActive: boolean
    createdAt: string
}

export default function UsersPage() {
    const [users, setUsers] = useState<User[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState("")

    // Delete Confirmation State
    const [userToDelete, setUserToDelete] = useState<User | null>(null)

    const [deleteLoading, setDeleteLoading] = useState(false)

    // Reactivate Confirmation State
    const [userToReactivate, setUserToReactivate] = useState<User | null>(null)
    const [reactivateLoading, setReactivateLoading] = useState(false)

    // Password Reset Confirmation State
    const [userToReset, setUserToReset] = useState<User | null>(null)
    const [resetLoading, setResetLoading] = useState(false)

    const fetchUsers = async () => {
        setLoading(true)
        try {
            const params = new URLSearchParams()
            if (search) params.append("search", search)

            const res = await fetch(`/api/users?${params.toString()}`)
            if (res.ok) {
                const data = await res.json()
                setUsers(data)
            }
        } catch (error) {
            console.error("Failed to fetch users", error)
        } finally {
            setLoading(false)
        }
    }

    const confirmDelete = async () => {
        if (!userToDelete) return

        setDeleteLoading(true)
        try {
            const res = await fetch(`/api/users/${userToDelete.id}`, {
                method: "DELETE"
            })

            if (!res.ok) {
                const error = await res.text()
                throw new Error(error)
            }

            toast.success("User deactivated successfully")
            setUsers(users.map(u => u.id === userToDelete.id ? { ...u, isActive: false } : u))
            setUserToDelete(null)
        } catch (error) {
            console.error(error)
            const errorMessage = error instanceof Error ? error.message : "Failed to delete user"
            toast.error(errorMessage)
        } finally {
            setDeleteLoading(false)
        }
    }

    const confirmReactivate = async () => {
        if (!userToReactivate) return

        setReactivateLoading(true)
        try {
            const res = await fetch(`/api/users/${userToReactivate.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ isActive: true }) // Reactivate
            })

            if (!res.ok) {
                const error = await res.text()
                throw new Error(error)
            }

            toast.success("User reactivated successfully")
            setUsers(users.map(u => u.id === userToReactivate.id ? { ...u, isActive: true } : u))
            setUserToReactivate(null)
        } catch (error) {
            console.error(error)
            const errorMessage = error instanceof Error ? error.message : "Failed to reactivate user"
            toast.error(errorMessage)
        } finally {
            setReactivateLoading(false)
        }
    }

    const confirmPasswordReset = async () => {
        if (!userToReset) return

        setResetLoading(true)
        try {
            const res = await fetch(`/api/users/${userToReset.id}/reset-password`, {
                method: "POST"
            })

            if (!res.ok) {
                const error = await res.text()
                throw new Error(error)
            }

            const data = await res.json()
            toast.success(data.message || "Password reset email sent")
            setUserToReset(null)
        } catch (error) {
            console.error(error)
            const errorMessage = error instanceof Error ? error.message : "Failed to initiate password reset"
            toast.error(errorMessage)
        } finally {
            setResetLoading(false)
        }
    }

    useEffect(() => {
        // Debounce search
        const timeout = setTimeout(fetchUsers, 500)
        return () => clearTimeout(timeout)
    }, [search])

    return (
        <div className="space-y-6 p-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
                    <p className="text-muted-foreground">Manage staff access and roles.</p>
                </div>
                <UserDialog onSuccess={fetchUsers} />
            </div>

            <Card>
                <CardHeader className="flex flex-row items-center gap-4 space-y-0">
                    <div className="relative flex-1">
                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search users..."
                            className="pl-8 max-w-sm"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>User</TableHead>
                                    <TableHead>Role</TableHead>
                                    <TableHead>Contact</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center">Loading...</TableCell>
                                    </TableRow>
                                ) : users.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center">No users found</TableCell>
                                    </TableRow>
                                ) : (
                                    users.map((user) => (
                                        <TableRow key={user.id}>
                                            <TableCell>
                                                <div className="flex flex-col">
                                                    <span className="font-medium">{user.firstName} {user.lastName}</span>
                                                    <span className="text-xs text-muted-foreground">{user.specialty}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className="capitalize">
                                                    {user.role}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col text-sm">
                                                    <div className="flex items-center gap-1">
                                                        <Mail className="h-3 w-3 text-muted-foreground" />
                                                        {user.email}
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        <Phone className="h-3 w-3 text-muted-foreground" />
                                                        {user.phone}
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={user.isActive ? "default" : "secondary"}>
                                                    {user.isActive ? "Active" : "Inactive"}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    {/* Edit Button */}
                                                    <UserDialog
                                                        mode="edit"
                                                        user={user}
                                                        onSuccess={fetchUsers}
                                                        trigger={
                                                            <Button variant="ghost" size="icon" title="Edit User">
                                                                <Edit className="h-4 w-4 text-blue-500" />
                                                            </Button>
                                                        }
                                                    />

                                                    {/* Reset Password Button */}
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        title="Reset Password"
                                                        onClick={() => setUserToReset(user)}
                                                    >
                                                        <Key className="h-4 w-4 text-orange-500" />
                                                    </Button>

                                                    {/* Delete/Reactivate Button */}
                                                    {user.isActive ? (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            title="Deactivate User"
                                                            onClick={() => setUserToDelete(user)}
                                                            className="text-destructive hover:text-destructive/90"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    ) : (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            title="Reactivate User"
                                                            onClick={() => setUserToReactivate(user)}
                                                            className="text-green-600 hover:text-green-700"
                                                        >
                                                            <RefreshCcw className="h-4 w-4" />
                                                        </Button>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            <AlertDialog open={!!userToDelete} onOpenChange={(open) => !open && setUserToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will deactivate access for <strong>{userToDelete?.firstName} {userToDelete?.lastName}</strong>.
                            They will no longer be able to log in. Historical data will be preserved.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleteLoading}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault()
                                confirmDelete()
                            }}
                            disabled={deleteLoading}
                            className="bg-destructive hover:bg-destructive/90"
                        >
                            {deleteLoading ? "Deactivating..." : "Deactivate User"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <AlertDialog open={!!userToReactivate} onOpenChange={(open) => !open && setUserToReactivate(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Reactivate User?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will reactivate access for <strong>{userToReactivate?.firstName} {userToReactivate?.lastName}</strong>.
                            They will be able to log in again with their existing credentials.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={reactivateLoading}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault()
                                confirmReactivate()
                            }}
                            disabled={reactivateLoading}
                            className="bg-green-600 hover:bg-green-700"
                        >
                            {reactivateLoading ? "Reactivating..." : "Reactivate User"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <AlertDialog open={!!userToReset} onOpenChange={(open) => !open && setUserToReset(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Reset Password?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will send a password reset email to <strong>{userToReset?.email}</strong>.
                            It will contain a secure link expiring in 24 hours. The user's current password will remain valid until reset.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={resetLoading}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault()
                                confirmPasswordReset()
                            }}
                            disabled={resetLoading}
                            className="bg-orange-500 hover:bg-orange-600"
                        >
                            {resetLoading ? "Sending Email..." : "Send Reset Link"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div >
    )
}
