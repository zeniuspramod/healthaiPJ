'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { 
  Key, 
  Copy, 
  Check, 
  AlertTriangle, 
  Eye, 
  EyeOff,
  Shield,
  Clock
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import { format } from 'date-fns'

interface GenerateAPIKeyDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

interface GeneratedKey {
  keyId: string
  key: string
  label?: string
  createdAt: Date
}

export function GenerateAPIKeyDialog({ open, onOpenChange, onSuccess }: GenerateAPIKeyDialogProps) {
  const [step, setStep] = useState<'form' | 'generated'>('form')
  const [label, setLabel] = useState('')
  const [loading, setLoading] = useState(false)
  const [generatedKey, setGeneratedKey] = useState<GeneratedKey | null>(null)
  const [keyVisible, setKeyVisible] = useState(true)
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()

  const handleGenerate = async () => {
    try {
      setLoading(true)
      
      const response = await fetch('/api/settings/api-keys', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          label: label.trim() || undefined,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || 'Failed to generate API key')
      }

      const data = await response.json()
      console.log('API Response:', data) // Debug log
      
      const keyData = {
        keyId: data.data.keyId,
        key: data.data.key,
        label: data.data.label,
        createdAt: new Date(data.data.createdAt)
      }
      
      console.log('Generated Key Data:', keyData) // Debug log
      setGeneratedKey(keyData)
      setStep('generated')
      
      toast({
        title: 'Success',
        description: 'API key generated successfully.',
      })
    } catch (error) {
      console.error('Error generating API key:', error)
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to generate API key. Please try again.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleCopyKey = async () => {
    if (!generatedKey) return

    try {
      // Fallback for older browsers or when clipboard API is not available
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(generatedKey.key)
      } else {
        // Fallback method
        const textArea = document.createElement('textarea')
        textArea.value = generatedKey.key
        textArea.style.position = 'fixed'
        textArea.style.left = '-999999px'
        textArea.style.top = '-999999px'
        document.body.appendChild(textArea)
        textArea.focus()
        textArea.select()
        document.execCommand('copy')
        textArea.remove()
      }
      
      setCopied(true)
      toast({
        title: 'Copied',
        description: 'API key copied to clipboard.',
      })
      
      // Reset copied state after 2 seconds
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error('Error copying to clipboard:', error)
      toast({
        title: 'Error',
        description: 'Failed to copy to clipboard. Please copy manually.',
        variant: 'destructive',
      })
    }
  }

  const handleClose = () => {
    if (step === 'generated') {
      onSuccess()
    }
    
    // Reset state
    setStep('form')
    setLabel('')
    setGeneratedKey(null)
    setKeyVisible(true)
    setCopied(false)
    onOpenChange(false)
  }

  const maskKey = (key: string) => {
    if (key.length <= 8) return key
    return `${key.substring(0, 4)}${'•'.repeat(key.length - 8)}${key.substring(key.length - 4)}`
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        {step === 'form' ? (
          <>
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="bg-secondary p-2 rounded-lg">
                  <Key className="h-5 w-5 text-white" />
                </div>
                <div>
                  <DialogTitle>Generate New API Key</DialogTitle>
                  <DialogDescription>
                    Create a new Super Admin Portal API key for secure authentication
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="label">Label (Optional)</Label>
                <Input
                  id="label"
                  placeholder="e.g., Production Tenant Portal, Development Environment"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  maxLength={100}
                />
                <p className="text-xs text-muted-foreground">
                  Add a descriptive label to help identify this key's purpose
                </p>
              </div>

              <Alert>
                <Shield className="h-4 w-4" />
                <AlertDescription>
                  <strong>Security Notice:</strong> The API key will only be shown once after generation. 
                  Make sure to copy and store it securely before closing this dialog.
                </AlertDescription>
              </Alert>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button onClick={handleGenerate} disabled={loading} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Generating...
                  </>
                ) : (
                  <>
                    <Key className="mr-2 h-4 w-4" />
                    Generate API Key
                  </>
                )}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="bg-green-500 p-2 rounded-lg">
                  <Check className="h-5 w-5 text-white" />
                </div>
                <div>
                  <DialogTitle>API Key Generated Successfully</DialogTitle>
                  <DialogDescription>
                    Your new API key has been created. Copy it now - it won't be shown again.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {generatedKey && (
                <>
                  <div className="space-y-2">
                    <Label>API Key Details</Label>
                    <div className="bg-muted p-3 rounded-lg space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Label:</span>
                        <Badge variant="outline">
                          {generatedKey.label || `API Key - ${format(generatedKey.createdAt, 'MMM dd, yyyy')}`}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Created:</span>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {format(generatedKey.createdAt, 'MMM dd, yyyy HH:mm')}
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Key ID:</span>
                        <code className="text-xs bg-background px-2 py-1 rounded">
                          {generatedKey.keyId}
                        </code>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label>API Key</Label>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setKeyVisible(!keyVisible)}
                        className="h-6 px-2"
                      >
                        {keyVisible ? (
                          <>
                            <EyeOff className="h-3 w-3 mr-1" />
                            Hide
                          </>
                        ) : (
                          <>
                            <Eye className="h-3 w-3 mr-1" />
                            Show
                          </>
                        )}
                      </Button>
                    </div>
                    
                    <div className="relative">
                      <Textarea
                        value={keyVisible ? (generatedKey.key || 'Key not available') : maskKey(generatedKey.key || '')}
                        readOnly
                        className="font-mono text-sm resize-none pr-12 bg-muted"
                        rows={3}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleCopyKey}
                        className="absolute top-2 right-2 h-8 w-8 p-0 bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white"
                        title="Copy API Key"
                      >
                        {copied ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Important:</strong> This is the only time you'll see this API key. 
                      Copy it now and store it securely. If you lose it, you'll need to generate a new one.
                    </AlertDescription>
                  </Alert>
                </>
              )}
            </div>

            <DialogFooter>
              <Button onClick={handleCopyKey} variant="outline" className="gap-2 border-[#FF6B35] text-[#FF6B35] hover:bg-[#FF6B35] hover:text-white">
                {copied ? (
                  <>
                    <Check className="h-4 w-4" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copy Key
                  </>
                )}
              </Button>
              <Button onClick={handleClose} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                Done
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}