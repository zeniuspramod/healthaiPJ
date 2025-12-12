"use client"

import { useState } from "react"
import { Button } from "@/components/ui"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui"
import { ChevronDown, Loader2, CheckCircle, XCircle, Pause, Trash2 } from "lucide-react"
import { useToast } from "@/components/ui"

interface TenantStatusManagerProps {
  tenant: {
    id: string
    name: string
    status: string
  }
  onStatusChange: () => void
}

export function TenantStatusManager({ tenant, onStatusChange }: TenantStatusManagerProps) {
  const { toast } = useToast()
  const [isUpdating, setIsUpdating] = useState(false)
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean
    status: string
    title: string
    description: string
  }>({
    open: false,
    status: "",
    title: "",
    description: "",
  })

  const handleStatusChange = async (newStatus: string) => {
    setIsUpdating(true)

    try {
      const response = await fetch(`/api/tenants/${tenant.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || "Failed to update status")
      }

      toast({
        title: "Status updated",
        description: `Tenant status changed to ${newStatus}`,
      })

      onStatusChange()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update status",
        variant: "destructive",
      })
    } finally {
      setIsUpdating(false)
      setConfirmDialog({ ...confirmDialog, open: false })
    }
  }

  const openConfirmDialog = (status: string, title: string, description: string) => {
    setConfirmDialog({
      open: true,
      status,
      title,
      description,
    })
  }

  const statusActions = [
    {
      status: "active",
      label: "Activate",
      icon: CheckCircle,
      color: "text-green-600",
      disabled: tenant.status === "active",
      title: "Activate Tenant",
      description: `Are you sure you want to activate ${tenant.name}? All users will be able to access the system.`,
    },
    {
      status: "suspended",
      label: "Suspend",
      icon: Pause,
      color: "text-yellow-600",
      disabled: tenant.status === "suspended",
      title: "Suspend Tenant",
      description: `Are you sure you want to suspend ${tenant.name}? All users will be prevented from logging in.`,
    },
    {
      status: "deactivated",
      label: "Deactivate",
      icon: XCircle,
      color: "text-red-600",
      disabled: tenant.status === "deactivated",
      title: "Deactivate Tenant",
      description: `Are you sure you want to deactivate ${tenant.name}? This will archive all tenant data and prevent any access.`,
    },
  ]

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" disabled={isUpdating}>
            {isUpdating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Updating...
              </>
            ) : (
              <>
                Manage Status
                <ChevronDown className="h-4 w-4 ml-2" />
              </>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {statusActions.map((action) => (
            <DropdownMenuItem
              key={action.status}
              disabled={action.disabled}
              onClick={() => openConfirmDialog(action.status, action.title, action.description)}
              className={action.color}
            >
              <action.icon className="h-4 w-4 mr-2" />
              {action.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmDialog.open} onOpenChange={(open: boolean) => setConfirmDialog({ ...confirmDialog, open })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmDialog.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirmDialog.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => handleStatusChange(confirmDialog.status)}
              className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

