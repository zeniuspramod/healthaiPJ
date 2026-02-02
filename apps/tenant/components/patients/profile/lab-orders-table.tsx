"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { FileText, Plus } from "lucide-react"
import { formatDateTime } from "@/lib/utils/date-utils"
import { LabOrder } from "@/lib/types"
import { LabOrderDetailsDialog } from "./lab-order-details-dialog"

interface LabOrdersTableProps {
  labOrders: LabOrder[]
  patientId: string
}

export function LabOrdersTable({ labOrders, patientId }: LabOrdersTableProps) {
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const handleViewOrder = (orderId: string) => {
    setSelectedOrderId(orderId)
    setIsDialogOpen(true)
  }
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base font-medium">Lab Orders</CardTitle>
        <Button variant="outline" size="sm">
          <Plus className="h-4 w-4 mr-2" />
          New Order
        </Button>
      </CardHeader>
      <CardContent>
        {labOrders && labOrders.length > 0 ? (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order Date</TableHead>
                  <TableHead>Order #</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {labOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>{formatDateTime(new Date(order.orderDate))}</TableCell>
                    <TableCell>{order.orderNumber}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {order.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={order.priority === "urgent" ? "destructive" : "secondary"} className="capitalize">
                        {order.priority}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => handleViewOrder(order.id)}>
                        <FileText className="h-4 w-4 mr-2" />
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-3 opacity-20" />
            <p>No lab orders found.</p>
          </div>
        )}

        {/* Lab Order Details Dialog */}
        {selectedOrderId && (
          <LabOrderDetailsDialog orderId={selectedOrderId} open={isDialogOpen} onOpenChange={setIsDialogOpen} />
        )}
      </CardContent>
    </Card>
  )
}
