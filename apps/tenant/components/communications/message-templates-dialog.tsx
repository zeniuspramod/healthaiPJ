"use client"

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Search, Plus, Calendar, Bell, Heart, FileText } from "lucide-react"
import { useState } from "react"

interface MessageTemplatesDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function MessageTemplatesDialog({ open, onOpenChange }: MessageTemplatesDialogProps) {
  const [searchQuery, setSearchQuery] = useState("")

  const templates = [
    {
      id: "1",
      name: "Appointment Reminder",
      category: "Appointments",
      icon: Calendar,
      content:
        "Hi {patient_name}, this is a reminder about your appointment with {doctor_name} on {appointment_date} at {appointment_time}. Reply C to confirm.",
      channels: ["sms", "whatsapp"],
    },
    {
      id: "2",
      name: "Appointment Confirmation",
      category: "Appointments",
      icon: Calendar,
      content:
        "Your appointment has been confirmed for {appointment_date} at {appointment_time} with {doctor_name}. See you then!",
      channels: ["sms", "email", "whatsapp"],
    },
    {
      id: "3",
      name: "Prescription Ready",
      category: "Prescriptions",
      icon: FileText,
      content:
        "Your prescription is ready for pickup at {clinic_name}. Please bring your ID. Questions? Call us at {clinic_phone}.",
      channels: ["sms", "whatsapp"],
    },
    {
      id: "4",
      name: "Lab Results Available",
      category: "Results",
      icon: Bell,
      content:
        "Your lab results are now available. Please log in to your patient portal or call us to discuss with your doctor.",
      channels: ["sms", "email"],
    },
    {
      id: "5",
      name: "Follow-up Care",
      category: "Care",
      icon: Heart,
      content:
        "Hi {patient_name}, we hope you're feeling better. Please remember to follow the care instructions provided. Contact us if you have any concerns.",
      channels: ["sms", "email", "whatsapp"],
    },
    {
      id: "6",
      name: "Annual Checkup Reminder",
      category: "Preventive",
      icon: Calendar,
      content:
        "It's time for your annual checkup! Schedule your appointment today to stay on top of your health. Call {clinic_phone} or book online.",
      channels: ["sms", "email"],
    },
  ]

  const filteredTemplates = templates.filter(
    (template) =>
      template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.category.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[#1E3A5F]">Message Templates</DialogTitle>
          <DialogDescription>Pre-built templates for common patient communications</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search templates..."
                className="pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Button className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
              <Plus className="mr-2 h-4 w-4" />
              New Template
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {filteredTemplates.map((template) => (
              <Card key={template.id} className="hover:border-[#FF6B35] transition-colors">
                <CardContent className="pt-6">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="bg-[#FF6B35]/10 p-2 rounded-lg">
                          <template.icon className="h-5 w-5 text-[#FF6B35]" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-[#1E3A5F]">{template.name}</h3>
                          <p className="text-xs text-muted-foreground">{template.category}</p>
                        </div>
                      </div>
                    </div>

                    <p className="text-sm text-muted-foreground line-clamp-3">{template.content}</p>

                    <div className="flex items-center justify-between pt-2 border-t">
                      <div className="flex gap-1">
                        {template.channels.map((channel) => (
                          <Badge key={channel} variant="secondary" className="text-xs capitalize">
                            {channel}
                          </Badge>
                        ))}
                      </div>
                      <Button size="sm" variant="outline">
                        Use Template
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
