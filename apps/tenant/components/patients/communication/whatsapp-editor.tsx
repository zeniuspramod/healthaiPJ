"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import { MessageCircle, Send, Image, FileText, Smile } from "lucide-react"
import { Patient } from "@/lib/types"
import { toast } from "sonner"

interface WhatsAppEditorProps {
    patient: Patient
    initialContent?: string
    onSend?: (message: string) => void
}

export function WhatsAppEditor({ patient, initialContent = "", onSend }: WhatsAppEditorProps) {
    const [message, setMessage] = useState(initialContent)
    const [sending, setSending] = useState(false)
    const [attachments, setAttachments] = useState<File[]>([])

    // Update message when initialContent changes (AI suggestion applied)
    useEffect(() => {
        if (initialContent) {
            setMessage(initialContent)
        }
    }, [initialContent])

    const handleSend = async () => {
        if (!message.trim() && attachments.length === 0) {
            toast.error("Message or attachment required")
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
                    channel: "whatsapp",
                    content: message
                })
            })

            if (response.ok) {
                toast.success("WhatsApp message sent")
                if (onSend) onSend(message)
                setMessage("")
                setAttachments([])
            } else {
                toast.error("Failed to send message")
            }
        } catch (error) {
            toast.error("Error sending message")
        } finally {
            setSending(false)
        }
    }

    const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || [])
        setAttachments(files)
        toast.success(`${files.length} file(s) attached`)
    }

    const insertEmoji = (emoji: string) => {
        setMessage(message + emoji)
    }

    const commonEmojis = ["ðŸ‘‹", "ðŸ˜Š", "ðŸ‘", "â¤ï¸", "ðŸŽ‰", "ðŸ’Š", "ðŸ¥", "ðŸ“…", "âœ…", "âš ï¸"]

    return (
        <Card className="h-full flex flex-col">
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                        <MessageCircle className="h-4 w-4 text-green-600" />
                        WhatsApp Message
                    </CardTitle>
                    <div className="text-xs text-muted-foreground">
                        To: {patient.phone}
                    </div>
                </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col gap-4">
                {/* Emoji Picker */}
                <div className="flex items-center gap-1 flex-wrap">
                    <span className="text-xs text-muted-foreground mr-2">Quick emojis:</span>
                    {commonEmojis.map((emoji) => (
                        <Button
                            key={emoji}
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => insertEmoji(emoji)}
                        >
                            {emoji}
                        </Button>
                    ))}
                </div>

                <div className="flex-1 flex flex-col gap-2">
                    <Textarea
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Type your WhatsApp message here..."
                        className="flex-1 min-h-[200px] resize-none"
                    />
                    <div className="text-xs text-muted-foreground">
                        {message.length} characters
                    </div>
                </div>

                {/* WhatsApp-style Preview */}
                <div className="border rounded-lg p-3 bg-gradient-to-b from-green-50 to-white">
                    <div className="text-xs text-muted-foreground mb-2">Preview:</div>
                    <div className="bg-white rounded-lg p-3 border-l-4 border-green-500 shadow-sm">
                        <p className="text-sm whitespace-pre-wrap">
                            {message || "Your message will appear here..."}
                        </p>
                        {attachments.length > 0 && (
                            <div className="mt-2 pt-2 border-t">
                                <p className="text-xs text-muted-foreground">
                                    ðŸ“Ž {attachments.length} attachment(s)
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t">
                    <input
                        type="file"
                        id="whatsapp-attachment"
                        multiple
                        accept="image/*,application/pdf,.doc,.docx"
                        className="hidden"
                        onChange={handleFileAttach}
                    />
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => document.getElementById("whatsapp-attachment")?.click()}
                    >
                        <Image className="h-4 w-4 mr-2" />
                        Media
                    </Button>

                    <div className="flex-1" />

                    <Button
                        onClick={handleSend}
                        disabled={sending || (!message.trim() && attachments.length === 0)}
                        className="bg-green-600 hover:bg-green-700"
                    >
                        <Send className="h-4 w-4 mr-2" />
                        {sending ? "Sending..." : "Send"}
                    </Button>
                </div>
            </CardContent>
        </Card>
    )
}

