'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/auth-context'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { 
  Activity, 
  Search,
  Filter,
  Calendar,
  User,
  Download,
  Eye,
  AlertTriangle,
  CheckCircle,
  Clock
} from 'lucide-react'
import { PatientMedicalRecordsService } from '@/lib/services/patient-medical-records-service'
import type { LabOrder } from '@/lib/types'

export default function LabResultsPage() {
  const { user } = useAuth()
  const [labResults, setLabResults] = useState<LabOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filteredResults, setFilteredResults] = useState<LabOrder[]>([])

  useEffect(() => {
    if (user?.patientId && user?.tenantId) {
      loadLabResults()
    }
  }, [user])

  useEffect(() => {
    // Filter results based on search term
    if (searchTerm.trim() === '') {
      setFilteredResults(labResults)
    } else {
      const filtered = labResults.filter(result =>
        result.testName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        result.testCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (result.result && result.result.toLowerCase().includes(searchTerm.toLowerCase())) ||
        `${result.doctor?.firstName} ${result.doctor?.lastName}`.toLowerCase().includes(searchTerm.toLowerCase())
      )
      setFilteredResults(filtered)
    }
  }, [searchTerm, labResults])

  const loadLabResults = async () => {
    if (!user?.patientId || !user?.tenantId) return

    try {
      setLoading(true)
      const results = await PatientMedicalRecordsService.getMyLabResults(
        user.patientId,
        user.tenantId,
        { limit: 100 }
      )
      setLabResults(results)
      setFilteredResults(results)
    } catch (error) {
      console.error('Failed to load lab results:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'default'
      case 'in-progress':
        return 'secondary'
      case 'sample-collected':
        return 'outline'
      case 'cancelled':
        return 'destructive'
      default:
        return 'secondary'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4" />
      case 'in-progress':
        return <Clock className="h-4 w-4" />
      case 'sample-collected':
        return <Activity className="h-4 w-4" />
      case 'cancelled':
        return <AlertTriangle className="h-4 w-4" />
      default:
        return <Clock className="h-4 w-4" />
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'stat':
        return 'destructive'
      case 'urgent':
        return 'secondary'
      case 'routine':
        return 'outline'
      default:
        return 'outline'
    }
  }

  const LabResultCard = ({ labOrder }: { labOrder: LabOrder }) => (
    <Card className="mb-4">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              {labOrder.testName}
            </CardTitle>
            <CardDescription className="flex items-center gap-4 mt-1">
              <div className="flex items-center gap-1">
                <User className="h-4 w-4" />
                Dr. {labOrder.doctor?.firstName} {labOrder.doctor?.lastName}
              </div>
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                Ordered {formatDate(labOrder.orderDate)}
              </div>
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 items-end">
            <Badge variant={getStatusColor(labOrder.status)} className="flex items-center gap-1">
              {getStatusIcon(labOrder.status)}
              {labOrder.status}
            </Badge>
            <Badge variant={getPriorityColor(labOrder.priority)}>
              {labOrder.priority}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold mb-2">Test Information</h4>
              <div className="space-y-1 text-sm">
                <p><strong>Test Code:</strong> {labOrder.testCode}</p>
                <p><strong>Order Date:</strong> {formatDate(labOrder.orderDate)}</p>
                {labOrder.sampleCollectionDate && (
                  <p><strong>Sample Collected:</strong> {formatDate(labOrder.sampleCollectionDate)}</p>
                )}
                {labOrder.resultDate && (
                  <p><strong>Result Date:</strong> {formatDate(labOrder.resultDate)}</p>
                )}
              </div>
            </div>

            {labOrder.result && (
              <div>
                <h4 className="font-semibold mb-2">Results</h4>
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-sm whitespace-pre-wrap">{labOrder.result}</p>
                </div>
              </div>
            )}
          </div>

          {labOrder.notes && (
            <div>
              <h4 className="font-semibold mb-2">Clinical Notes</h4>
              <p className="text-sm text-muted-foreground">{labOrder.notes}</p>
            </div>
          )}

          {labOrder.status === 'completed' && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                <Eye className="h-4 w-4 mr-2" />
                View Full Report
              </Button>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Download PDF
              </Button>
            </div>
          )}

          {labOrder.status === 'ordered' && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-start gap-2">
                <Clock className="h-4 w-4 text-blue-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-blue-900">Test Ordered</p>
                  <p className="text-xs text-blue-700">
                    Please visit the lab for sample collection. Results will be available here once completed.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Activity className="h-8 w-8 text-primary mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">Loading your lab results...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Lab Results</h1>
              <p className="text-muted-foreground mt-1">
                Your laboratory test results and diagnostic reports
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Export All
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search and Filters */}
        <div className="flex items-center gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search tests, results, doctors..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button variant="outline">
            <Filter className="h-4 w-4 mr-2" />
            Filter by Status
          </Button>
          <Button variant="outline">
            <Calendar className="h-4 w-4 mr-2" />
            Filter by Date
          </Button>
        </div>

        {/* Results Summary */}
        {searchTerm && (
          <div className="mb-4">
            <p className="text-sm text-muted-foreground">
              Showing {filteredResults.length} of {labResults.length} results
              {searchTerm && ` for "${searchTerm}"`}
            </p>
          </div>
        )}

        {/* Lab Results List */}
        {filteredResults.length > 0 ? (
          <div>
            {filteredResults.map((labOrder) => (
              <LabResultCard key={labOrder.id} labOrder={labOrder} />
            ))}
          </div>
        ) : labResults.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Activity className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Lab Results</h3>
              <p className="text-muted-foreground">
                Your laboratory test results will appear here when available.
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <Search className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Results Found</h3>
              <p className="text-muted-foreground mb-4">
                No lab results match your search criteria.
              </p>
              <Button variant="outline" onClick={() => setSearchTerm('')}>
                Clear Search
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}