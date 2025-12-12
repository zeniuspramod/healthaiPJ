"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { MessageSquare, Send } from "lucide-react"
import { Patient } from "@/lib/types"
import { toast } from "sonner"

interface SMSEditorProps {
    patient: Patient
    initialContent?: string
    onSend?: (message: string) => void
}

export function SMSEditor({ patient, initialContent = "", onSend }: SMSEditorProps) {
    const [message, setMessage] = useState(initialContent)
    const [sending, setSending] = useState(false)

    // Update message when initialContent changes (AI suggestion applied)
    useEffect(() => {
        if (initialContent) {
            setMessage(initialContent)
        }
    }, [initialContent])

    const MAX_SMS_LENGTH = 160
    const MULTI_PART_LENGTH = 153

    const getCharacterInfo = () => {
        const length = message.length
        if (length <= MAX_SMS_LENGTH) {
            return {
                count: length,
                max: MAX_SMS_LENGTH,
                parts: 1,
                remaining: MAX_SMS_LENGTH - length
            }
        } else {
            const parts = Math.ceil(length / MULTI_PART_LENGTH)
            const maxLength = parts * MULTI_PART_LENGTH
            return {
                count: length,
                max: maxLength,
                parts,
                remaining: maxLength - length
            }
        }
    }

    const charInfo = getCharacterInfo()

    const handleSend = async () => {
        if (!message.trim()) {
            toast.error("Message cannot be empty")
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
                    channel: "sms",
                    content: message
                })
            })

            if (response.ok) {
                toast.success("SMS sent successfully")
                if (onSend) onSend(message)
                setMessage("")
            } else {
                toast.error("Failed to send SMS")
            }
        } catch (error) {
            toast.error("Error sending SMS")
        } finally {
            setSending(false)
        }
    }

    return (
        <Card className="h-full flex flex-col">
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                        <MessageSquare className="h-4 w-4 text-green-500" />
                        Compose SMS
                    </CardTitle>
                    <div className="text-xs text-muted-foreground">
                        To: {patient.phone}
                    </div>
                </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col gap-4">
                <div className="flex-1 flex flex-col gap-2">
                    <Textarea
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Type your SMS message here..."
                        className="flex-1 min-h-[200px] resize-none"
                    />
                    <div className="flex items-center justify-between text-xs">
                        <span className={charInfo.remaining < 20 ? "text-orange-500 font-medium" : "text-muted-foreground"}>
                            {charInfo.count} / {charInfo.max} characters
                        </span>
                        <span className="text-muted-foreground">
                            {charInfo.parts} {charInfo.parts === 1 ? "message" : "messages"}
                        </span>
                    </div>
                </div>

                {/* SMS Preview */}
                <div className="border rounded-lg p-3 bg-slate-50">
                    <div className="text-xs text-muted-foreground mb-2">Preview:</div>
                    <div className="bg-white rounded-lg p-3 border shadow-sm">
                        <p className="text-sm whitespace-pre-wrap">
                            {message || "Your message will appear here..."}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t">
                    <div className="flex-1 text-xs text-muted-foreground">
                        💡 Keep messages concise for better delivery rates
                    </div>
                    <Button
                        onClick={handleSend}
                        disabled={sending || !message.trim()}
                        className="bg-green-600 hover:bg-green-700"
                    >
                        <Send className="h-4 w-4 mr-2" />
                        {sending ? "Sending..." : "Send SMS"}
                    </Button>
                </div>
            </CardContent>
        </Card>
    )
}
