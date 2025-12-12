import { useState, useEffect } from "react"
import { Patient } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MessageSquare, Mail, Phone, Send, Inbox } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatDate, formatDateTime } from "@/lib/utils/date-utils"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"

interface CommunicationHubProps {
    patient: Patient
}

export function CommunicationHub({ patient }: CommunicationHubProps) {
    const [messages, setMessages] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [newMessage, setNewMessage] = useState("")

    const fetchMessages = async () => {
        try {
            const res = await fetch(`/api/messages?patientId=${patient.id}`)
            if (res.ok) {
                const data = await res.json()
                setMessages(data)
            }
        } catch (error) {
            console.error("Failed to fetch messages", error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchMessages()
    }, [patient.id])

    const handleSendMessage = async () => {
        if (!newMessage.trim()) return

        try {
            const response = await fetch("/api/messages", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    receiverId: patient.id,
                    receiverType: "patient",
                    content: newMessage,
                    channel: "in-app"
                })
            })

            if (response.ok) {
                toast.success("Message sent")
                setNewMessage("")
                fetchMessages()
            } else {
                toast.error("Failed to send message")
            }
        } catch (error) {
            toast.error("Error sending message")
        }
    }

    return (
        <Card className="h-full flex flex-col">
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                        <MessageSquare className="h-4 w-4 text-[#FF6B35]" />
                        Communication Hub
                    </CardTitle>
                    <Badge variant="secondary" className="font-medium bg-blue-100 text-blue-800 hover:bg-blue-200">
                        {patient.preferredCommunicationMethod ? `Prefers: ${patient.preferredCommunicationMethod}` : 'No preference'}
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col gap-4">
                <div className="flex-1 overflow-y-auto min-h-[200px] max-h-[300px] space-y-3 pr-2">
                    {loading ? (
                        <div className="text-center py-8 text-muted-foreground">Loading messages...</div>
                    ) : messages.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                            <Inbox className="h-8 w-8 mb-2 opacity-50" />
                            <p className="text-sm">No recent messages.</p>
                        </div>
                    ) : (
                        messages.map((msg) => (
                            <div key={msg.id} className={`flex flex-col p-3 rounded-lg border ${msg.senderId === patient.id ? 'bg-slate-50 border-slate-100 mr-4' : 'bg-blue-50 border-blue-100 ml-4'}`}>
                                <div className="flex items-center justify-between mb-1">
                                    <span className="text-xs font-medium flex items-center gap-1">
                                        {msg.channel === 'email' ? <Mail className="h-3 w-3" /> : msg.channel === 'sms' ? <Phone className="h-3 w-3" /> : <MessageSquare className="h-3 w-3" />}
                                        {msg.senderId === patient.id ? 'Received' : 'Sent'}
                                    </span>
                                    <span className="text-[10px] text-muted-foreground">{formatDateTime(new Date(msg.sentAt))}</span>
                                </div>
                                <p className="text-sm">{msg.content}</p>
                            </div>
                        ))
                    )}
                </div>

                <div className="flex gap-2 mt-auto pt-2 border-t">
                    <Input
                        placeholder="Type a quick message..."
                        className="flex-1"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault()
                                handleSendMessage()
                            }
                        }}
                    />
                    <Button
                        size="icon"
                        className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
                        onClick={handleSendMessage}
                        disabled={!newMessage.trim()}
                    >
                        <Send className="h-4 w-4" />
                    </Button>
                </div>
            </CardContent>
        </Card>
    )
}
