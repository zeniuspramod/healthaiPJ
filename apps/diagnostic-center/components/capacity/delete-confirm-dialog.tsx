"use client"

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@healthai/ui"

interface DeleteConfirmDialogProps {
    block: any
    open: boolean
    onClose: () => void
    onConfirm: () => void
}

export function DeleteConfirmDialog({ block, open, onClose, onConfirm }: DeleteConfirmDialogProps) {
    if (!block) return null

    return (
        <AlertDialog open={open} onOpenChange={onClose}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Delete Capacity Block?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Are you sure you want to delete this capacity block?
                        <div className="mt-3 p-3 bg-muted rounded-md text-sm space-y-1">
                            <div><strong>Date:</strong> {new Date(block.date).toLocaleDateString()}</div>
                            <div><strong>Time:</strong> {block.hourBlock}</div>
                            <div><strong>Service:</strong> {block.serviceType}</div>
                            <div><strong>Capacity:</strong> {block.totalCapacity}</div>
                        </div>
                        <p className="mt-3 text-destructive font-medium">
                            This action cannot be undone.
                        </p>
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                        onClick={onConfirm}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                        Delete
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}
