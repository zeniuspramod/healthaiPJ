"use client"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { ExternalLink, FileText } from "lucide-react"
import { formatDateTime } from "@/lib/utils/date-utils"
import { LabResult } from "@/lib/types"

interface LabResultsTableProps {
  labResults: LabResult[]
  patientId: string
}

export function LabResultsTable({ labResults, patientId }: LabResultsTableProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base font-medium">Lab Results</CardTitle>
      </CardHeader>
      <CardContent>
        {labResults && labResults.length > 0 ? (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Result Date</TableHead>
                  <TableHead>Test Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Critical Values</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {labResults.map((result) => (
                  <TableRow key={result.id}>
                    <TableCell>{formatDateTime(new Date(result.resultDate))}</TableCell>
                    <TableCell className="font-medium">{result.testName}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {result.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {result.criticalValues ? (
                        <Badge variant="destructive">Critical</Badge>
                      ) : (
                        <span className="text-sm text-muted-foreground">None</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm">
                        <FileText className="h-4 w-4 mr-2" />
                        Details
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
            <p>No lab results found.</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
