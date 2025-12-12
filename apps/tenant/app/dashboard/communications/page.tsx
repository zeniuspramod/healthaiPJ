"use client"

import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MessageSquare, Send, Search, TrendingUp, CheckCircle2, Clock, AlertCircle } from "lucide-react"
import { mockMessages, getPatientById } from "@/lib/mock-data"
import { getRelativeTime } from "@/lib/utils/date-utils"
import { useState, useEffect } from "react"
import { SendMessageDialog } from "@/components/communications/send-message-dialog"
import { MessageTemplatesDialog } from "@/components/communications/message-templates-dialog"
import { MessageThread } from "@/components/communications/message-thread"
import { ComposeMessage } from "@/components/communications/compose-message"

export default function CommunicationsPage() {
  const [showSendMessage, setShowSendMessage] = useState(false)
  const [showTemplates, setShowTemplates] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null)
  const [messages, setMessages] = useState<any[]>([])
  const [currentUser, setCurrentUser] = useState<any>(null)

  // Fetch current user
  useEffect(() => {
    fetch("/api/auth/session").then(res => res.json()).then(data => {
      if (data?.user) setCurrentUser(data.user)
    })
  }, [])

  // Fetch messages
  const fetchMessages = async () => {
    try {
      const url = selectedThreadId
        ? `/api/messages?threadId=${selectedThreadId}`
        : `/api/messages`
      const res = await fetch(url)
      if (res.ok) {
        const data = await res.json()
        setMessages(data)
      }
    } catch (error) {
      console.error("Failed to fetch messages", error)
    }
  }

  useEffect(() => {
    if (currentUser) fetchMessages()
  }, [currentUser, selectedThreadId])

  const stats = [
    { label: "Messages Sent Today", value: "247", icon: Send, trend: "+12%", color: "text-blue-600" },
    { label: "Delivery Rate", value: "98.5%", icon: CheckCircle2, trend: "+2.1%", color: "text-green-600" },
    { label: "Avg Response Time", value: "4.2m", icon: Clock, trend: "-1.3m", color: "text-orange-600" },
    { label: "Active Conversations", value: "34", icon: MessageSquare, trend: "+5", color: "text-purple-600" },
  ]

  const channelStats = [
    { channel: "SMS", sent: 145, delivered: 143, read: 128, failed: 2 },
    { channel: "Email", sent: 78, delivered: 76, read: 54, failed: 2 },
    { channel: "WhatsApp", sent: 24, delivered: 24, read: 22, failed: 0 },
    { channel: "Voice", sent: 12, delivered: 11, read: 11, failed: 1 },
  ]

  return (
    <ProtectedRoute allowedRoles={["admin", "receptionist", "doctor", "nurse"]}>
      <DashboardLayout>
        <div className="space-y-6 h-[calc(100vh-100px)] flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shrink-0">
            <div>
              <h1 className="text-3xl font-bold text-[#1E3A5F]">Communications</h1>
              <p className="text-muted-foreground">Omnichannel patient communication hub</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowTemplates(true)}>
                <MessageSquare className="mr-2 h-4 w-4" />
                Templates
              </Button>
              <Button className="bg-[#FF6B35] hover:bg-[#FF6B35]/90" onClick={() => setShowSendMessage(true)}>
                <Send className="mr-2 h-4 w-4" />
                New Message
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
            {/* Sidebar / List */}
            <Card className="flex flex-col h-full">
              <CardHeader className="pb-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search messages..."
                    className="pl-9"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </CardHeader>
              <CardContent className="flex-1 overflow-y-auto">
                <div className="space-y-2">
                  {/* Group messages by thread/patient in a real app. For now showing flat list or simple grouping */}
                  {messages.length > 0 ? (
                    messages.map((msg) => (
                      <div
                        key={msg.id}
                        className="p-3 rounded-lg border hover:bg-slate-50 cursor-pointer"
                        onClick={() => setSelectedThreadId(msg.threadId || msg.id)}
                      >
                        <div className="flex justify-between items-start mb-1">
                          <span className="font-medium">Patient/User ID: {msg.receiverId.substring(0, 8)}</span>
                          <span className="text-xs text-muted-foreground">{getRelativeTime(msg.sentAt)}</span>
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-1">{msg.content}</p>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">No messages found</div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Chat Area */}
            <Card className="lg:col-span-2 flex flex-col h-full">
              <CardHeader className="border-b py-3">
                <CardTitle className="text-base">
                  {selectedThreadId ? "Conversation" : "Select a conversation"}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col p-0 min-h-0">
                {selectedThreadId && currentUser ? (
                  <>
                    <MessageThread
                      messages={messages.filter(m => m.threadId === selectedThreadId || m.id === selectedThreadId)}
                      currentUserId={currentUser.id}
                    />
                    <ComposeMessage
                      receiverId={messages.find(m => m.threadId === selectedThreadId || m.id === selectedThreadId)?.receiverId || ""}
                      onSend={fetchMessages}
                    />
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-muted-foreground">
                    <div className="text-center">
                      <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-20" />
                      <p>Select a message to view the thread</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        <SendMessageDialog open={showSendMessage} onOpenChange={setShowSendMessage} />
        <MessageTemplatesDialog open={showTemplates} onOpenChange={setShowTemplates} />
      </DashboardLayout>
    </ProtectedRoute>
  )
}

function getStatusBadgeColor(status: string): string {
  const colors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-700",
    sent: "bg-blue-100 text-blue-700",
    delivered: "bg-green-100 text-green-700",
    read: "bg-purple-100 text-purple-700",
    failed: "bg-red-100 text-red-700",
  }
  return colors[status] || "bg-gray-100 text-gray-700"
}
