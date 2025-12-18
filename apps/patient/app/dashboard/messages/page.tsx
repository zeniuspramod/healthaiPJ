'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/auth-context'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import {
  MessageSquare,
  Send,
  Plus,
  Search,
  User,
  Clock
} from 'lucide-react'
import {
  getMessageThreadsAction,
  getAvailableProvidersAction,
  sendMessageAction
} from '@/app/actions/patient-messaging-actions'
import type { MessageThread } from '@/lib/services/patient-messaging-service'
import type { Message } from '@/lib/types'

export default function MessagesPage() {
  const { user } = useAuth()
  const [threads, setThreads] = useState<MessageThread[]>([])
  const [selectedThread, setSelectedThread] = useState<MessageThread | null>(null)
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)

  // New Message State
  const [isNewMessageOpen, setIsNewMessageOpen] = useState(false)
  const [availableProviders, setAvailableProviders] = useState<{ id: string, name: string, role: string }[]>([])
  const [selectedProviderId, setSelectedProviderId] = useState('')
  const [newMessageSubject, setNewMessageSubject] = useState('')
  const [newMessageContent, setNewMessageContent] = useState('')

  useEffect(() => {
    if (user?.patientId && user?.tenantId && user?.id) {
      loadMessageThreads()
      loadProviders()
    }
  }, [user])

  const loadMessageThreads = async () => {
    if (!user?.patientId || !user?.tenantId || !user?.id) return

    try {
      setLoading(true)
      const messageThreads = await getMessageThreadsAction(
        user.patientId,
        user.tenantId,
        user.id,
        20
      )
      setThreads(messageThreads)

      // Auto-select first thread if available
      if (messageThreads.length > 0 && !selectedThread) {
        setSelectedThread(messageThreads[0])
      }
    } catch (error) {
      console.error('Failed to load message threads:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadProviders = async () => {
    if (!user?.patientId || !user?.tenantId) return

    try {
      const providers = await getAvailableProvidersAction(
        user.patientId,
        user.tenantId
      )
      setAvailableProviders(providers)
    } catch (error) {
      console.error('Failed to load providers:', error)
    }
  }

  const handleStartConversation = async () => {
    if (!selectedProviderId || !newMessageContent.trim() || !user?.patientId || !user?.tenantId || !user?.id) return

    try {
      setSending(true)

      const message = await sendMessageAction(
        user.patientId,
        user.tenantId,
        user.id,
        {
          recipientId: selectedProviderId,
          subject: newMessageSubject,
          content: newMessageContent,
        }
      )

      setIsNewMessageOpen(false)
      setNewMessageSubject('')
      setNewMessageContent('')
      setSelectedProviderId('')

      // Reload threads and select the new/updated one
      await loadMessageThreads()

    } catch (error) {
      console.error('Failed to start conversation:', error)
    } finally {
      setSending(false)
    }
  }

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedThread || !user?.patientId || !user?.tenantId || !user?.id) return

    try {
      setSending(true)

      // Find the healthcare provider in the thread (not the patient)
      const provider = selectedThread.participants.find(p => p.id !== user.id)
      if (!provider) return

      await sendMessageAction(
        user.patientId,
        user.tenantId,
        user.id,
        {
          recipientId: provider.id,
          content: newMessage,
          threadId: selectedThread.threadId
        }
      )

      setNewMessage('')
      // Reload threads to get updated messages
      await loadMessageThreads()
    } catch (error) {
      console.error('Failed to send message:', error)
    } finally {
      setSending(false)
    }
  }

  const formatTime = (date: Date | string) => {
    const messageDate = new Date(date)
    const now = new Date()
    const diffInHours = (now.getTime() - messageDate.getTime()) / (1000 * 60 * 60)

    if (diffInHours < 24) {
      return messageDate.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      })
    } else if (diffInHours < 168) { // Less than a week
      return messageDate.toLocaleDateString('en-US', {
        weekday: 'short',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      })
    } else {
      return messageDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      })
    }
  }

  const ThreadItem = ({ thread }: { thread: MessageThread }) => {
    const provider = thread.participants.find(p => p.id !== user?.id)
    const isSelected = selectedThread?.threadId === thread.threadId

    return (
      <div
        className={`p-4 border-b cursor-pointer hover:bg-muted/50 transition-colors ${isSelected ? 'bg-muted border-l-4 border-l-primary' : ''
          }`}
        onClick={() => setSelectedThread(thread)}
      >
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 p-2 rounded-full">
              <User className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="font-medium">{provider?.name}</p>
              <p className="text-sm text-muted-foreground capitalize">{provider?.role}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">
              {formatTime(thread.lastMessage.sentAt)}
            </p>
            {thread.unreadCount > 0 && (
              <Badge variant="destructive" className="mt-1">
                {thread.unreadCount}
              </Badge>
            )}
          </div>
        </div>
        <p className="text-sm text-muted-foreground line-clamp-2">
          {thread.lastMessage.content}
        </p>
      </div>
    )
  }

  const MessageBubble = ({ message }: { message: Message }) => {
    const isFromUser = message.senderId === user?.id

    return (
      <div className={`flex ${isFromUser ? 'justify-end' : 'justify-start'} mb-4`}>
        <div
          className={`max-w-[70%] p-3 rounded-lg ${isFromUser
            ? 'bg-primary text-primary-foreground'
            : 'bg-muted text-muted-foreground'
            }`}
        >
          {message.subject && (
            <p className="font-semibold mb-1">{message.subject}</p>
          )}
          <p className="text-sm">{message.content}</p>
          <p className={`text-xs mt-2 ${isFromUser ? 'text-primary-foreground/70' : 'text-muted-foreground/70'
            }`}>
            {formatTime(message.sentAt)}
          </p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <MessageSquare className="h-8 w-8 text-primary mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">Loading your messages...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Messages</h1>
              <p className="text-muted-foreground mt-1">
                Secure communication with your healthcare team
              </p>
            </div>
            <Button onClick={() => setIsNewMessageOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              New Message
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-200px)]">
          {/* Thread List */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-lg">Conversations</CardTitle>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search conversations..." className="pl-10" />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[500px] overflow-y-auto">
                {threads.length > 0 ? (
                  threads.map((thread) => (
                    <ThreadItem key={thread.threadId} thread={thread} />
                  ))
                ) : (
                  <div className="text-center py-8 px-4">
                    <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No conversations yet</p>
                    <Button className="mt-4" size="sm" onClick={() => setIsNewMessageOpen(true)}>
                      Start a conversation
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Message View */}
          <Card className="lg:col-span-2">
            {selectedThread ? (
              <>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 p-2 rounded-full">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">
                        {selectedThread.participants.find(p => p.id !== user?.id)?.name}
                      </CardTitle>
                      <CardDescription className="capitalize">
                        {selectedThread.participants.find(p => p.id !== user?.id)?.role}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col h-full">
                  {/* Messages */}
                  <div className="flex-1 overflow-y-auto mb-4 max-h-[400px]">
                    {selectedThread.messages.map((message) => (
                      <MessageBubble key={message.id} message={message} />
                    ))}
                  </div>

                  {/* Message Input */}
                  <div className="border-t pt-4">
                    <div className="flex gap-2">
                      <Textarea
                        placeholder="Type your message..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        className="flex-1 min-h-[80px]"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault()
                            sendMessage()
                          }
                        }}
                      />
                      <Button
                        onClick={sendMessage}
                        disabled={!newMessage.trim() || sending}
                        className="self-end"
                      >
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      Press Enter to send, Shift+Enter for new line
                    </p>
                  </div>
                </CardContent>
              </>
            ) : (
              <CardContent className="flex items-center justify-center h-full">
                <div className="text-center">
                  <MessageSquare className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Select a Conversation</h3>
                  <p className="text-muted-foreground">
                    Choose a conversation from the list to view messages
                  </p>
                </div>
              </CardContent>
            )}
          </Card>
        </div>
      </div>

      <Dialog open={isNewMessageOpen} onOpenChange={setIsNewMessageOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Message</DialogTitle>
            <DialogDescription>
              Start a new conversation with a healthcare provider.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Recipient</Label>
              <Select value={selectedProviderId} onValueChange={setSelectedProviderId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a provider" />
                </SelectTrigger>
                <SelectContent>
                  {availableProviders.map((provider) => (
                    <SelectItem key={provider.id} value={provider.id}>
                      {provider.name} ({provider.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Subject</Label>
              <Input
                placeholder="Message subject"
                value={newMessageSubject}
                onChange={(e) => setNewMessageSubject(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Message</Label>
              <Textarea
                placeholder="Type your message..."
                value={newMessageContent}
                onChange={(e) => setNewMessageContent(e.target.value)}
                className="min-h-[100px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsNewMessageOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleStartConversation}
              disabled={!selectedProviderId || !newMessageContent.trim() || sending}
            >
              {sending ? 'Sending...' : 'Send Message'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}