import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Mail, Send, Paperclip, Calendar } from "lucide-react"
import { Patient } from "@/lib/types"
import { toast } from "sonner"

interface EmailEditorProps {
    patient: Patient
    initialContent?: string
    onSend?: (data: EmailData) => void
}

interface EmailData {
    to: string
    cc?: string
    bcc?: string
    subject: string
    body: string
    attachments?: File[]
}

export function EmailEditor({ patient, initialContent = "", onSend }: EmailEditorProps) {
    const [formData, setFormData] = useState<EmailData>({
        to: patient.email,
        cc: "",
        bcc: "",
        subject: "",
        body: initialContent,
        attachments: []
    })
    const [showCcBcc, setShowCcBcc] = useState(false)
    const [sending, setSending] = useState(false)

    // Update body when initialContent changes (AI suggestion applied)
    useEffect(() => {
        if (initialContent) {
            setFormData(prev => ({ ...prev, body: initialContent }))
        }
    }, [initialContent])

    const handleSend = async () => {
        if (!formData.subject.trim()) {
            toast.error("Subject is required")
            return
        }

        if (!formData.body.trim()) {
            toast.error("Message body is required")
            return
        }

        setSending(true)
        try {
            const response = await fetch("/api/messages", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    receiverId: patient.id,
                    receiverType: "patient",
                    channel: "email",
                    content: formData.body,
                    subject: formData.subject,
                    metadata: {
                        cc: formData.cc,
                        bcc: formData.bcc
                    }
                })
            })

            if (response.ok) {
                toast.success("Email sent successfully")
                if (onSend) onSend(formData)
                // Reset form
                setFormData({
                    to: patient.email,
                    cc: "",
                    bcc: "",
                    subject: "",
                    body: "",
                    attachments: []
                })
            } else {
                toast.error("Failed to send email")
            }
        } catch (error) {
            toast.error("Error sending email")
        } finally {
            setSending(false)
        }
    }

    const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || [])
        setFormData({ ...formData, attachments: files })
        toast.success(`${files.length} file(s) attached`)
    }

    const insertTemplate = (template: string) => {
        setFormData({ ...formData, body: template })
    }

    return (
        <Card className="h-full flex flex-col">
            <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                    <Mail className="h-4 w-4 text-blue-500" />
                    Compose Email
                </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col gap-4">
                <div className="grid gap-2">
                    <Label>To</Label>
                    <Input
                        value={formData.to}
                        onChange={(e) => setFormData({ ...formData, to: e.target.value })}
                        placeholder="patient@example.com"
                        type="email"
                    />
                </div>

                {!showCcBcc && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowCcBcc(true)}
                        className="w-fit text-xs"
                    >
                        + Add CC/BCC
                    </Button>
                )}

                {showCcBcc && (
                    <>
                        <div className="grid gap-2">
                            <Label>CC</Label>
                            <Input
                                value={formData.cc}
                                onChange={(e) => setFormData({ ...formData, cc: e.target.value })}
                                placeholder="cc@example.com"
                                type="email"
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label>BCC</Label>
                            <Input
                                value={formData.bcc}
                                onChange={(e) => setFormData({ ...formData, bcc: e.target.value })}
                                placeholder="bcc@example.com"
                                type="email"
                            />
                        </div>
                    </>
                )}

                <div className="grid gap-2">
                    <Label>Subject *</Label>
                    <Input
                        value={formData.subject}
                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        placeholder="Enter email subject"
                    />
                </div>

                <div className="grid gap-2 flex-1">
                    <Label>Message *</Label>
                    <Textarea
                        value={formData.body}
                        onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                        placeholder="Type your message here..."
                        className="flex-1 min-h-[300px] resize-none"
                    />
                </div>

                <div className="flex items-center gap-2 pt-2 border-t">
                    <input
                        type="file"
                        id="email-attachment"
                        multiple
                        className="hidden"
                        onChange={handleFileAttach}
                    />
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => document.getElementById("email-attachment")?.click()}
                    >
                        <Paperclip className="h-4 w-4 mr-2" />
                        Attach Files
                        {formData.attachments && formData.attachments.length > 0 && (
                            <span className="ml-2 text-xs">({formData.attachments.length})</span>
                        )}
                    </Button>

                    <div className="flex-1" />

                    <Button
                        variant="outline"
                        size="sm"
                        disabled
                    >
                        <Calendar className="h-4 w-4 mr-2" />
                        Schedule
                    </Button>

                    <Button
                        onClick={handleSend}
                        disabled={sending}
                        className="bg-blue-600 hover:bg-blue-700"
                    >
                        <Send className="h-4 w-4 mr-2" />
                        {sending ? "Sending..." : "Send Email"}
                    </Button>
                </div>
            </CardContent>
        </Card>
    )
}
