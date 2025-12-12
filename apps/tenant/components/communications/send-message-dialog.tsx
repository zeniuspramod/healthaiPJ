"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Send, MessageSquare, Mail, Phone, CheckCircle2 } from "lucide-react"
import { mockPatients } from "@/lib/mock-data"

interface SendMessageDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SendMessageDialog({ open, onOpenChange }: SendMessageDialogProps) {
  const [step, setStep] = useState<"compose" | "sent">("compose")
  const [channel, setChannel] = useState<"sms" | "email" | "whatsapp" | "voice">("sms")
  const [recipient, setRecipient] = useState("")
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")

  const handleSend = () => {
    setStep("sent")
    setTimeout(() => {
      onOpenChange(false)
      setStep("compose")
      setChannel("sms")
      setRecipient("")
      setSubject("")
      setMessage("")
    }, 2000)
  }

  const channelIcons = {
    sms: MessageSquare,
    email: Mail,
    whatsapp: MessageSquare,
    voice: Phone,
  }

  const ChannelIcon = channelIcons[channel]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-[#1E3A5F]">Send Message</DialogTitle>
          <DialogDescription>Send messages to patients via SMS, Email, WhatsApp, or Voice</DialogDescription>
        </DialogHeader>

        {step === "compose" && (
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Channel</Label>
              <div className="grid grid-cols-4 gap-2">
                {(["sms", "email", "whatsapp", "voice"] as const).map((ch) => {
                  const Icon = channelIcons[ch]
                  return (
                    <Button
                      key={ch}
                      variant={channel === ch ? "default" : "outline"}
                      className={channel === ch ? "bg-[#FF6B35] hover:bg-[#FF6B35]/90" : ""}
                      onClick={() => setChannel(ch)}
                    >
                      <Icon className="mr-2 h-4 w-4" />
                      {ch.toUpperCase()}
                    </Button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="recipient">Recipient</Label>
              <Select value={recipient} onValueChange={setRecipient}>
                <SelectTrigger id="recipient">
                  <SelectValue placeholder="Select patient" />
                </SelectTrigger>
                <SelectContent>
                  {mockPatients.map((patient) => (
                    <SelectItem key={patient.id} value={patient.id}>
                      {patient.firstName} {patient.lastName} - {patient.phone}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {channel === "email" && (
              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject"
                  placeholder="Email subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                placeholder={channel === "voice" ? "Script for voice call..." : "Type your message..."}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={6}
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{message.length} characters</span>
                {channel === "sms" && <span>{Math.ceil(message.length / 160)} SMS segment(s)</span>}
              </div>
            </div>

            <div className="bg-[#FF6B35]/5 border border-[#FF6B35]/20 rounded-lg p-4">
              <h4 className="font-medium text-[#1E3A5F] mb-2">Quick Variables</h4>
              <div className="flex flex-wrap gap-2">
                {["{patient_name}", "{appointment_date}", "{appointment_time}", "{doctor_name}", "{clinic_name}"].map(
                  (variable) => (
                    <Badge
                      key={variable}
                      variant="secondary"
                      className="cursor-pointer hover:bg-[#FF6B35] hover:text-white"
                      onClick={() => setMessage(message + " " + variable)}
                    >
                      {variable}
                    </Badge>
                  ),
                )}
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" className="flex-1 bg-transparent" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                className="flex-1 bg-[#FF6B35] hover:bg-[#FF6B35]/90"
                onClick={handleSend}
                disabled={!recipient || !message}
              >
                <Send className="mr-2 h-4 w-4" />
                Send Message
              </Button>
            </div>
          </div>
        )}

        {step === "sent" && (
          <div className="py-12 text-center">
            <div className="flex justify-center mb-4">
              <div className="bg-green-100 p-4 rounded-full">
                <CheckCircle2 className="h-12 w-12 text-green-600" />
              </div>
            </div>
            <h3 className="text-xl font-semibold text-[#1E3A5F] mb-2">Message Sent!</h3>
            <p className="text-muted-foreground">Your message has been queued for delivery</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
