'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/auth-context'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
    User,
    Phone,
    Mail,
    MapPin,
    Calendar,
    Shield,
    Activity,
    Edit2,
    Save
} from 'lucide-react'
import { getMyProfileAction } from '@/app/actions/patient-medical-records-actions'
// import type { Patient } from '@/lib/types'

export default function ProfilePage() {
    const { user } = useAuth()
    const [profile, setProfile] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [isEditing, setIsEditing] = useState(false)

    useEffect(() => {
        if (user?.patientId && user?.tenantId) {
            loadProfile()
        }
    }, [user])

    const loadProfile = async () => {
        if (!user?.patientId || !user?.tenantId) return

        try {
            setLoading(true)
            const patientProfile = await getMyProfileAction(user.patientId, user.tenantId)
            setProfile(patientProfile)
        } catch (error) {
            console.error('Failed to load profile:', error)
        } finally {
            setLoading(false)
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="text-center">
                    <User className="h-8 w-8 text-primary mx-auto mb-4 animate-pulse" />
                    <p className="text-muted-foreground">Loading your profile...</p>
                </div>
            </div>
        )
    }

    if (!profile) {
        return (
            <div className="p-6">
                <p>Failed to load profile.</p>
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
                            <h1 className="text-3xl font-bold text-foreground">My Profile</h1>
                            <p className="text-muted-foreground mt-1">
                                Manage your personal information and settings
                            </p>
                        </div>
                        <Button onClick={() => setIsEditing(!isEditing)} variant={isEditing ? "secondary" : "default"}>
                            {isEditing ? (
                                <>
                                    <Save className="h-4 w-4 mr-2" />
                                    Save Changes
                                </>
                            ) : (
                                <>
                                    <Edit2 className="h-4 w-4 mr-2" />
                                    Edit Profile
                                </>
                            )}
                        </Button>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Main Info Card */}
                    <Card className="lg:col-span-1">
                        <CardContent className="pt-6">
                            <div className="flex flex-col items-center text-center mb-6">
                                <Avatar className="h-24 w-24 mb-4">
                                    <AvatarImage src="" />
                                    <AvatarFallback className="text-2xl bg-primary/10 text-primary">
                                        {profile.firstName[0]}{profile.lastName[0]}
                                    </AvatarFallback>
                                </Avatar>
                                <h2 className="text-2xl font-bold">{profile.firstName} {profile.lastName}</h2>
                                <p className="text-muted-foreground">Patient ID: {profile.medicalRecordNumber || 'N/A'}</p>
                                <Badge variant="outline" className="mt-2 capitalize">
                                    {profile.gender}
                                </Badge>
                            </div>

                            <Separator className="my-6" />

                            <div className="space-y-4">
                                <div className="flex items-center gap-3 text-sm">
                                    <Mail className="h-4 w-4 text-muted-foreground" />
                                    <span>{profile.email}</span>
                                </div>
                                <div className="flex items-center gap-3 text-sm">
                                    <Phone className="h-4 w-4 text-muted-foreground" />
                                    <span>{profile.phone}</span>
                                </div>
                                <div className="flex items-center gap-3 text-sm">
                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                    <span>DOB: {new Date(profile.dateOfBirth).toLocaleDateString()}</span>
                                </div>
                                <div className="flex items-center gap-3 text-sm">
                                    <MapPin className="h-4 w-4 text-muted-foreground" />
                                    <span>
                                        {profile.address ? (
                                            `${profile.address.street}, ${profile.address.city}, ${profile.address.state} ${profile.address.zipCode}`
                                        ) : 'No address on file'}
                                    </span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Details Tabs/Sections */}
                    <div className="lg:col-span-2 space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Personal Information</CardTitle>
                                <CardDescription>Update your personal details</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="firstName">First Name</Label>
                                        <Input id="firstName" defaultValue={profile.firstName} disabled={!isEditing} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="lastName">Last Name</Label>
                                        <Input id="lastName" defaultValue={profile.lastName} disabled={!isEditing} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="email">Email</Label>
                                        <Input id="email" defaultValue={profile.email} disabled={!isEditing} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="phone">Phone Number</Label>
                                        <Input id="phone" defaultValue={profile.phone} disabled={!isEditing} />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Emergency Contact</CardTitle>
                                <CardDescription>Who to contact in case of emergency</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {profile.emergencyContact ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label>Name</Label>
                                            <Input defaultValue={profile.emergencyContact.name} disabled={!isEditing} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Relationship</Label>
                                            <Input defaultValue={profile.emergencyContact.relationship} disabled={!isEditing} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Phone</Label>
                                            <Input defaultValue={profile.emergencyContact.phone} disabled={!isEditing} />
                                        </div>
                                    </div>
                                ) : (
                                    <p className="text-muted-foreground">No emergency contact listed.</p>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Insurance Information</CardTitle>
                                <CardDescription>Your current insurance details</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {profile.insurance ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label>Provider</Label>
                                            <Input defaultValue={profile.insurance.provider} disabled={!isEditing} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Policy Number</Label>
                                            <Input defaultValue={profile.insurance.policyNumber} disabled={!isEditing} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Group Number</Label>
                                            <Input defaultValue={profile.insurance.groupNumber} disabled={!isEditing} />
                                        </div>
                                    </div>
                                ) : (
                                    <p className="text-muted-foreground">No insurance information listed.</p>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    )
}
