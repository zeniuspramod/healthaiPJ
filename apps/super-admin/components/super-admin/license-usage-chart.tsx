"use client"

import { Card } from "@/components/ui"
import { Badge } from "@/components/ui"
import { TrendingUp, Users, Package } from "lucide-react"

interface LicenseUsage {
  licenseTypeKey: string
  licenseTypeName: string
  tenantCount: number
  totalQuantity: number | null
  usedQuantity: number | null
}

interface LicenseUsageChartProps {
  usage: LicenseUsage[]
}

export function LicenseUsageChart({ usage }: LicenseUsageChartProps) {
  const getUsagePercentage = (used: number | null, total: number | null) => {
    if (!used || !total) return 0
    return Math.round((used / total) * 100)
  }

  const getUsageColor = (percentage: number) => {
    if (percentage >= 90) return "text-red-600"
    if (percentage >= 70) return "text-yellow-600"
    return "text-green-600"
  }

  const getBarColor = (percentage: number) => {
    if (percentage >= 90) return "bg-red-500"
    if (percentage >= 70) return "bg-yellow-500"
    return "bg-green-500"
  }

  // Sort by usage percentage (highest first)
  const sortedUsage = [...usage].sort((a, b) => {
    const aPercent = getUsagePercentage(a.usedQuantity, a.totalQuantity)
    const bPercent = getUsagePercentage(b.usedQuantity, b.totalQuantity)
    return bPercent - aPercent
  })

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <div className="flex items-center gap-3">
            <div className="bg-blue-500 p-2 rounded-lg">
              <Package className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-blue-700 font-medium">Total License Types</p>
              <p className="text-2xl font-bold text-blue-900">{usage.length}</p>
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
          <div className="flex items-center gap-3">
            <div className="bg-purple-500 p-2 rounded-lg">
              <Users className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-purple-700 font-medium">Total Assignments</p>
              <p className="text-2xl font-bold text-purple-900">
                {usage.reduce((sum, u) => sum + u.tenantCount, 0)}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <div className="flex items-center gap-3">
            <div className="bg-green-500 p-2 rounded-lg">
              <TrendingUp className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-green-700 font-medium">Avg. Utilization</p>
              <p className="text-2xl font-bold text-green-900">
                {Math.round(
                  usage
                    .filter((u) => u.totalQuantity)
                    .reduce((sum, u) => sum + getUsagePercentage(u.usedQuantity, u.totalQuantity), 0) /
                    usage.filter((u) => u.totalQuantity).length || 0
                )}%
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[#1E3A5F]">License Utilization</h3>
        {sortedUsage.map((item) => {
          const percentage = getUsagePercentage(item.usedQuantity, item.totalQuantity)
          const hasQuantity = item.totalQuantity !== null

          return (
            <div key={item.licenseTypeKey} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-[#1E3A5F]">
                    {item.licenseTypeName}
                  </span>
                  <Badge variant="outline" className="text-xs">
                    {item.tenantCount} tenant{item.tenantCount !== 1 ? 's' : ''}
                  </Badge>
                </div>
                {hasQuantity ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      {item.usedQuantity} / {item.totalQuantity}
                    </span>
                    <span className={`text-sm font-semibold ${getUsageColor(percentage)}`}>
                      {percentage}%
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground">Boolean</span>
                )}
              </div>
              {hasQuantity && (
                <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full transition-all ${getBarColor(percentage)}`}
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

