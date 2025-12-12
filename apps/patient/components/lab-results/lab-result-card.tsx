'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { 
  TestTube, 
  Calendar, 
  User, 
  TrendingUp, 
  TrendingDown, 
  Minus,
  AlertTriangle,
  CheckCircle,
  Download,
  Eye
} from 'lucide-react'
import { formatDate } from '@/lib/utils/date-utils'

interface LabResult {
  id: string
  testName: string
  category: string
  orderedDate: Date
  collectedDate: Date
  resultDate: Date
  orderedBy: string
  status: 'pending' | 'completed' | 'abnormal' | 'critical'
  results: {
    name: string
    value: string | number
    unit?: string
    referenceRange: string
    status: 'normal' | 'high' | 'low' | 'critical'
    trend?: 'up' | 'down' | 'stable'
  }[]
  notes?: string
  interpretation?: string
}

interface LabResultCardProps {
  labResult: LabResult
  onView?: (resultId: string) => void
  onDownload?: (resultId: string) => void
}

const statusColors = {
  pending: 'bg-yellow-100 text-yellow-800',
  completed: 'bg-green-100 text-green-800',
  abnormal: 'bg-orange-100 text-orange-800',
  critical: 'bg-red-100 text-red-800',
}

const resultStatusColors = {
  normal: 'text-green-600',
  high: 'text-orange-600',
  low: 'text-blue-600',
  critical: 'text-red-600',
}

const resultStatusIcons = {
  normal: CheckCircle,
  high: TrendingUp,
  low: TrendingDown,
  critical: AlertTriangle,
}

const trendIcons = {
  up: TrendingUp,
  down: TrendingDown,
  stable: Minus,
}

export default function LabResultCard({ 
  labResult, 
  onView, 
  onDownload 
}: LabResultCardProps) {
  const hasAbnormalResults = labResult.results.some(result => 
    result.status === 'high' || result.status === 'low' || result.status === 'critical'
  )

  const criticalResults = labResult.results.filter(result => result.status === 'critical')

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <CardTitle className="text-lg text-[#1E3A5F] flex items-center">
              <TestTube className="h-5 w-5 mr-2" />
              {labResult.testName}
            </CardTitle>
            <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
              <div className="flex items-center">
                <Calendar className="h-4 w-4 mr-1" />
                Collected: {formatDate(labResult.collectedDate)}
              </div>
              <div className="flex items-center">
                <User className="h-4 w-4 mr-1" />
                {labResult.orderedBy}
              </div>
            </div>
            <div className="text-sm text-gray-500 mt-1">
              Category: {labResult.category}
            </div>
          </div>
          <div className="flex flex-col gap-2 ml-4">
            <Badge className={statusColors[labResult.status]}>
              {labResult.status.charAt(0).toUpperCase() + labResult.status.slice(1)}
            </Badge>
            {hasAbnormalResults && (
              <Badge className="bg-orange-100 text-orange-800">
                <AlertTriangle className="h-3 w-3 mr-1" />
                Abnormal Values
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Critical Results Alert */}
        {criticalResults.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3">
            <div className="flex items-center text-red-800 font-medium mb-2">
              <AlertTriangle className="h-4 w-4 mr-2" />
              Critical Results Require Immediate Attention
            </div>
            <div className="text-sm text-red-700">
              Please contact your healthcare provider immediately regarding these results.
            </div>
          </div>
        )}

        {/* Test Results */}
        {labResult.status !== 'pending' && (
          <div>
            <div className="text-sm font-medium text-[#1E3A5F] mb-3">Test Results</div>
            <div className="space-y-3">
              {labResult.results.map((result, index) => {
                const StatusIcon = resultStatusIcons[result.status]
                const TrendIcon = result.trend ? trendIcons[result.trend] : null
                
                return (
                  <div key={index} className="border rounded-md p-3 bg-gray-50">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1">
                        <div className="font-medium text-gray-900">{result.name}</div>
                        <div className="text-sm text-gray-600">
                          Reference Range: {result.referenceRange}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`text-lg font-bold ${resultStatusColors[result.status]}`}>
                          {result.value} {result.unit}
                        </div>
                        <div className="flex items-center justify-end gap-1 mt-1">
                          <StatusIcon className={`h-4 w-4 ${resultStatusColors[result.status]}`} />
                          {TrendIcon && (
                            <TrendIcon className="h-4 w-4 text-gray-500" />
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {/* Visual indicator for normal/abnormal */}
                    <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                      <div 
                        className={`h-2 rounded-full ${
                          result.status === 'normal' ? 'bg-green-500' :
                          result.status === 'high' ? 'bg-orange-500' :
                          result.status === 'low' ? 'bg-blue-500' :
                          'bg-red-500'
                        }`}
                        style={{ 
                          width: result.status === 'normal' ? '100%' : 
                                 result.status === 'critical' ? '100%' : '75%' 
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Pending Status */}
        {labResult.status === 'pending' && (
          <div className="text-center py-8">
            <TestTube className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <div className="text-gray-600">
              <div className="font-medium">Results Pending</div>
              <div className="text-sm mt-1">
                Your test results are being processed and will be available soon.
              </div>
            </div>
          </div>
        )}

        {/* Interpretation */}
        {labResult.interpretation && (
          <div>
            <div className="text-sm font-medium text-[#1E3A5F] mb-2">Clinical Interpretation</div>
            <div className="text-sm text-gray-700 bg-blue-50 p-3 rounded-md">
              {labResult.interpretation}
            </div>
          </div>
        )}

        {/* Notes */}
        {labResult.notes && (
          <div>
            <div className="text-sm font-medium text-[#1E3A5F] mb-2">Additional Notes</div>
            <div className="text-sm text-gray-700 bg-gray-50 p-3 rounded-md">
              {labResult.notes}
            </div>
          </div>
        )}

        {/* Timeline */}
        <div className="text-xs text-gray-500 space-y-1">
          <div>Ordered: {formatDate(labResult.orderedDate)}</div>
          <div>Collected: {formatDate(labResult.collectedDate)}</div>
          {labResult.status !== 'pending' && (
            <div>Results Available: {formatDate(labResult.resultDate)}</div>
          )}
        </div>

        {/* Actions */}
        {labResult.status !== 'pending' && (
          <div className="flex gap-2 pt-4 border-t">
            {onView && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onView(labResult.id)}
                className="text-[#1E3A5F] border-[#1E3A5F] hover:bg-[#1E3A5F] hover:text-white"
              >
                <Eye className="h-4 w-4 mr-2" />
                View Details
              </Button>
            )}
            {onDownload && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onDownload(labResult.id)}
              >
                <Download className="h-4 w-4 mr-2" />
                Download Report
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}