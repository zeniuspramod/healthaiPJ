import { Metadata } from "next"
import { TriageQueue } from "@/components/clinical/triage-queue"
import { AssessmentForm } from "@/components/clinical/assessment-form"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export const metadata: Metadata = {
    title: "Triage Dashboard",
    description: "Manage patient triage and assessments",
}

export default function TriagePage() {
    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">Triage Dashboard</h2>
            </div>
            <Tabs defaultValue="queue" className="space-y-4">
                <TabsList>
                    <TabsTrigger value="queue">Queue</TabsTrigger>
                    <TabsTrigger value="assessment">New Assessment</TabsTrigger>
                </TabsList>
                <TabsContent value="queue" className="space-y-4">
                    <TriageQueue />
                </TabsContent>
                <TabsContent value="assessment" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>New Triage Assessment</CardTitle>
                            <CardDescription>
                                Record patient vitals and initial assessment.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <AssessmentForm />
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}
