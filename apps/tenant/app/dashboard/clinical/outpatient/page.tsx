import { Metadata } from "next"
import { OutpatientQueue } from "@/components/clinical/outpatient-queue"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export const metadata: Metadata = {
    title: "Outpatient Management",
    description: "Manage outpatient visits and queues",
}

export default function OutpatientPage() {
    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">Outpatient Management</h2>
            </div>
            <Tabs defaultValue="queue" className="space-y-4">
                <TabsList>
                    <TabsTrigger value="queue">Queue</TabsTrigger>
                    <TabsTrigger value="visits">All Visits</TabsTrigger>
                </TabsList>
                <TabsContent value="queue" className="space-y-4">
                    <OutpatientQueue />
                </TabsContent>
                <TabsContent value="visits" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Visit History</CardTitle>
                            <CardDescription>
                                View all outpatient visits.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="text-sm text-muted-foreground">
                                Visit history will be implemented here.
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}
