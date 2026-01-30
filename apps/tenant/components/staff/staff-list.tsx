"use client"

import { StaffWithUser } from "@/lib/hooks/use-staff"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Button } from "@healthai/ui"
import {
    Briefcase,
    Building2,
    Award,
    Mail,
    Phone,
    Calendar,
    Star,
    MoreHorizontal,
    Eye,
    Pencil,
    Trash2
} from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@healthai/ui"

interface StaffListProps {
    staff: StaffWithUser[]
    view: "grid" | "table"
    onEdit: (staff: StaffWithUser) => void
    onDelete: (staff: StaffWithUser) => void
}

export function StaffList({ staff, view, onEdit, onDelete }: StaffListProps) {
    if (staff.length === 0) {
        return (
            <Card>
                <CardContent className="py-12 text-center">
                    <Briefcase className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No staff members found</h3>
                    <p className="text-muted-foreground">
                        Try adjusting your filters or search query.
                    </p>
                </CardContent>
            </Card>
        )
    }

    if (view === "grid") {
        return (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {staff.map((member) => (
                    <Card key={member.id} className="hover:shadow-lg transition-shadow">
                        <CardHeader>
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-lg">
                                        {member.user?.firstName?.[0] || 'U'}
                                        {member.user?.lastName?.[0] || 'N'}
                                    </div>
                                    <div>
                                        <CardTitle className="text-lg">
                                            {member.user?.firstName || 'Unknown'} {member.user?.lastName || 'User'}
                                        </CardTitle>
                                        <p className="text-sm text-muted-foreground">{member.employeeId}</p>
                                    </div>
                                </div>
                                <Badge variant={member.user?.isActive ? "default" : "secondary"}>
                                    {member.user?.isActive ? "Active" : "Inactive"}
                                </Badge>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div className="flex items-center gap-2 text-sm">
                                <Briefcase className="h-4 w-4 text-muted-foreground" />
                                <span className="font-medium">{member.position}</span>
                            </div>
                            <div className="flex items-center gap-2 text-sm">
                                <Building2 className="h-4 w-4 text-muted-foreground" />
                                <span>Department ID: {member.departmentId}</span>
                            </div>
                            {member.specialization && (
                                <div className="flex items-center gap-2 text-sm">
                                    <Award className="h-4 w-4 text-muted-foreground" />
                                    <span>{member.specialization}</span>
                                </div>
                            )}
                            <div className="flex items-center gap-2 text-sm">
                                <Mail className="h-4 w-4 text-muted-foreground" />
                                <span className="truncate">{member.user?.email || 'No email'}</span>
                            </div>
                            {member.user?.phone && (
                                <div className="flex items-center gap-2 text-sm">
                                    <Phone className="h-4 w-4 text-muted-foreground" />
                                    <span>{member.user.phone}</span>
                                </div>
                            )}
                            <div className="flex items-center gap-2 text-sm">
                                <Calendar className="h-4 w-4 text-muted-foreground" />
                                <span>Joined {formatDate(member.joinDate)}</span>
                            </div>
                            <div className="flex gap-2 pt-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="flex-1 bg-transparent"
                                    onClick={() => onEdit(member)}
                                >
                                    <Pencil className="mr-2 h-4 w-4" />
                                    Edit
                                </Button>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8">
                                            <MoreHorizontal className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                        <DropdownMenuItem onClick={() => onEdit(member)}>
                                            <Pencil className="mr-2 h-4 w-4" />
                                            Edit Details
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                            className="text-destructive focus:text-destructive"
                                            onClick={() => onDelete(member)}
                                        >
                                            <Trash2 className="mr-2 h-4 w-4" />
                                            Delete Staff
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        )
    }

    return (
        <Card>
            <CardContent className="p-0">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="border-b bg-muted/50">
                            <tr>
                                <th className="px-4 py-3 text-left text-sm font-medium">Employee</th>
                                <th className="px-4 py-3 text-left text-sm font-medium">Position</th>
                                <th className="px-4 py-3 text-left text-sm font-medium">Department</th>
                                <th className="px-4 py-3 text-left text-sm font-medium">Contact</th>
                                <th className="px-4 py-3 text-left text-sm font-medium">Joined</th>
                                <th className="px-4 py-3 text-left text-sm font-medium">Status</th>
                                <th className="px-4 py-3 text-left text-sm font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {staff.map((member) => (
                                <tr key={member.id} className="hover:bg-muted/50">
                                    <td className="px-4 py-3">
                                        <div>
                                            <div className="font-medium">
                                                {member.user?.firstName || 'Unknown'} {member.user?.lastName || 'User'}
                                            </div>
                                            <div className="text-sm text-muted-foreground">{member.employeeId}</div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="text-sm">{member.position}</div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="text-sm">Department ID: {member.departmentId}</div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="text-sm">{member.user?.email || 'No email'}</div>
                                        <div className="text-xs text-muted-foreground">{member.user?.phone || 'No phone'}</div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="text-sm">{formatDate(member.joinDate)}</div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <Badge variant={member.user?.isActive ? "default" : "secondary"} className="text-xs">
                                            {member.user?.isActive ? "Active" : "Inactive"}
                                        </Badge>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <Button variant="ghost" size="icon" onClick={() => onEdit(member)}>
                                                <Pencil className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="text-destructive hover:text-destructive"
                                                onClick={() => onDelete(member)}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </CardContent>
        </Card>
    )
}
