import { Metadata } from "next"
import { WardManager } from "@/components/clinical/ward-manager"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export const metadata: Metadata = {
    title: "Inpatient Management",
    description: "Manage wards, beds, and admissions",
}

export default function InpatientPage() {
    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">Inpatient Management</h2>
            </div>
            <Tabs defaultValue="wards" className="space-y-4">
                <TabsList>
                    <TabsTrigger value="wards">Wards & Beds</TabsTrigger>
                    <TabsTrigger value="admissions">Admissions</TabsTrigger>
                </TabsList>
                <TabsContent value="wards" className="space-y-4">
                    <WardManager />
                </TabsContent>
                <TabsContent value="admissions" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Admissions</CardTitle>
                            <CardDescription>
                                View and manage patient admissions.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="text-sm text-muted-foreground">
                                Admissions list will be implemented here.
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}
