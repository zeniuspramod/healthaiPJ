'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  Pill, 
  Calendar, 
  User, 
  Clock, 
  AlertTriangle,
  RefreshCw,
  Download
} from 'lucide-react'
import { formatDate } from '@/lib/utils/date-utils'

interface Prescription {
  id: string
  medicationName: string
  dosage: string
  frequency: string
  duration: string
  quantity: number
  refillsRemaining: number
  prescribedDate: Date
  expiryDate: Date
  prescriber: string
  pharmacy?: string
  status: 'active' | 'expired' | 'discontinued' | 'completed'
  instructions: string
  sideEffects?: string[]
  interactions?: string[]
  notes?: string
}

interface PrescriptionCardProps {
  prescription: Prescription
  onRequestRefill?: (prescriptionId: string) => void
  onDownload?: (prescriptionId: string) => void
}

const statusColors = {
  active: 'bg-green-100 text-green-800',
  expired: 'bg-red-100 text-red-800',
  discontinued: 'bg-gray-100 text-gray-800',
  completed: 'bg-blue-100 text-blue-800',
}

export default function PrescriptionCard({ 
  prescription, 
  onRequestRefill, 
  onDownload 
}: PrescriptionCardProps) {
  const isExpiringSoon = new Date(prescription.expiryDate) <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  const canRefill = prescription.status === 'active' && prescription.refillsRemaining > 0
  const isExpired = prescription.status === 'expired' || new Date(prescription.expiryDate) < new Date()

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <CardTitle className="text-lg text-[#1E3A5F] flex items-center">
              <Pill className="h-5 w-5 mr-2" />
              {prescription.medicationName}
            </CardTitle>
            <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
              <span className="font-medium">{prescription.dosage}</span>
              <span>{prescription.frequency}</span>
              <span>{prescription.duration}</span>
            </div>
          </div>
          <div className="flex flex-col gap-2 ml-4">
            <Badge className={statusColors[prescription.status]}>
              {prescription.status.charAt(0).toUpperCase() + prescription.status.slice(1)}
            </Badge>
            {isExpiringSoon && !isExpired && (
              <Badge className="bg-yellow-100 text-yellow-800">
                <AlertTriangle className="h-3 w-3 mr-1" />
                Expiring Soon
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Prescription Details */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <div className="flex items-center text-gray-600 mb-1">
              <User className="h-4 w-4 mr-2" />
              Prescribed by
            </div>
            <div className="font-medium">{prescription.prescriber}</div>
          </div>
          <div>
            <div className="flex items-center text-gray-600 mb-1">
              <Calendar className="h-4 w-4 mr-2" />
              Prescribed on
            </div>
            <div className="font-medium">{formatDate(prescription.prescribedDate)}</div>
          </div>
          <div>
            <div className="flex items-center text-gray-600 mb-1">
              <Clock className="h-4 w-4 mr-2" />
              Expires on
            </div>
            <div className={`font-medium ${isExpiringSoon ? 'text-red-600' : ''}`}>
              {formatDate(prescription.expiryDate)}
            </div>
          </div>
          <div>
            <div className="text-gray-600 mb-1">Refills Remaining</div>
            <div className={`font-medium ${prescription.refillsRemaining === 0 ? 'text-red-600' : ''}`}>
              {prescription.refillsRemaining} of {prescription.refillsRemaining + (prescription.status === 'completed' ? prescription.quantity : 0)}
            </div>
          </div>
        </div>

        {/* Pharmacy */}
        {prescription.pharmacy && (
          <div className="text-sm">
            <div className="text-gray-600 mb-1">Pharmacy</div>
            <div className="font-medium">{prescription.pharmacy}</div>
          </div>
        )}

        {/* Instructions */}
        <div>
          <div className="text-sm font-medium text-[#1E3A5F] mb-2">Instructions</div>
          <div className="text-sm text-gray-700 bg-blue-50 p-3 rounded-md">
            {prescription.instructions}
          </div>
        </div>

        {/* Side Effects */}
        {prescription.sideEffects && prescription.sideEffects.length > 0 && (
          <div>
            <div className="text-sm font-medium text-[#1E3A5F] mb-2">Possible Side Effects</div>
            <div className="flex flex-wrap gap-2">
              {prescription.sideEffects.map((effect, index) => (
                <Badge key={index} variant="outline" className="text-xs bg-yellow-50 text-yellow-700">
                  {effect}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Drug Interactions */}
        {prescription.interactions && prescription.interactions.length > 0 && (
          <div>
            <div className="text-sm font-medium text-[#1E3A5F] mb-2 flex items-center">
              <AlertTriangle className="h-4 w-4 mr-1 text-red-500" />
              Drug Interactions
            </div>
            <div className="flex flex-wrap gap-2">
              {prescription.interactions.map((interaction, index) => (
                <Badge key={index} variant="outline" className="text-xs bg-red-50 text-red-700">
                  {interaction}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Notes */}
        {prescription.notes && (
          <div>
            <div className="text-sm font-medium text-[#1E3A5F] mb-2">Additional Notes</div>
            <div className="text-sm text-gray-700 bg-gray-50 p-3 rounded-md">
              {prescription.notes}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-4 border-t">
          {canRefill && onRequestRefill && (
            <Button
              size="sm"
              onClick={() => onRequestRefill(prescription.id)}
              className="bg-[#10B981] hover:bg-[#059669] text-white"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Request Refill
            </Button>
          )}
          {onDownload && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onDownload(prescription.id)}
              className="text-[#1E3A5F] border-[#1E3A5F] hover:bg-[#1E3A5F] hover:text-white"
            >
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          )}
          {prescription.refillsRemaining === 0 && prescription.status === 'active' && (
            <div className="text-sm text-red-600 flex items-center">
              <AlertTriangle className="h-4 w-4 mr-1" />
              No refills remaining - Contact your doctor
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}