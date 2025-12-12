'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { 
  Send, 
  Paperclip, 
  X, 
  Upload,
  AlertTriangle
} from 'lucide-react'

const composeMessageSchema = z.object({
  recipientId: z.string().min(1, 'Please select a recipient'),
  subject: z.string().min(1, 'Subject is required').max(200, 'Subject must be less than 200 characters'),
  content: z.string().min(10, 'Message must be at least 10 characters').max(2000, 'Message must be less than 2000 characters'),
  priority: z.enum(['low', 'normal', 'high', 'urgent']),
})

type ComposeMessageFormData = z.infer<typeof composeMessageSchema>

interface Provider {
  id: string
  name: string
  role: 'doctor' | 'nurse' | 'staff'
  specialty?: string
  department: string
  available: boolean
}

interface Attachment {
  id: string
  file: File
  name: string
  size: string
  type: string
}

interface ComposeMessageProps {
  providers: Provider[]
  onSend: (data: ComposeMessageFormData & { attachments: File[] }) => Promise<void>
  onCancel: () => void
  replyTo?: {
    messageId: string
    subject: string
    recipientId: string
  }
}

const priorityColors = {
  low: 'bg-gray-100 text-gray-800',
  normal: 'bg-blue-100 text-blue-800',
  high: 'bg-orange-100 text-orange-800',
  urgent: 'bg-red-100 text-red-800',
}

const roleColors = {
  doctor: 'bg-green-100 text-green-800',
  nurse: 'bg-purple-100 text-purple-800',
  staff: 'bg-gray-100 text-gray-800',
}

export default function ComposeMessage({
  providers,
  onSend,
  onCancel,
  replyTo,
}: ComposeMessageProps) {
  const [isSending, setIsSending] = useState(false)
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [dragOver, setDragOver] = useState(false)

  const form = useForm<ComposeMessageFormData>({
    resolver: zodResolver(composeMessageSchema),
    defaultValues: {
      priority: 'normal',
      recipientId: replyTo?.recipientId || '',
      subject: replyTo?.subject ? `Re: ${replyTo.subject}` : '',
    },
  })

  const handleSubmit = async (data: ComposeMessageFormData) => {
    setIsSending(true)
    try {
      await onSend({
        ...data,
        attachments: attachments.map(a => a.file),
      })
    } finally {
      setIsSending(false)
    }
  }

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || [])
    addFiles(files)
  }

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault()
    setDragOver(false)
    const files = Array.from(event.dataTransfer.files)
    addFiles(files)
  }

  const addFiles = (files: File[]) => {
    const newAttachments = files.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      name: file.name,
      size: formatFileSize(file.size),
      type: file.type,
    }))
    setAttachments(prev => [...prev, ...newAttachments])
  }

  const removeAttachment = (id: string) => {
    setAttachments(prev => prev.filter(a => a.id !== id))
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const availableProviders = providers.filter(provider => provider.available)

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="text-xl text-[#1E3A5F]">
          {replyTo ? 'Reply to Message' : 'Compose New Message'}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            {/* Recipient Selection */}
            <FormField
              control={form.control}
              name="recipientId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Send To</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a healthcare provider" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {availableProviders.map((provider) => (
                        <SelectItem key={provider.id} value={provider.id}>
                          <div className="flex items-center gap-2">
                            <div>
                              <div className="font-medium">{provider.name}</div>
                              <div className="text-sm text-gray-500">
                                {provider.specialty && `${provider.specialty} • `}
                                {provider.department}
                              </div>
                            </div>
                            <Badge className={roleColors[provider.role]} variant="outline">
                              {provider.role.charAt(0).toUpperCase() + provider.role.slice(1)}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Priority Selection */}
            <FormField
              control={form.control}
              name="priority"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Priority</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="low">
                        <div className="flex items-center gap-2">
                          <Badge className={priorityColors.low}>Low</Badge>
                          <span className="text-sm text-gray-500">Non-urgent inquiry</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="normal">
                        <div className="flex items-center gap-2">
                          <Badge className={priorityColors.normal}>Normal</Badge>
                          <span className="text-sm text-gray-500">Standard message</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="high">
                        <div className="flex items-center gap-2">
                          <Badge className={priorityColors.high}>High</Badge>
                          <span className="text-sm text-gray-500">Important but not urgent</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="urgent">
                        <div className="flex items-center gap-2">
                          <Badge className={priorityColors.urgent}>Urgent</Badge>
                          <span className="text-sm text-gray-500">Requires immediate attention</span>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Subject */}
            <FormField
              control={form.control}
              name="subject"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subject</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter message subject..."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Message Content */}
            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Message</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Type your message here..."
                      className="min-h-[150px]"
                      {...field}
                    />
                  </FormControl>
                  <div className="text-xs text-gray-500 mt-1">
                    {field.value?.length || 0}/2000 characters
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* File Attachments */}
            <div>
              <FormLabel>Attachments (Optional)</FormLabel>
              <div
                className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                  dragOver ? 'border-blue-400 bg-blue-50' : 'border-gray-300'
                }`}
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragOver(true)
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
              >
                <Upload className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                <div className="text-sm text-gray-600 mb-2">
                  Drag and drop files here, or{' '}
                  <label className="text-blue-600 hover:text-blue-700 cursor-pointer">
                    browse
                    <input
                      type="file"
                      multiple
                      className="hidden"
                      onChange={handleFileSelect}
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.txt"
                    />
                  </label>
                </div>
                <div className="text-xs text-gray-500">
                  Supported formats: PDF, DOC, DOCX, JPG, PNG, TXT (Max 10MB each)
                </div>
              </div>

              {/* Attachment List */}
              {attachments.length > 0 && (
                <div className="mt-4 space-y-2">
                  {attachments.map((attachment) => (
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
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => removeAttachment(attachment.id)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Urgent Priority Warning */}
            {form.watch('priority') === 'urgent' && (
              <div className="bg-red-50 border border-red-200 rounded-md p-3">
                <div className="flex items-center text-red-800">
                  <AlertTriangle className="h-4 w-4 mr-2" />
                  <div className="text-sm">
                    <strong>Urgent messages</strong> are for situations requiring immediate medical attention. 
                    For medical emergencies, please call 911 or go to the nearest emergency room.
                  </div>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-4 pt-4">
              <Button
                type="submit"
                disabled={isSending}
                className="flex-1 bg-[#1E3A5F] hover:bg-[#1E3A5F]/90"
              >
                <Send className="h-4 w-4 mr-2" />
                {isSending ? 'Sending...' : 'Send Message'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={isSending}
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  )
}