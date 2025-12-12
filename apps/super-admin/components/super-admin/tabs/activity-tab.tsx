"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui"

interface ActivityTabProps {
  tenantId: string
}

export function ActivityTab({ tenantId }: ActivityTabProps) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-[#1E3A5F]">Recent Activity</CardTitle>
          <CardDescription>Audit logs and activity history for this tenant</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-8">
            Activity tracking coming soon
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
