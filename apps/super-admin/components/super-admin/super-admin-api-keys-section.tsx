'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table'
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Input } from '@/components/ui/input'
import { 
  Key, 
  Plus, 
  MoreHorizontal, 
  Edit3, 
  AlertTriangle,
  Clock,
  Activity,
  Ban
} from 'lucide-react'
import { GenerateAPIKeyDialog } from './generate-api-key-dialog'
import { useToast } from '@/components/ui/use-toast'
import { format, formatDistanceToNow, isAfter, subDays } from 'date-fns'

interface APIKey {
  id: string
  label?: string
  hashedKey: string
  createdAt: Date
  lastUsedAt?: Date
  expiresAt?: Date
  isActive: boolean
  usageCount: number
}

interface APIKeyUsageStats {
  totalRequests: number
  requestsLast30Days: number
  lastUsedAt?: Date
  averageRequestsPerDay: number
}

export function SuperAdminAPIKeysSection() {
  const [apiKeys, setApiKeys] = useState<(APIKey & { stats: APIKeyUsageStats })[]>([])
  const [loading, setLoading] = useState(true)
  const [showGenerateDialog, setShowGenerateDialog] = useState(false)
  const [showRevokeDialog, setShowRevokeDialog] = useState(false)

  const [selectedKeyId, setSelectedKeyId] = useState<string | null>(null)
  const [editingLabel, setEditingLabel] = useState<string | null>(null)
  const [editLabelValue, setEditLabelValue] = useState('')
  const { toast } = useToast()

  const loadAPIKeys = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/settings/api-keys')
      if (!response.ok) {
        throw new Error('Failed to load API keys')
      }
      const data = await response.json()
      setApiKeys(data.data || [])
    } catch (error) {
      console.error('Error loading API keys:', error)
      toast({
        title: 'Error',
        description: 'Failed to load API keys. Please try again.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAPIKeys()
  }, [])

  const handleRevokeKey = async (keyId: string) => {
    try {
      const response = await fetch(`/api/settings/api-keys/${keyId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error?.message || 'Failed to revoke API key')
      }

      toast({
        title: 'Success',
        description: 'API key has been revoked successfully.',
      })

      // Reload the keys
      await loadAPIKeys()
    } catch (error) {
      console.error('Error revoking API key:', error)
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to revoke API key. Please try again.',
        variant: 'destructive',
      })
    } finally {
      setShowRevokeDialog(false)
      setSelectedKeyId(null)
    }
  }

  const handleUpdateLabel = async (keyId: string, newLabel: string) => {
    try {
      const response = await fetch(`/api/settings/api-keys/${keyId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ label: newLabel }),
      })

      if (!response.ok) {
        throw new Error('Failed to update label')
      }

      toast({
        title: 'Success',
        description: 'API key label updated successfully.',
      })

      // Reload the keys
      await loadAPIKeys()
    } catch (error) {
      console.error('Error updating label:', error)
      toast({
        title: 'Error',
        description: 'Failed to update label. Please try again.',
        variant: 'destructive',
      })
    } finally {
      setEditingLabel(null)
      setEditLabelValue('')
    }
  }

  const startEditLabel = (keyId: string, currentLabel?: string) => {
    setEditingLabel(keyId)
    setEditLabelValue(currentLabel || '')
  }

  const cancelEditLabel = () => {
    setEditingLabel(null)
    setEditLabelValue('')
  }

  const saveLabel = (keyId: string) => {
    handleUpdateLabel(keyId, editLabelValue)
  }

  const isUnused = (lastUsedAt?: Date) => {
    if (!lastUsedAt) return true
    const ninetyDaysAgo = subDays(new Date(), 90)
    return !isAfter(lastUsedAt, ninetyDaysAgo)
  }

  const getDefaultLabel = (createdAt: Date) => {
    return `API Key - ${format(createdAt, 'MMM dd, yyyy')}`
  }

  const selectedKey = apiKeys.find(key => key.id === selectedKeyId)

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-secondary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header with Generate Button */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Super Admin API Keys</h3>
          <p className="text-sm text-muted-foreground">
            Manage API keys for secure communication between tenant portals and the Super Admin Portal
          </p>
        </div>
        <Button onClick={() => setShowGenerateDialog(true)} className="gap-2 bg-[#FF6B35] hover:bg-[#FF6B35]/90">
          <Plus className="h-4 w-4" />
          Generate New API Key
        </Button>
      </div>

      {/* API Keys List */}
      {apiKeys.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Key className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No API Keys</h3>
            <p className="text-muted-foreground text-center mb-4">
              You haven't generated any Super Admin API keys yet.
              <br />
              Generate your first key to enable secure inter-portal communication.
            </p>
            <Button onClick={() => setShowGenerateDialog(true)} className="gap-2 bg-[#FF6B35] hover:bg-[#FF6B35]/90">
              <Plus className="h-4 w-4" />
              Generate First API Key
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Label</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Last Used</TableHead>
                  <TableHead>Usage (30d)</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {apiKeys.map((apiKey) => (
                  <TableRow key={apiKey.id}>
                    <TableCell>
                      {editingLabel === apiKey.id ? (
                        <div className="flex items-center gap-2">
                          <Input
                            value={editLabelValue}
                            onChange={(e) => setEditLabelValue(e.target.value)}
                            className="h-8"
                            placeholder="Enter label"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                saveLabel(apiKey.id)
                              } else if (e.key === 'Escape') {
                                cancelEditLabel()
                              }
                            }}
                            autoFocus
                          />
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => saveLabel(apiKey.id)}
                          >
                            Save
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={cancelEditLabel}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="font-medium">
                            {apiKey.label || getDefaultLabel(apiKey.createdAt)}
                          </span>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => startEditLabel(apiKey.id, apiKey.label)}
                            className="h-6 w-6 p-0"
                          >
                            <Edit3 className="h-3 w-3" />
                          </Button>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">
                          {format(apiKey.createdAt, 'MMM dd, yyyy')}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {apiKey.lastUsedAt ? (
                        <div className="flex items-center gap-2">
                          <Activity className="h-4 w-4 text-green-500" />
                          <span className="text-sm">
                            {formatDistanceToNow(apiKey.lastUsedAt, { addSuffix: true })}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Activity className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">Never used</span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">
                          {apiKey.stats.requestsLast30Days}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          ({apiKey.stats.averageRequestsPerDay}/day avg)
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge 
                          variant={apiKey.isActive ? 'default' : 'secondary'}
                          className={apiKey.isActive ? 'bg-[#FF6B35] hover:bg-[#FF6B35]/90' : ''}
                        >
                          {apiKey.isActive ? 'Active' : 'Revoked'}
                        </Badge>
                        {isUnused(apiKey.lastUsedAt) && apiKey.isActive && (
                          <Badge variant="outline" className="gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            Unused 90d+
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => startEditLabel(apiKey.id, apiKey.label)}
                            className="cursor-pointer"
                          >
                            <Edit3 className="mr-2 h-4 w-4 text-[#FF6B35]" />
                            Edit Label
                          </DropdownMenuItem>
                          {apiKey.isActive && (
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedKeyId(apiKey.id)
                                setShowRevokeDialog(true)
                              }}
                              className="text-red-600 cursor-pointer"
                            >
                              <Ban className="mr-2 h-4 w-4" />
                              Revoke Key
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Generate API Key Dialog */}
      <GenerateAPIKeyDialog
        open={showGenerateDialog}
        onOpenChange={setShowGenerateDialog}
        onSuccess={loadAPIKeys}
      />

      {/* Revoke Confirmation Dialog */}
      <AlertDialog open={showRevokeDialog} onOpenChange={setShowRevokeDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Ban className="h-5 w-5 text-red-500" />
              Revoke API Key
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to revoke this API key?
              {selectedKey && (
                <>
                  <br />
                  <br />
                  <strong>Label:</strong> {selectedKey.label || getDefaultLabel(selectedKey.createdAt)}
                  <br />
                  <strong>Created:</strong> {format(selectedKey.createdAt, 'MMM dd, yyyy')}
                  <br />
                  <br />
                  <strong className="text-red-600">Warning:</strong> This action cannot be undone. The key will be deactivated and any applications using this key will no longer be able to authenticate.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => selectedKeyId && handleRevokeKey(selectedKeyId)}
              className="bg-red-600 hover:bg-red-700"
            >
              <Ban className="mr-2 h-4 w-4" />
              Revoke Key
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>


    </div>
  )
}