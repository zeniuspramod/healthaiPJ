"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ClipboardList, CheckCircle2, Eye } from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"
import { ViewSurveyDialog } from "@/components/patients/dialogs/view-survey-dialog"

interface OutcomesListProps {
    surveyResponses: any[]
}

export function OutcomesList({ surveyResponses }: OutcomesListProps) {
    const [selectedSurvey, setSelectedSurvey] = useState<any>(null)
    const [showViewDialog, setShowViewDialog] = useState(false)

    const handleViewDetails = (response: any) => {
        setSelectedSurvey(response)
        setShowViewDialog(true)
    }

    if (!surveyResponses || surveyResponses.length === 0) {
        return (
            <Card>
                <CardContent className="py-12 text-center">
                    <ClipboardList className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No outcomes recorded</p>
                </CardContent>
            </Card>
        )
    }

    return (
        <>
            <div className="space-y-4">
                {surveyResponses.map((response: any) => (
                    <Card key={response.id}>
                        <CardHeader className="pb-2">
                            <div className="flex items-start justify-between">
                                <CardTitle className="text-base text-[#1E3A5F]">
                                    {response.survey?.title || "Survey Response"}
                                </CardTitle>
                                <Badge variant={response.status === 'completed' ? 'default' : 'secondary'}>
                                    {response.status}
                                </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                                Completed on {formatDate(new Date(response.completedAt))}
                            </p>
                        </CardHeader>
                        <CardContent>
                            {response.answers && response.answers.length > 0 ? (
                                <div className="space-y-2 mt-2">
                                    <p className="text-sm text-muted-foreground">
                                        {response.answers.length} question{response.answers.length !== 1 ? 's' : ''} answered
                                    </p>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleViewDetails(response)}
                                        className="w-full"
                                    >
                                        <Eye className="h-4 w-4 mr-2" />
                                        View Details
                                    </Button>
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground italic">No detailed answers available.</p>
                            )}
                        </CardContent>
                    </Card>
                ))}
            </div>

            <ViewSurveyDialog
                open={showViewDialog}
                onOpenChange={setShowViewDialog}
                surveyResponse={selectedSurvey}
            />
        </>
    )
}
