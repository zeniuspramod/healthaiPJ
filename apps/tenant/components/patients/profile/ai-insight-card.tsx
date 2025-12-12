import { Patient } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Sparkles, AlertTriangle, TrendingUp, CheckCircle, Brain } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { formatDate } from "@/lib/utils/date-utils"

interface AIInsightCardProps {
    patient: Patient
}

export function AIInsightCard({ patient }: AIInsightCardProps) {
    const insights = patient.aiInsights || []

    if (insights.length === 0) {
        return (
            <Card className="bg-gradient-to-br from-purple-50 to-white border-purple-100">
                <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2 text-purple-900">
                        <Sparkles className="h-4 w-4 text-purple-600" />
                        AI Insights
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col items-center justify-center py-6 text-center text-purple-400">
                        <Brain className="h-8 w-8 mb-2 opacity-50" />
                        <p className="text-sm">No AI insights generated yet.</p>
                    </div>
                </CardContent>
            </Card>
        )
    }

    const getIcon = (type: string) => {
        switch (type) {
            case "risk": return <AlertTriangle className="h-4 w-4 text-red-500" />
            case "care-gap": return <AlertTriangle className="h-4 w-4 text-orange-500" />
            case "prediction": return <TrendingUp className="h-4 w-4 text-blue-500" />
            case "social-barrier": return <AlertTriangle className="h-4 w-4 text-yellow-500" />
            default: return <CheckCircle className="h-4 w-4 text-green-500" />
        }
    }

    const getBgColor = (type: string) => {
        switch (type) {
            case "risk": return "bg-red-50 border-red-100"
            case "care-gap": return "bg-orange-50 border-orange-100"
            case "prediction": return "bg-blue-50 border-blue-100"
            case "social-barrier": return "bg-yellow-50 border-yellow-100"
            default: return "bg-green-50 border-green-100"
        }
    }

    return (
        <Card className="bg-gradient-to-br from-purple-50 to-white border-purple-100">
            <CardHeader>
                <CardTitle className="text-base flex items-center gap-2 text-purple-900">
                    <Sparkles className="h-4 w-4 text-purple-600" />
                    AI Insights
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
                {insights.map((insight) => (
                    <div
                        key={insight.id}
                        className={`p-3 rounded-lg border ${getBgColor(insight.type)} transition-all hover:shadow-sm`}
                    >
                        <div className="flex items-start justify-between mb-1">
                            <div className="flex items-center gap-2">
                                {getIcon(insight.type)}
                                <span className="font-medium text-sm capitalize">{insight.type.replace("-", " ")}</span>
                            </div>
                            {insight.confidenceScore && (
                                <Badge variant="secondary" className="text-xs bg-white/50">
                                    {Math.round(insight.confidenceScore * 100)}% confidence
                                </Badge>
                            )}
                        </div>
                        <h4 className="font-semibold text-sm mb-1">{insight.title}</h4>
                        <p className="text-xs text-muted-foreground line-clamp-2">{insight.description}</p>
                        <div className="mt-2 text-[10px] text-muted-foreground text-right">
                            Generated {formatDate(new Date(insight.generatedAt))}
                        </div>
                    </div>
                ))}
            </CardContent>
        </Card>
    )
}
