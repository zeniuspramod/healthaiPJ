
"use client"

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Button,
  Input,
  Label,
  Switch,
  Badge,
  useToast,
  Pagination,
} from "@healthai/ui"
import { useState, useEffect } from "react"
import { Loader2, Plug, Share2, Package } from "lucide-react"

interface IntegrationsTabProps {
  tenantId: string
}

export function IntegrationsTab({ tenantId }: IntegrationsTabProps) {
  const { toast } = useToast()
  const [allTemplates, setAllTemplates] = useState<any[]>([])
  const [assignments, setAssignments] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  // Pagination state
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)

  useEffect(() => {
    if (tenantId) {
      fetchData()
    }
  }, [tenantId, page, pageSize])

  const fetchData = async () => {
    try {
      setIsLoading(true)

      // Fetch templates with pagination
      const queryParams = new URLSearchParams({
        isDeprecated: 'false',
        page: page.toString(),
        pageSize: pageSize.toString(),
      })

      const templatesResponse = await fetch(`/api/integration-templates?${queryParams.toString()}`)
      if (!templatesResponse.ok) {
        throw new Error(`Failed to fetch templates: ${templatesResponse.statusText} `)
      }
      const templatesData = await templatesResponse.json()
      setAllTemplates(templatesData.templates || [])
      setTotal(templatesData.total || 0)
      setTotalPages(templatesData.pagination?.totalPages || 0)

      // Fetch assignments
      const assignmentsResponse = await fetch(`/api/integration-assignments?tenantId=${tenantId}`)
      if (!assignmentsResponse.ok) {
        throw new Error(`Failed to fetch assignments: ${assignmentsResponse.statusText} `)
      }
      const assignmentsData = await assignmentsResponse.json()
      setAssignments(assignmentsData.assignments || [])
    } catch (err) {
      console.error("Failed to fetch data:", err)
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to load integration templates",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const getAssignment = (templateId: string) => {
    return assignments.find(a => a.templateId === templateId)
  }

  const isAssigned = (templateId: string) => {
    return !!getAssignment(templateId)
  }

  const handleToggle = async (templateId: string, checked: boolean) => {
    setTogglingId(templateId)
    try {
      if (checked) {
        // Assign integration
        const response = await fetch('/api/integration-assignments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tenantId,
            templateId,
            isShared: false,
          }),
        })

        if (!response.ok) {
          throw new Error('Failed to assign integration')
        }

        toast({
          title: "Success",
          description: "Integration assigned successfully",
        })
      } else {
        // Unassign integration
        const assignment = getAssignment(templateId)
        if (!assignment) {
          throw new Error('Assignment not found')
        }

        const response = await fetch(`/api/integration-assignments/${assignment.id}`, {
          method: 'DELETE',
        })

        if (!response.ok) {
          throw new Error('Failed to unassign integration')
        }

        toast({
          title: "Success",
          description: "Integration unassigned successfully",
        })
      }

      await fetchData()
    } catch (error) {
      console.error("Failed to toggle integration:", error)
      toast({
        title: "Error",
        description: checked ? "Failed to assign integration" : "Failed to unassign integration",
        variant: "destructive",
      })
    } finally {
      setTogglingId(null)
    }
  }

  const handlePageChange = (newPage: number) => {
    setPage(newPage)
  }

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize)
    setPage(1)
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-[#1E3A5F]">Integration Templates ({total})</CardTitle>
          <CardDescription>
            Toggle integrations on/off to assign or unassign them for this tenant
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading && allTemplates.length === 0 ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-[#FF6B35]" />
            </div>
          ) : allTemplates.length > 0 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {allTemplates.map((template) => {
                  const assigned = isAssigned(template.id)
                  const assignment = getAssignment(template.id)
                  const isToggling = togglingId === template.id

                  return (
                    <div
                      key={template.id}
                      className={`flex items-center justify-between p-3 border rounded-lg transition-colors ${assigned ? 'bg-green-50 border-green-200' : 'bg-gray-50 hover:bg-gray-100'
                        }`}
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <Plug className="h-5 w-5 text-[#FF6B35] flex-shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-medium text-[#1E3A5F] truncate">{template.name}</p>
                            {assigned && assignment?.isShared && (
                              <Badge variant="outline" className="bg-blue-50 text-blue-700 text-xs flex-shrink-0">
                                <Share2 className="h-3 w-3 mr-1" />
                                Shared
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <code className="text-xs bg-white px-1.5 py-0.5 rounded border">
                              {template.provider}
                            </code>
                            <Badge variant="outline" className="text-xs">
                              {template.category}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-2 flex-shrink-0">
                        {isToggling && <Loader2 className="h-4 w-4 animate-spin text-[#FF6B35]" />}
                        <Switch
                          checked={assigned}
                          onCheckedChange={(checked) => handleToggle(template.id, checked)}
                          disabled={isToggling}
                          className="data-[state=checked]:bg-[#FF6B35] data-[state=unchecked]:bg-gray-300"
                        />
                      </div>
                    </div>
                  )
                })}
              </div>

              <Pagination
                currentPage={page}
                totalPages={totalPages}
                pageSize={pageSize}
                pageSizeOptions={[10, 25, 50, 100]}
                total={total}
                itemName="templates"
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
              />
            </div>
          ) : (
            <div className="text-center py-8">
              <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No integration templates available</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
