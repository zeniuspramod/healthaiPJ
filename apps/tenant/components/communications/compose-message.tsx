"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Send, Paperclip } from "lucide-react"
import { toast } from "sonner"

interface ComposeMessageProps {
    receiverId: string
    onSend: () => void
}

export function ComposeMessage({ receiverId, onSend }: ComposeMessageProps) {
    const [content, setContent] = useState("")
    const [sending, setSending] = useState(false)

    const handleSend = async () => {
        if (!content.trim()) return

        setSending(true)
        try {
            const response = await fetch("/api/messages", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    receiverId,
                    content,
                    receiverType: "patient" // Default for now
                })
            })

            if (response.ok) {
                setContent("")
                onSend()
                toast.success("Message sent")
            } else {
                toast.error("Failed to send message")
            }
        } catch (error) {
            toast.error("Error sending message")
        } finally {
            setSending(false)
        }
    }

    return (
        <div className="p-4 border-t bg-background">
            <div className="flex gap-2">
                <Button variant="ghost" size="icon" className="shrink-0">
                    <Paperclip className="h-5 w-5" />
                </Button>
                <Textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Type a message..."
                    className="min-h-[20px] max-h-[150px] resize-none"
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault()
                            handleSend()
                        }
                    }}
                />
                <Button
                    onClick={handleSend}
                    disabled={sending || !content.trim()}
                    className="shrink-0"
                >
                    <Send className="h-4 w-4" />
                </Button>
            </div>
        </div>
    )
}
