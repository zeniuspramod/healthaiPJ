"use client"

import { useState } from "react"
import { Button } from "@healthai/ui"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { FlaskConical, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

interface LabOrderManagerProps {
    visitId: string
    patientId: string
    existingOrders: any[]
    onUpdate: () => void
}

export function LabOrderManager({ visitId, patientId, existingOrders, onUpdate }: LabOrderManagerProps) {
    const [selectedTests, setSelectedTests] = useState<any[]>([])
    const [testName, setTestName] = useState("")
    const [priority, setPriority] = useState("routine")
    const [notes, setNotes] = useState("")
    const [saving, setSaving] = useState(false)

    const addTest = () => {
        if (!testName) return
        setSelectedTests([...selectedTests, { id: "temp-" + Date.now(), name: testName }])
        setTestName("")
    }

    const removeTest = (index: number) => {
        const newTests = [...selectedTests]
        newTests.splice(index, 1)
        setSelectedTests(newTests)
    }

    const saveOrder = async () => {
        if (selectedTests.length === 0) return

        setSaving(true)
        try {
            const res = await fetch("/api/outpatient/labs", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    visitId,
                    patientId,
                    testIds: selectedTests,
                    priority,
                    clinicalNotes: notes
                })
            })

            if (!res.ok) throw new Error("Failed to create lab order")

            toast.success("Lab order created successfully")
            setSelectedTests([])
            setNotes("")
            onUpdate()
        } catch (error) {
            console.error(error)
            toast.error("Failed to save lab order")
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>New Lab Order</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex gap-4">
                        <div className="flex-1 space-y-2">
                            <Label>Test Name</Label>
                            <div className="flex gap-2">
                                <Input
                                    placeholder="e.g. CBC, Lipid Profile"
                                    value={testName}
                                    onChange={(e) => setTestName(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && addTest()}
                                />
                                <Button onClick={addTest} variant="secondary">Add</Button>
                            </div>
                        </div>
                        <div className="w-[200px] space-y-2">
                            <Label>Priority</Label>
                            <Select value={priority} onValueChange={setPriority}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="routine">Routine</SelectItem>
                                    <SelectItem value="urgent">Urgent</SelectItem>
                                    <SelectItem value="stat">STAT</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {selectedTests.length > 0 && (
                        <div className="flex flex-wrap gap-2 p-4 border rounded-md bg-muted/20">
                            {selectedTests.map((test, i) => (
                                <Badge key={i} variant="secondary" className="pl-2 pr-1 py-1 flex items-center gap-1">
                                    {test.name}
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-4 w-4 ml-1 hover:bg-transparent"
                                        onClick={() => removeTest(i)}
                                    >
                                        <Trash2 className="h-3 w-3" />
                                    </Button>
                                </Badge>
                            ))}
                        </div>
                    )}

                    <div className="space-y-2">
                        <Label>Clinical Notes</Label>
                        <Textarea
                            placeholder="Reason for test, clinical context..."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                        />
                    </div>

                    <div className="flex justify-end">
                        <Button onClick={saveOrder} disabled={saving || selectedTests.length === 0}>
                            {saving ? "Ordering..." : "Place Order"}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {existingOrders && existingOrders.length > 0 && (
                <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Lab Order History</h3>
                    {existingOrders.map((order) => (
                        <Card key={order.id}>
                            <CardHeader className="pb-2">
                                <div className="flex justify-between items-center">
                                    <div className="flex items-center gap-2">
                                        <FlaskConical className="h-5 w-5 text-primary" />
                                        <CardTitle className="text-base">
                                            {order.orderNumber}
                                        </CardTitle>
                                    </div>
                                    <Badge variant={order.priority === 'stat' ? 'destructive' : 'outline'}>
                                        {order.priority}
                                    </Badge>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-2">
                                    <div className="text-sm text-muted-foreground">
                                        Ordered on {new Date(order.orderDate).toLocaleDateString()}
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {order.results.map((result: any) => (
                                            <Badge key={result.id} variant="secondary">
                                                {result.testName}
                                            </Badge>
                                        ))}
                                    </div>
                                    {order.clinicalNotes && (
                                        <div className="text-sm bg-muted p-2 rounded mt-2">
                                            {order.clinicalNotes}
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}
