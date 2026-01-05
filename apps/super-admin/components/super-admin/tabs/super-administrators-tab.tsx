'use client'

import React, { useState, useEffect } from 'react'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
  Label,
  RadioGroup,
  RadioGroupItem,
  Textarea,
  Switch,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Badge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  useToast,
} from "@healthai/ui"
import {
  Users,
  UserPlus,
  CheckCircle,
  Copy,
  Edit,
  Shield,
  ShieldOff,
  Key,
  Loader2,
  Trash,
} from "lucide-react"
import { format } from 'date-fns'

interface SuperAdmin {
  id: string
  email: string
  firstName: string
  lastName: string
  phone?: string
  isActive: boolean
  createdAt: string
  lastLoginAt?: string
  createdBy?: string
}

interface CreateAdminFormData {
  email: string
  firstName: string
  lastName: string
  phoneNumber: string
  passwordOption: 'generate' | 'custom'
  customPassword: string
}

export function SuperAdministratorsTab() {
  const [admins, setAdmins] = useState<SuperAdmin[]>([])
  const [loading, setLoading] = useState(true)
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [resetPasswordDialogOpen, setResetPasswordDialogOpen] = useState(false)
  const [selectedAdmin, setSelectedAdmin] = useState<SuperAdmin | null>(null)
  const [generatedPassword, setGeneratedPassword] = useState<string>('')
  const [showPassword, setShowPassword] = useState(false)
  const [formData, setFormData] = useState<CreateAdminFormData>({
    email: '',
    firstName: '',
    lastName: '',
    phoneNumber: '',
    passwordOption: 'generate',
    customPassword: ''
  })
  const [resetPasswordOption, setResetPasswordOption] = useState<'generate' | 'custom'>('generate')
  const [customResetPassword, setCustomResetPassword] = useState('')
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [editFormData, setEditFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: ''
  })
  const [isUpdating, setIsUpdating] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    fetchAdmins()
  }, [])

  const fetchAdmins = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/settings/super-admins')
      if (response.ok) {
        const data = await response.json()
        // Extract admins array from the response object
        const adminsList = data.admins || []
        // Ensure we have an array
        if (Array.isArray(adminsList)) {
          setAdmins(adminsList)
        } else {
          console.error('Expected admins to be an array, got:', typeof adminsList)
          setAdmins([])
          toast({
            title: 'Warning',
            description: 'Unexpected data format received from server',
            variant: 'destructive'
          })
        }
      } else {
        const errorData = await response.json().catch(() => ({}))
        toast({
          title: 'Error',
          description: errorData.error || 'Failed to fetch super administrators',
          variant: 'destructive'
        })
        setAdmins([])
      }
    } catch (error) {
      console.error('Error fetching admins:', error)
      toast({
        title: 'Error',
        description: 'Failed to fetch super administrators',
        variant: 'destructive'
      })
      setAdmins([])
    } finally {
      setLoading(false)
    }
  }

  const handleCreateAdmin = async () => {
    try {
      const response = await fetch('/api/settings/super-admins', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: formData.email,
          firstName: formData.firstName,
          lastName: formData.lastName,
          phone: formData.phoneNumber,
          passwordOption: formData.passwordOption,
          customPassword: formData.passwordOption === 'custom' ? formData.customPassword : undefined
        })
      })

      if (response.ok) {
        const result = await response.json()
        if (result.password) {
          setGeneratedPassword(result.password)
        }

        toast({
          title: 'Success',
          description: 'Super administrator created successfully'
        })

        setFormData({
          email: '',
          firstName: '',
          lastName: '',
          phoneNumber: '',
          passwordOption: 'generate',
          customPassword: ''
        })

        fetchAdmins()

        if (result.password) {
          // Keep dialog open to show password
          setShowPassword(true)
        } else {
          setCreateDialogOpen(false)
        }
      } else {
        const error = await response.json()
        toast({
          title: 'Error',
          description: error.message || 'Failed to create super administrator',
          variant: 'destructive'
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to create super administrator',
        variant: 'destructive'
      })
    }
  }

  const handleStatusToggle = async (admin: SuperAdmin) => {
    try {
      const response = await fetch(`/api/settings/super-admins/${admin.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          isActive: !admin.isActive
        })
      })

      if (response.ok) {
        toast({
          title: 'Success',
          description: `Administrator ${!admin.isActive ? 'activated' : 'deactivated'} successfully`
        })
        fetchAdmins()
      } else {
        const error = await response.json()
        toast({
          title: 'Error',
          description: error.message || 'Failed to update administrator status',
          variant: 'destructive'
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update administrator status',
        variant: 'destructive'
      })
    }
  }

  const handleResetPassword = async () => {
    if (!selectedAdmin) return

    try {
      const response = await fetch(`/api/settings/super-admins/${selectedAdmin.id}/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          passwordOption: resetPasswordOption,
          customPassword: resetPasswordOption === 'custom' ? customResetPassword : undefined
        })
      })

      if (response.ok) {
        const result = await response.json()
        if (result.password) {
          setGeneratedPassword(result.password)
          setShowPassword(true)
        }

        toast({
          title: 'Success',
          description: 'Password reset successfully'
        })

        setResetPasswordOption('generate')
        setCustomResetPassword('')

        if (!result.password) {
          setResetPasswordDialogOpen(false)
        }
      } else {
        const error = await response.json()
        toast({
          title: 'Error',
          description: error.message || 'Failed to reset password',
          variant: 'destructive'
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to reset password',
        variant: 'destructive'
      })
    }
  }

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast({
        title: 'Copied',
        description: 'Password copied to clipboard'
      })
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to copy password',
        variant: 'destructive'
      })
    }
  }

  const closePasswordDialog = () => {
    setGeneratedPassword('')
    setShowPassword(false)
    setCreateDialogOpen(false)
    setResetPasswordDialogOpen(false)
  }

  const handleEditClick = (admin: SuperAdmin) => {
    setSelectedAdmin(admin)
    setEditFormData({
      firstName: admin.firstName,
      lastName: admin.lastName,
      email: admin.email,
      phoneNumber: admin.phone || ''
    })
    setEditDialogOpen(true)
  }

  const handleEditSubmit = async () => {
    if (!selectedAdmin) return

    setIsUpdating(true)
    try {
      const response = await fetch(`/api/settings/super-admins/${selectedAdmin.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          firstName: editFormData.firstName,
          lastName: editFormData.lastName,
          email: editFormData.email,
          phoneNumber: editFormData.phoneNumber || undefined
        })
      })

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Administrator details updated successfully'
        })
        setEditDialogOpen(false)
        setSelectedAdmin(null)
        fetchAdmins()
      } else {
        const error = await response.json()
        toast({
          title: 'Error',
          description: error.message || 'Failed to update administrator details',
          variant: 'destructive'
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update administrator details',
        variant: 'destructive'
      })
    } finally {
      setIsUpdating(false)
    }
  }

  const handleDeleteAdmin = async () => {
    if (!selectedAdmin) return

    setIsDeleting(true)
    try {
      const response = await fetch(`/api/settings/super-admins/${selectedAdmin.id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Administrator deleted successfully'
        })
        setDeleteDialogOpen(false)
        setSelectedAdmin(null)
        fetchAdmins()
      } else {
        const error = await response.json()
        toast({
          title: 'Error',
          description: error.message || 'Failed to delete administrator',
          variant: 'destructive'
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete administrator',
        variant: 'destructive'
      })
    } finally {
      setIsDeleting(false)
    }
  }

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  const validatePhoneNumber = (phone: string): boolean => {
    if (!phone) return true // Phone is optional
    // Basic international phone number validation
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/
    return phoneRegex.test(phone.replace(/[\s\-\(\)]/g, ''))
  }

  const isEditFormValid = (): boolean => {
    return (
      editFormData.firstName.trim() !== '' &&
      editFormData.lastName.trim() !== '' &&
      editFormData.email.trim() !== '' &&
      validateEmail(editFormData.email) &&
      validatePhoneNumber(editFormData.phoneNumber)
    )
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Super Administrators
          </CardTitle>
          <CardDescription>
            Loading administrator accounts...
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Super Administrators
            </CardTitle>
            <CardDescription>
              Manage super administrator accounts with full system access
            </CardDescription>
          </div>
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                <UserPlus className="h-4 w-4 mr-2" />
                Add Administrator
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Create Super Administrator</DialogTitle>
                <DialogDescription>
                  Add a new super administrator account with full system privileges
                </DialogDescription>
              </DialogHeader>

              {generatedPassword && showPassword ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-5 w-5" />
                    <span className="font-medium">Administrator Created Successfully</span>
                  </div>

                  <div className="space-y-2">
                    <Label>Generated Password</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        type="text"
                        value={generatedPassword}
                        readOnly
                        className="font-mono"
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => copyToClipboard(generatedPassword)}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Please save this password securely. It will not be shown again.
                    </p>
                  </div>

                  <div className="flex justify-end">
                    <Button onClick={closePasswordDialog} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                      Done
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="firstName">First Name</Label>
                      <Input
                        id="firstName"
                        value={formData.firstName}
                        onChange={(e) => setFormData(prev => ({ ...prev, firstName: e.target.value }))}
                        placeholder="Enter first name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName">Last Name</Label>
                      <Input
                        id="lastName"
                        value={formData.lastName}
                        onChange={(e) => setFormData(prev => ({ ...prev, lastName: e.target.value }))}
                        placeholder="Enter last name"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="Enter email address"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phoneNumber">Phone Number (Optional)</Label>
                    <Input
                      id="phoneNumber"
                      value={formData.phoneNumber}
                      onChange={(e) => setFormData(prev => ({ ...prev, phoneNumber: e.target.value }))}
                      placeholder="Enter phone number"
                    />
                  </div>

                  <div className="space-y-3">
                    <Label>Password Options</Label>
                    <RadioGroup
                      value={formData.passwordOption}
                      onValueChange={(value: 'generate' | 'custom') =>
                        setFormData(prev => ({ ...prev, passwordOption: value }))
                      }
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="generate" id="generate" />
                        <Label htmlFor="generate">Generate secure password</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="custom" id="custom" />
                        <Label htmlFor="custom">Set custom password</Label>
                      </div>
                    </RadioGroup>

                    {formData.passwordOption === 'custom' && (
                      <div className="space-y-2">
                        <Label htmlFor="customPassword">Custom Password</Label>
                        <Input
                          id="customPassword"
                          type="password"
                          value={formData.customPassword}
                          onChange={(e) => setFormData(prev => ({ ...prev, customPassword: e.target.value }))}
                          placeholder="Enter custom password"
                        />
                        <p className="text-sm text-muted-foreground">
                          Password must be at least 8 characters with mixed case, numbers, and special characters
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleCreateAdmin} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                      Create Administrator
                    </Button>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {admins.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium mb-2">No Super Administrators</p>
            <p className="text-sm">
              Create the first super administrator account to get started.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Administrator</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Last Login</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {admins.map((admin) => (
                <TableRow key={admin.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">
                        {admin.firstName} {admin.lastName}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{admin.email}</TableCell>
                  <TableCell>{admin.phone || '-'}</TableCell>
                  <TableCell>
                    <Badge
                      className={admin.isActive
                        ? 'bg-green-100 text-green-800 border-green-200'
                        : 'bg-red-100 text-red-800 border-red-200'
                      }
                    >
                      {admin.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {format(new Date(admin.createdAt), 'MMM dd, yyyy')}
                  </TableCell>
                  <TableCell>
                    {admin.lastLoginAt
                      ? format(new Date(admin.lastLoginAt), 'MMM dd, yyyy')
                      : 'Never'
                    }
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 hover:bg-blue-50"
                              onClick={() => handleEditClick(admin)}
                            >
                              <Edit className="h-4 w-4 text-blue-600" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Edit Details</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>

                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className={`h-8 w-8 p-0 ${admin.isActive ? 'hover:bg-red-50' : 'hover:bg-green-50'}`}
                              onClick={() => handleStatusToggle(admin)}
                            >
                              {admin.isActive ? (
                                <ShieldOff className="h-4 w-4 text-red-600" />
                              ) : (
                                <Shield className="h-4 w-4 text-green-600" />
                              )}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{admin.isActive ? 'Deactivate' : 'Activate'}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>

                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 hover:bg-orange-50"
                              onClick={() => {
                                setSelectedAdmin(admin)
                                setResetPasswordDialogOpen(true)
                              }}
                            >
                              <Key className="h-4 w-4 text-orange-600" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Reset Password</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>

                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 hover:bg-red-50"
                              onClick={() => {
                                setSelectedAdmin(admin)
                                setDeleteDialogOpen(true)
                              }}
                            >
                              <Trash className="h-4 w-4 text-red-600" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Delete Administrator</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      {/* Edit Administrator Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Administrator Details</DialogTitle>
            <DialogDescription>
              Update the administrator's contact information and details
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-firstName">First Name *</Label>
                <Input
                  id="edit-firstName"
                  value={editFormData.firstName}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, firstName: e.target.value }))}
                  placeholder="Enter first name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-lastName">Last Name *</Label>
                <Input
                  id="edit-lastName"
                  value={editFormData.lastName}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, lastName: e.target.value }))}
                  placeholder="Enter last name"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-email">Email Address *</Label>
              <Input
                id="edit-email"
                type="email"
                value={editFormData.email}
                onChange={(e) => setEditFormData(prev => ({ ...prev, email: e.target.value }))}
                placeholder="Enter email address"
                required
              />
              {editFormData.email && !validateEmail(editFormData.email) && (
                <p className="text-sm text-red-600">Please enter a valid email address</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-phoneNumber">Phone Number</Label>
              <Input
                id="edit-phoneNumber"
                value={editFormData.phoneNumber}
                onChange={(e) => setEditFormData(prev => ({ ...prev, phoneNumber: e.target.value }))}
                placeholder="Enter phone number (optional)"
              />
              {editFormData.phoneNumber && !validatePhoneNumber(editFormData.phoneNumber) && (
                <p className="text-sm text-red-600">Please enter a valid phone number</p>
              )}
              <p className="text-sm text-muted-foreground">
                International format recommended (e.g., +1234567890)
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setEditDialogOpen(false)}
                disabled={isUpdating}
              >
                Cancel
              </Button>
              <Button
                onClick={handleEditSubmit}
                className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
                disabled={!isEditFormValid() || isUpdating}
              >
                {isUpdating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  'Update Administrator'
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>



      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2">
              <Trash className="h-5 w-5" />
              Delete Administrator
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {selectedAdmin?.firstName} {selectedAdmin?.lastName}? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleDeleteAdmin}
              className="bg-red-600 hover:bg-red-700 text-white"
              disabled={isDeleting}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete Administrator'
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={resetPasswordDialogOpen} onOpenChange={setResetPasswordDialogOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Reset Password</DialogTitle>
            <DialogDescription>
              Reset password for {selectedAdmin?.firstName} {selectedAdmin?.lastName}
            </DialogDescription>
          </DialogHeader>

          {generatedPassword && showPassword ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle className="h-5 w-5" />
                <span className="font-medium">Password Reset Successfully</span>
              </div>

              <div className="space-y-2">
                <Label>New Password</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="text"
                    value={generatedPassword}
                    readOnly
                    className="font-mono"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyToClipboard(generatedPassword)}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  Please save this password securely and share it with the administrator.
                </p>
              </div>

              <div className="flex justify-end">
                <Button onClick={closePasswordDialog} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                  Done
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-3">
                <Label>Password Options</Label>
                <RadioGroup
                  value={resetPasswordOption}
                  onValueChange={(value: 'generate' | 'custom') => setResetPasswordOption(value)}
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="generate" id="reset-generate" />
                    <Label htmlFor="reset-generate">Generate secure password</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="custom" id="reset-custom" />
                    <Label htmlFor="reset-custom">Set custom password</Label>
                  </div>
                </RadioGroup>

                {resetPasswordOption === 'custom' && (
                  <div className="space-y-2">
                    <Label htmlFor="customResetPassword">Custom Password</Label>
                    <Input
                      id="customResetPassword"
                      type="password"
                      value={customResetPassword}
                      onChange={(e) => setCustomResetPassword(e.target.value)}
                      placeholder="Enter custom password"
                    />
                    <p className="text-sm text-muted-foreground">
                      Password must be at least 8 characters with mixed case, numbers, and special characters
                    </p>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setResetPasswordDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleResetPassword} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                  Reset Password
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card >
  )
}