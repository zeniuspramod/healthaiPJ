'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { 
  FileText, 
  Calendar, 
  User, 
  ChevronDown, 
  ChevronRight, 
  Download,
  Eye
} from 'lucide-react'
import { formatDate } from '@/lib/utils/date-utils'
import { useState } from 'react'

interface MedicalRecord {
  id: string
  date: Date
  type: 'visit' | 'lab' | 'imaging' | 'procedure' | 'discharge'
  title: string
  provider: string
  department: string
  diagnosis?: string[]
  symptoms?: string[]
  treatment?: string
  medications?: string[]
  notes?: string
  attachments?: {
    id: string
    name: string
    type: string
    size: string
  }[]
  status: 'final' | 'preliminary' | 'amended'
}

interface RecordCardProps {
  record: MedicalRecord
  onView?: (recordId: string) => void
  onDownload?: (recordId: string) => void
}

const typeColors = {
  visit: 'bg-blue-100 text-blue-800',
  lab: 'bg-green-100 text-green-800',
  imaging: 'bg-purple-100 text-purple-800',
  procedure: 'bg-orange-100 text-orange-800',
  discharge: 'bg-gray-100 text-gray-800',
}

const statusColors = {
  final: 'bg-green-100 text-green-800',
  preliminary: 'bg-yellow-100 text-yellow-800',
  amended: 'bg-blue-100 text-blue-800',
}

export default function RecordCard({ record, onView, onDownload }: RecordCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <Card className="hover:shadow-md transition-shadow">
      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <CardHeader className="pb-3">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="p-0 h-auto justify-start">
                  <div className="flex items-center">
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 mr-2" />
                    ) : (
                      <ChevronRight className="h-4 w-4 mr-2" />
                    )}
                    <CardTitle className="text-lg text-[#1E3A5F] text-left">
                      {record.title}
                    </CardTitle>
                  </div>
                </Button>
              </CollapsibleTrigger>
              <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                <div className="flex items-center">
                  <Calendar className="h-4 w-4 mr-1" />
                  {formatDate(record.date)}
                </div>
                <div className="flex items-center">
                  <User className="h-4 w-4 mr-1" />
                  {record.provider}
                </div>
                <span>{record.department}</span>
              </div>
            </div>
            <div className="flex gap-2 ml-4">
              <Badge className={typeColors[record.type]}>
                {record.type.charAt(0).toUpperCase() + record.type.slice(1)}
              </Badge>
              <Badge className={statusColors[record.status]}>
                {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CollapsibleContent>
          <CardContent className="space-y-4">
            {/* Diagnosis */}
            {record.diagnosis && record.diagnosis.length > 0 && (
              <div>
                <h4 className="font-medium text-[#1E3A5F] mb-2">Diagnosis</h4>
                <div className="flex flex-wrap gap-2">
                  {record.diagnosis.map((diagnosis, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {diagnosis}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Symptoms */}
            {record.symptoms && record.symptoms.length > 0 && (
              <div>
                <h4 className="font-medium text-[#1E3A5F] mb-2">Symptoms</h4>
                <div className="flex flex-wrap gap-2">
                  {record.symptoms.map((symptom, index) => (
                    <Badge key={index} variant="outline" className="text-xs bg-red-50 text-red-700">
                      {symptom}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Treatment */}
            {record.treatment && (
              <div>
                <h4 className="font-medium text-[#1E3A5F] mb-2">Treatment</h4>
                <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-md">
                  {record.treatment}
                </p>
              </div>
            )}

            {/* Medications */}
            {record.medications && record.medications.length > 0 && (
              <div>
                <h4 className="font-medium text-[#1E3A5F] mb-2">Medications</h4>
                <div className="space-y-1">
                  {record.medications.map((medication, index) => (
                    <div key={index} className="text-sm text-gray-700 bg-blue-50 p-2 rounded">
                      {medication}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Notes */}
            {record.notes && (
              <div>
                <h4 className="font-medium text-[#1E3A5F] mb-2">Notes</h4>
                <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-md">
                  {record.notes}
                </p>
              </div>
            )}

            {/* Attachments */}
            {record.attachments && record.attachments.length > 0 && (
              <div>
                <h4 className="font-medium text-[#1E3A5F] mb-2">Attachments</h4>
                <div className="space-y-2">
                  {record.attachments.map((attachment) => (
                    <div
                      key={attachment.id}
                      className="flex items-center justify-between p-2 bg-gray-50 rounded-md"
                    >
                      <div className="flex items-center">
                        <FileText className="h-4 w-4 mr-2 text-gray-500" />
                        <div>
                          <div className="text-sm font-medium">{attachment.name}</div>
                          <div className="text-xs text-gray-500">
                            {attachment.type} • {attachment.size}
                          </div>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onDownload?.(attachment.id)}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-2 pt-4 border-t">
              {onView && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onView(record.id)}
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
                  onClick={() => onDownload(record.id)}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
              )}
            </div>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  )
}