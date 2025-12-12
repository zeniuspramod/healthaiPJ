"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Mail, MessageSquare, MessageCircle, Phone, Search, Inbox as InboxIcon } from "lucide-react"
import { Patient } from "@/lib/types"
import { formatDateTime } from "@/lib/utils/date-utils"

interface Message {
    id: string
    channel: "email" | "sms" | "whatsapp" | "phone" | "in-app"
    content: string
    subject?: string
    createdAt: string
    senderId: string
    receiverId: string
    senderType: "staff" | "patient"
    receiverType: "staff" | "patient"
}

interface MessageInboxProps {
    patient: Patient
    onSelectMessage?: (message: Message) => void
}

export function MessageInbox({ patient, onSelectMessage }: MessageInboxProps) {
    const [messages, setMessages] = useState<Message[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [selectedChannel, setSelectedChannel] = useState<string>("all")

    useEffect(() => {
        fetchMessages()
    }, [patient.id])

    const fetchMessages = async () => {
        setLoading(true)
        try {
            const response = await fetch(`/api/messages?patientId=${patient.id}`)
            if (response.ok) {
                const data = await response.json()
                setMessages(data)
            }
        } catch (error) {
            console.error("Error fetching messages:", error)
        } finally {
            setLoading(false)
        }
    }

    const getChannelIcon = (channel: string) => {
        switch (channel) {
            case "email":
                return <Mail className="h-4 w-4" />
            case "sms":
                return <MessageSquare className="h-4 w-4" />
            case "whatsapp":
                return <MessageCircle className="h-4 w-4" />
            case "phone":
                return <Phone className="h-4 w-4" />
            default:
                return <InboxIcon className="h-4 w-4" />
        }
    }

    const getChannelColor = (channel: string) => {
        switch (channel) {
            case "email":
                return "bg-blue-100 text-blue-800"
            case "sms":
                return "bg-green-100 text-green-800"
            case "whatsapp":
                return "bg-green-100 text-green-800"
            case "phone":
                return "bg-purple-100 text-purple-800"
            default:
                return "bg-gray-100 text-gray-800"
        }
    }

    const filteredMessages = messages.filter(msg => {
        const matchesSearch = msg.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
            msg.subject?.toLowerCase().includes(searchQuery.toLowerCase())
        const matchesChannel = selectedChannel === "all" || msg.channel === selectedChannel
        return matchesSearch && matchesChannel
    })

    return (
        <Card className="h-full flex flex-col">
            <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                    <InboxIcon className="h-4 w-4" />
                    Message History
                </CardTitle>
                <div className="flex gap-2 mt-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search messages..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-8"
                        />
                    </div>
                </div>
                <div className="flex gap-2 mt-2 flex-wrap">
                    <Badge
                        variant={selectedChannel === "all" ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => setSelectedChannel("all")}
                    >
                        All
                    </Badge>
                    <Badge
                        variant={selectedChannel === "email" ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => setSelectedChannel("email")}
                    >
                        <Mail className="h-3 w-3 mr-1" />
                        Email
                    </Badge>
                    <Badge
                        variant={selectedChannel === "sms" ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => setSelectedChannel("sms")}
                    >
                        <MessageSquare className="h-3 w-3 mr-1" />
                        SMS
                    </Badge>
                    <Badge
                        variant={selectedChannel === "whatsapp" ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => setSelectedChannel("whatsapp")}
                    >
                        <MessageCircle className="h-3 w-3 mr-1" />
                        WhatsApp
                    </Badge>
                    <Badge
                        variant={selectedChannel === "in-app" ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => setSelectedChannel("in-app")}
                    >
                        <InboxIcon className="h-3 w-3 mr-1" />
                        In-App
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="flex-1 overflow-hidden p-0">
                <ScrollArea className="h-full px-6 pb-6">
                    {loading ? (
                        <div className="text-center py-8 text-muted-foreground">
                            <InboxIcon className="h-8 w-8 animate-pulse mx-auto mb-2" />
                            <p className="text-sm">Loading messages...</p>
                        </div>
                    ) : filteredMessages.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            <InboxIcon className="h-8 w-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">No messages found</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {filteredMessages.map((message) => (
                                <div
                                    key={message.id}
                                    className="p-4 border rounded-lg hover:bg-slate-50 cursor-pointer transition-colors"
                                    onClick={() => onSelectMessage?.(message)}
                                >
                                    <div className="flex items-start justify-between mb-2">
                                        <div className="flex items-center gap-2">
                                            <Badge className={getChannelColor(message.channel)}>
                                                {getChannelIcon(message.channel)}
                                                <span className="ml-1 capitalize">{message.channel}</span>
                                            </Badge>
                                            <Badge variant="outline" className="text-xs">
                                                {message.senderType === "staff" ? "Sent" : "Received"}
                                            </Badge>
                                        </div>
                                        <span className="text-xs text-muted-foreground">
                                            {formatDateTime(new Date(message.createdAt))}
                                        </span>
                                    </div>
                                    {message.subject && (
                                        <h4 className="font-medium text-sm mb-1">{message.subject}</h4>
                                    )}
                                    <p className="text-sm text-muted-foreground line-clamp-2">
                                        {message.content}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </ScrollArea>
            </CardContent>
        </Card>
    )
}
