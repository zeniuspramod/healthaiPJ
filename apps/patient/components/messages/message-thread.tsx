'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { 
  MessageSquare, 
  Calendar, 
  User, 
  Reply, 
  MoreVertical,
  Paperclip,
  Download
} from 'lucide-react'
import { formatDate, formatTime } from '@/lib/utils/date-utils'

interface Message {
  id: string
  subject?: string
  content: string
  sender: {
    id: string
    name: string
    role: 'patient' | 'doctor' | 'nurse' | 'staff'
    avatar?: string
  }
  recipient: {
    id: string
    name: string
    role: 'patient' | 'doctor' | 'nurse' | 'staff'
  }
  timestamp: Date
  isRead: boolean
  priority: 'low' | 'normal' | 'high' | 'urgent'
  attachments?: {
    id: string
    name: string
    type: string
    size: string
  }[]
  replyTo?: string
}

interface MessageThreadProps {
  messages: Message[]
  currentUserId: string
  onReply?: (messageId: string) => void
  onMarkAsRead?: (messageId: string) => void
  onDownloadAttachment?: (attachmentId: string) => void
}

const priorityColors = {
  low: 'bg-gray-100 text-gray-800',
  normal: 'bg-blue-100 text-blue-800',
  high: 'bg-orange-100 text-orange-800',
  urgent: 'bg-red-100 text-red-800',
}

const roleColors = {
  patient: 'bg-blue-100 text-blue-800',
  doctor: 'bg-green-100 text-green-800',
  nurse: 'bg-purple-100 text-purple-800',
  staff: 'bg-gray-100 text-gray-800',
}

export default function MessageThread({ 
  messages, 
  currentUserId, 
  onReply, 
  onMarkAsRead,
  onDownloadAttachment 
}: MessageThreadProps) {
  // Sort messages by timestamp
  const sortedMessages = [...messages].sort((a, b) => 
    new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  )

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase()
  }

  const isFromCurrentUser = (message: Message) => {
    return message.sender.id === currentUserId
  }

  return (
    <div className="space-y-4">
      {sortedMessages.map((message, index) => {
        const isFirst = index === 0
        const isFromUser = isFromCurrentUser(message)
        
        return (
          <Card 
            key={message.id} 
            className={`${
              isFromUser ? 'ml-8' : 'mr-8'
            } ${!message.isRead && !isFromUser ? 'ring-2 ring-blue-200' : ''}`}
          >
            <CardHeader className="pb-3">
              <div className="flex justify-between items-start">
                <div className="flex items-start gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={message.sender.avatar} />
                    <AvatarFallback className={roleColors[message.sender.role]}>
                      {getInitials(message.sender.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base text-[#1E3A5F]">
                        {message.sender.name}
                      </CardTitle>
                      <Badge className={roleColors[message.sender.role]} variant="outline">
                        {message.sender.role.charAt(0).toUpperCase() + message.sender.role.slice(1)}
                      </Badge>
                      {message.priority !== 'normal' && (
                        <Badge className={priorityColors[message.priority]}>
                          {message.priority.charAt(0).toUpperCase() + message.priority.slice(1)}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        {formatDate(message.timestamp)}
                      </div>
                      <div className="flex items-center">
                        <MessageSquare className="h-4 w-4 mr-1" />
                        {formatTime(message.timestamp)}
                      </div>
                      <div className="flex items-center">
                        <User className="h-4 w-4 mr-1" />
                        To: {message.recipient.name}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!message.isRead && !isFromUser && (
                    <div className="w-2 h-2 bg-blue-500 rounded-full" />
                  )}
                  <Button variant="ghost" size="sm">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              
              {/* Subject (only show for first message or if different) */}
              {(isFirst || message.subject) && message.subject && (
                <div className="mt-2">
                  <div className="text-sm font-medium text-gray-900">
                    Subject: {message.subject}
                  </div>
                </div>
              )}
            </CardHeader>
            
            <CardContent className="space-y-4">
              {/* Message Content */}
              <div className="text-sm text-gray-700 whitespace-pre-wrap">
                {message.content}
              </div>

              {/* Attachments */}
              {message.attachments && message.attachments.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-[#1E3A5F] mb-2">Attachments</div>
                  <div className="space-y-2">
                    {message.attachments.map((attachment) => (
                      <div
                        key={attachment.id}
                        className="flex items-center justify-between p-2 bg-gray-50 rounded-md"
                      >
                        <div className="flex items-center">
                          <Paperclip className="h-4 w-4 mr-2 text-gray-500" />
                          <div>
                            <div className="text-sm font-medium">{attachment.name}</div>
                            <div className="text-xs text-gray-500">
                              {attachment.type} • {attachment.size}
                            </div>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onDownloadAttachment?.(attachment.id)}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2 pt-2 border-t">
                {onReply && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onReply(message.id)}
                    className="text-[#1E3A5F] border-[#1E3A5F] hover:bg-[#1E3A5F] hover:text-white"
                  >
                    <Reply className="h-4 w-4 mr-2" />
                    Reply
                  </Button>
                )}
                {!message.isRead && !isFromUser && onMarkAsRead && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onMarkAsRead(message.id)}
                  >
                    Mark as Read
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}