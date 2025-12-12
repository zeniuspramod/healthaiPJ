"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FileText, Download, Upload, Plus, LineChart as ChartIcon, List } from "lucide-react"
import { formatDateTime } from "@/lib/utils/date-utils"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { LabResultsChart } from "@/components/patients/charts/lab-results-chart"

interface LabResult {
    id: string
    resultDate: Date | string
    testName: string
    status: string
    resultItems: any[]
}

interface LabOrder {
    id: string
    orderDate: Date | string
    status: string
    doctor?: {
        firstName: string
        lastName: string
    }
    results: LabResult[]
}

interface LabResultsListProps {
    labOrders: LabOrder[]
}

export function LabResultsList({ labOrders }: LabResultsListProps) {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-base font-medium">Lab Results</CardTitle>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm">
                        <Upload className="h-4 w-4 mr-2" />
                        Upload Result
                    </Button>
                    <Button variant="outline" size="sm">
                        <Plus className="h-4 w-4 mr-2" />
                        Order Lab
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <Tabs defaultValue="list" className="w-full">
                    <TabsList className="grid w-full grid-cols-2 mb-4">
                        <TabsTrigger value="list">
                            <List className="h-4 w-4 mr-2" />
                            List View
                        </TabsTrigger>
                        <TabsTrigger value="trends">
                            <ChartIcon className="h-4 w-4 mr-2" />
                            Trends Analysis
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="list" className="space-y-4">
                        {labOrders.length > 0 ? (
                            <div className="space-y-4">
                                {labOrders.map((order) => (
                                    <div key={order.id} className="flex items-center justify-between p-4 border rounded-lg bg-slate-50">
                                        <div className="flex items-start gap-4">
                                            <div className="p-2 bg-white rounded-full border">
                                                <FileText className="h-5 w-5 text-blue-500" />
                                            </div>
                                            <div>
                                                <div className="font-medium">
                                                    {order.results && order.results.length > 0
                                                        ? order.results.map(r => r.testName).join(", ")
                                                        : "Lab Order #" + order.id.substring(0, 8)}
                                                </div>
                                                <div className="text-sm text-muted-foreground">
                                                    Ordered on {formatDateTime(new Date(order.orderDate))}
                                                    {order.doctor ? ` by Dr. ${order.doctor.firstName} ${order.doctor.lastName}` : ''}
                                                </div>
                                                <div className="flex gap-2 mt-2">
                                                    <Badge variant={order.status === 'completed' ? 'default' : 'secondary'}>
                                                        {order.status}
                                                    </Badge>
                                                    {order.results && order.results.length > 0 && (
                                                        <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">
                                                            {order.results.length} Result{order.results.length !== 1 ? 's' : ''}
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            <Button variant="ghost" size="icon" onClick={() => window.open(`/dashboard/lab-results/${order.id}`, '_blank')}>
                                                <FileText className="h-4 w-4" />
                                                <span className="sr-only">View</span>
                                            </Button>
                                            <Button variant="ghost" size="icon" onClick={() => alert("Downloading result...")}>
                                                <Download className="h-4 w-4" />
                                                <span className="sr-only">Download</span>
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-8 text-muted-foreground">
                                <FileText className="h-12 w-12 mx-auto mb-3 opacity-20" />
                                <p>No lab orders found</p>
                            </div>
                        )}
                    </TabsContent>

                    <TabsContent value="trends">
                        <LabResultsChart labOrders={labOrders} />
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    )
}
