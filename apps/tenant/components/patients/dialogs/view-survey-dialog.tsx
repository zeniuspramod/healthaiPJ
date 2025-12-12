"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { formatDate } from "@/lib/utils/date-utils"
import { ClipboardList } from "lucide-react"

interface ViewSurveyDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    surveyResponse: any
}

export function ViewSurveyDialog({ open, onOpenChange, surveyResponse }: ViewSurveyDialogProps) {
    if (!surveyResponse) return null

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <ClipboardList className="h-5 w-5" />
                        {surveyResponse.survey?.title || "Survey Response"}
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Survey Info */}
                    <div className="flex items-center justify-between pb-3 border-b">
                        <div>
                            <p className="text-sm text-muted-foreground">Completed on</p>
                            <p className="font-medium">{formatDate(new Date(surveyResponse.completedAt))}</p>
                        </div>
                        <Badge variant={surveyResponse.status === 'completed' ? 'default' : 'secondary'}>
                            {surveyResponse.status}
                        </Badge>
                    </div>

                    {/* Survey Description */}
                    {surveyResponse.survey?.description && (
                        <div className="p-3 bg-slate-50 rounded-lg">
                            <p className="text-sm text-muted-foreground">{surveyResponse.survey.description}</p>
                        </div>
                    )}

                    {/* Questions and Answers */}
                    <div className="space-y-4">
                        <h3 className="font-semibold text-sm text-[#1E3A5F]">Responses</h3>
                        {surveyResponse.answers && surveyResponse.answers.length > 0 ? (
                            <div className="space-y-4">
                                {surveyResponse.answers.map((answer: any, index: number) => (
                                    <div key={answer.id} className="p-4 border rounded-lg bg-white">
                                        <div className="flex items-start gap-3">
                                            <div className="flex-shrink-0 w-6 h-6 rounded-full bg-[#FF6B35] text-white flex items-center justify-center text-xs font-semibold">
                                                {index + 1}
                                            </div>
                                            <div className="flex-1 space-y-2">
                                                <p className="font-medium text-[#1E3A5F]">
                                                    {answer.question?.questionText || "Question"}
                                                </p>
                                                <div className="pl-3 border-l-2 border-blue-200">
                                                    <p className="text-sm">{answer.answer}</p>
                                                </div>
                                                {answer.question?.questionType && (
                                                    <Badge variant="outline" className="text-xs">
                                                        {answer.question.questionType}
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground italic text-center py-4">
                                No detailed answers available.
                            </p>
                        )}
                    </div>

                    {/* Score if available */}
                    {surveyResponse.score !== undefined && surveyResponse.score !== null && (
                        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                            <div className="flex items-center justify-between">
                                <span className="font-semibold text-[#1E3A5F]">Total Score</span>
                                <span className="text-2xl font-bold text-blue-600">{surveyResponse.score}</span>
                            </div>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}
