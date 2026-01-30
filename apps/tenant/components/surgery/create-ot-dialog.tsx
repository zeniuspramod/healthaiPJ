"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@healthai/ui"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@healthai/ui"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import {
  createOperationTheaterSchema,
  CreateOperationTheaterRequest,
  CreateOperationTheaterInput,
} from "@/lib/validations/operation-theater"
import { createOperationTheater } from "@/lib/hooks/use-operation-theaters"

interface CreateOTDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function CreateOTDialog({ open, onOpenChange, onSuccess }: CreateOTDialogProps) {
  const [isLoading, setIsLoading] = useState(false)

  const form = useForm<CreateOperationTheaterRequest>({
    // @ts-ignore - Zod version compatibility issue between zod v3 and @hookform/resolvers
    resolver: zodResolver(createOperationTheaterSchema),
    defaultValues: {
      name: "",
      location: "",
      status: "available",
      capacity: 1,
      equipment: "",
    },
  })

  async function onSubmit(values: CreateOperationTheaterInput) {
    setIsLoading(true)
    try {
      await createOperationTheater(values)
      toast.success("Operation Theater created successfully")
      onSuccess?.()
      onOpenChange(false)
      form.reset()
    } catch (error) {
      console.error(error)
      toast.error(error instanceof Error ? error.message : "Failed to create operation theater")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Create Operation Theater</DialogTitle>
          <DialogDescription>Add a new operation theater to your facility.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit as any)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Theater Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. OT-1, Main Theater" {...field} value={field.value || ""} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Location</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. 2nd Floor, Wing A" {...field} value={field.value || ""} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="available">Available</SelectItem>
                        <SelectItem value="occupied">Occupied</SelectItem>
                        <SelectItem value="maintenance">Maintenance</SelectItem>
                        <SelectItem value="cleaning">Cleaning</SelectItem>
                        <SelectItem value="out-of-service">Out of Service</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="capacity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Capacity</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} onChange={(e) => field.onChange(parseInt(e.target.value))} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="equipment"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Equipment (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="List available equipment..."
                      className="resize-none"
                      {...field}
                      value={field.value || ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Theater
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
