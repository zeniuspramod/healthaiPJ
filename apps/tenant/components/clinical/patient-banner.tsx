import { Avatar, AvatarFallback, AvatarImage } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Card, CardContent } from "@healthai/ui"
import { Separator } from "@healthai/ui"
import { User } from "lucide-react"

interface PatientBannerProps {
    patient: any
}

export function PatientBanner({ patient }: PatientBannerProps) {
    if (!patient) return null

    const age = new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear()

    return (
        <Card className="bg-muted/40">
            <CardContent className="p-4">
                <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Avatar className="h-16 w-16 border-2 border-primary/10">
                            <AvatarImage src={patient.avatar} />
                            <AvatarFallback><User className="h-8 w-8" /></AvatarFallback>
                        </Avatar>
                        <div>
                            <h2 className="text-xl font-bold">{patient.firstName} {patient.lastName}</h2>
                            <div className="flex flex-wrap gap-2 text-sm text-muted-foreground mt-1">
                                <span className="font-medium text-foreground">MRN: {patient.mrn}</span>
                                <span>•</span>
                                <span>{patient.gender}</span>
                                <span>•</span>
                                <span>{age} years</span>
                                <span>•</span>
                                <span>{new Date(patient.dateOfBirth).toLocaleDateString()}</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col gap-2 min-w-[200px]">
                        <div className="flex gap-2 items-center text-sm">
                            <span className="font-semibold w-20">Allergies:</span>
                            <div className="flex flex-wrap gap-1">
                                {patient.allergies && patient.allergies.length > 0 ? (
                                    patient.allergies.map((allergy: string, i: number) => (
                                        <Badge key={i} variant="destructive" className="text-xs">{allergy}</Badge>
                                    ))
                                ) : (
                                    <span className="text-muted-foreground">None</span>
                                )}
                            </div>
                        </div>
                        <div className="flex gap-2 items-center text-sm">
                            <span className="font-semibold w-20">Conditions:</span>
                            <div className="flex flex-wrap gap-1">
                                {patient.chronicConditions && patient.chronicConditions.length > 0 ? (
                                    patient.chronicConditions.map((condition: string, i: number) => (
                                        <Badge key={i} variant="outline" className="text-xs">{condition}</Badge>
                                    ))
                                ) : (
                                    <span className="text-muted-foreground">None</span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
