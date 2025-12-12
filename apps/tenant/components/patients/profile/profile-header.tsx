import { Patient } from "@/lib/types"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { MapPin, Phone, Mail, Calendar, Edit, MoreHorizontal, MessageSquare } from "lucide-react"
import { calculateAge, formatDate } from "@/lib/utils/date-utils"
import { getInitials, formatPhoneNumber } from "@/lib/utils/format-utils"
import { Card, CardContent } from "@/components/ui/card"

interface ProfileHeaderProps {
    patient: Patient
    onEdit: () => void
}

export function ProfileHeader({ patient, onEdit }: ProfileHeaderProps) {
    return (
        <Card className="border-none shadow-md bg-gradient-to-r from-white to-blue-50/30">
            <CardContent className="pt-6">
                <div className="flex flex-col md:flex-row gap-6">
                    <div className="relative">
                        <Avatar className="h-32 w-32 border-4 border-white shadow-lg">
                            <AvatarImage src={patient.photoUrl} alt={`${patient.firstName} ${patient.lastName}`} />
                            <AvatarFallback className="bg-[#FF6B35] text-white text-3xl">
                                {getInitials(patient.firstName, patient.lastName)}
                            </AvatarFallback>
                        </Avatar>
                        <Badge className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-green-500 hover:bg-green-600 border-2 border-white">
                            Active
                        </Badge>
                    </div>

                    <div className="flex-1 space-y-4">
                        <div className="flex items-start justify-between">
                            <div>
                                <div className="flex items-center gap-3 flex-wrap">
                                    <h1 className="text-3xl font-bold text-[#1E3A5F]">
                                        {patient.firstName} {patient.lastName}
                                    </h1>
                                    <Badge variant="outline" className="text-muted-foreground">
                                        {patient.mrn}
                                    </Badge>
                                </div>
                                <p className="text-muted-foreground mt-1 flex items-center gap-2">
                                    <span>{calculateAge(new Date(patient.dateOfBirth))} years old</span>
                                    <span>•</span>
                                    <span className="capitalize">{patient.gender}</span>
                                    {patient.bloodType && (
                                        <>
                                            <span>•</span>
                                            <span>Blood Type: {patient.bloodType}</span>
                                        </>
                                    )}
                                    {patient.primaryLanguage && (
                                        <>
                                            <span>•</span>
                                            <span>{patient.primaryLanguage}</span>
                                        </>
                                    )}
                                </p>
                            </div>
                            <div className="flex gap-2">
                                <Button variant="outline" size="icon" onClick={onEdit}>
                                    <Edit className="h-4 w-4" />
                                </Button>
                                <Button variant="outline" size="icon">
                                    <MessageSquare className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon">
                                    <MoreHorizontal className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
                            <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/50 transition-colors">
                                <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                                    <Phone className="h-4 w-4" />
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-xs text-muted-foreground">Phone</span>
                                    <span className="text-sm font-medium">{formatPhoneNumber(patient.phone)}</span>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/50 transition-colors">
                                <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                                    <Mail className="h-4 w-4" />
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-xs text-muted-foreground">Email</span>
                                    <span className="text-sm font-medium truncate max-w-[150px]" title={patient.email}>
                                        {patient.email}
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/50 transition-colors">
                                <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                                    <MapPin className="h-4 w-4" />
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-xs text-muted-foreground">Address</span>
                                    <span className="text-sm font-medium truncate max-w-[150px]" title={patient.address}>
                                        {patient.address}
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/50 transition-colors">
                                <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                                    <Calendar className="h-4 w-4" />
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-xs text-muted-foreground">Date of Birth</span>
                                    <span className="text-sm font-medium">{formatDate(new Date(patient.dateOfBirth))}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
