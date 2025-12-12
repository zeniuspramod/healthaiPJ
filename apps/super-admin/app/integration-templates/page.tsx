"use client"

import { SuperAdminLayout } from "@/components/super-admin-layout"
import { Button } from "@/components/ui"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui"
import { Badge } from "@/components/ui"
import { Input } from "@/components/ui"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui"
import { Plus, Loader2, Search, Package, TrendingUp, AlertCircle, MoreVertical, Edit, Ban, Users, BarChart } from "lucide-react"
import { useState, useEffect } from "react"
import { withSuperAdminPage } from "@/lib/with-super-admin-page"
import { useRouter } from "next/navigation"

interface IntegrationTemplate {
  id: string
  name: string
  provider: string
  category: string
  description: string
  isPopular: boolean
  isDeprecated: boolean
  deprecatedAt?: string
  deprecationReason?: string
  recommendedAlternative?: string
  _count?: {
    assignments: number
  }
}

interface PaginatedTemplates {
  templates: IntegrationTemplate[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

function IntegrationTemplatesPage() {
  const router = useRouter()
  const [templates, setTemplates] = useState<IntegrationTemplate[]>([])
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 20,
    total: 0,
    totalPages: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Filters
  const [searchQuery, setSearchQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [currentPage, setCurrentPage] = useState(1)

  const categories = [
    { value: "all", label: "All Categories" },
    { value: "llm", label: "LLM" },
    { value: "sms", label: "SMS" },
    { value: "email", label: "Email" },
    { value: "video", label: "Video" },
    { value: "messaging", label: "Messaging" },
    { value: "payment", label: "Payment" },
    { value: "analytics", label: "Analytics" },
    { value: "storage", label: "Storage" },
  ]

  const fetchTemplates = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const params = new URLSearchParams({
        page: currentPage.toString(),
        pageSize: "20",
      })

      if (searchQuery) {
        params.append("search", searchQuery)
      }

      if (categoryFilter && categoryFilter !== "all") {
        params.append("category", categoryFilter)
      }

      const response = await fetch(`/api/integration-templates?${params}`)
      
      if (!response.ok) {
        throw new Error("Failed to fetch templates")
      }

      const data: PaginatedTemplates = await response.json()
      setTemplates(data.templates)
      setPagination(data.pagination)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load templates")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchTemplates()
  }, [currentPage, searchQuery, categoryFilter])

  const getCategoryBadge = (category: string) => {
    const colors: Record<string, string> = {
      llm: "bg-purple-100 text-purple-800",
      sms: "bg-blue-100 text-blue-800",
      email: "bg-green-100 text-green-800",
      video: "bg-red-100 text-red-800",
      messaging: "bg-yellow-100 text-yellow-800",
      payment: "bg-indigo-100 text-indigo-800",
      analytics: "bg-pink-100 text-pink-800",
      storage: "bg-cyan-100 text-cyan-800",
    }
    return (
      <Badge variant="outline" className={colors[category] || "bg-gray-100 text-gray-800"}>
        {category.toUpperCase()}
      </Badge>
    )
  }

  const handleSearch = (value: string) => {
    setSearchQuery(value)
    setCurrentPage(1) // Reset to first page on search
  }

  const handleCategoryChange = (value: string) => {
    setCategoryFilter(value)
    setCurrentPage(1) // Reset to first page on filter change
  }

  const handleViewDetails = (templateId: string) => {
    router.push(`/super-admin/integration-templates/${templateId}`)
  }

  return (
    <SuperAdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#1E3A5F]">Integration Catalog</h1>
            <p className="text-muted-foreground">
              Manage integration templates and assignments
            </p>
          </div>
          <Button
            onClick={() => router.push("/super-admin/integration-templates/new")}
            className="bg-secondary hover:bg-secondary/90"
          >
            <Plus className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="truncate">New Template</span>
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or provider..."
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={categoryFilter} onValueChange={handleCategoryChange}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Templates List */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F] flex items-center justify-between">
              <span>
                Templates {pagination.total > 0 && `(${pagination.total})`}
              </span>
              {pagination.totalPages > 1 && (
                <span className="text-sm font-normal text-muted-foreground">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-secondary" />
              </div>
            ) : error ? (
              <div className="text-center py-12">
                <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                <p className="text-red-600">{error}</p>
                <Button
                  variant="outline"
                  onClick={fetchTemplates}
                  className="mt-4"
                >
                  Try Again
                </Button>
              </div>
            ) : templates.length > 0 ? (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Template</TableHead>
                        <TableHead>Provider</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Assignments</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {templates.map((template) => (
                        <TableRow key={template.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="bg-secondary/10 p-2 rounded-lg">
                                <Package className="h-4 w-4 text-secondary" />
                              </div>
                              <div>
                                <p className="font-medium text-[#1E3A5F]">
                                  {template.name}
                                  {template.isPopular && (
                                    <Badge
                                      variant="outline"
                                      className="ml-2 bg-yellow-50 text-yellow-700 border-yellow-200"
                                    >
                                      Popular
                                    </Badge>
                                  )}
                                </p>
                                <p className="text-sm text-muted-foreground line-clamp-1">
                                  {template.description}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                              {template.provider}
                            </code>
                          </TableCell>
                          <TableCell>{getCategoryBadge(template.category)}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <TrendingUp className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm font-medium">
                                {template._count?.assignments || 0} tenant
                                {template._count?.assignments !== 1 ? "s" : ""}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            {template.isDeprecated ? (
                              <Badge
                                variant="outline"
                                className="bg-red-50 text-red-700 border-red-200"
                              >
                                Deprecated
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="bg-green-50 text-green-700 border-green-200"
                              >
                                Active
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleViewDetails(template.id)}
                              >
                                View Details
                              </Button>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    onClick={() => router.push(`/super-admin/integration-templates/${template.id}/edit`)}
                                    disabled={template.isDeprecated}
                                  >
                                    <Edit className="h-4 w-4 mr-2" />
                                    Edit Template
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => router.push(`/super-admin/integration-assignments?templateId=${template.id}`)}
                                  >
                                    <Users className="h-4 w-4 mr-2" />
                                    View Assignments
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => router.push(`/super-admin/analytics/integrations/${template.id}/tenants`)}
                                  >
                                    <BarChart className="h-4 w-4 mr-2" />
                                    View Analytics
                                  </DropdownMenuItem>
                                  {!template.isDeprecated && (
                                    <>
                                      <DropdownMenuSeparator />
                                      <DropdownMenuItem
                                        onClick={() => router.push(`/super-admin/integration-templates/${template.id}/deprecate`)}
                                        className="text-red-600"
                                      >
                                        <Ban className="h-4 w-4 mr-2" />
                                        Deprecate
                                      </DropdownMenuItem>
                                    </>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4 pt-4 border-t">
                    <div className="text-sm text-muted-foreground">
                      Showing {(pagination.page - 1) * pagination.pageSize + 1} to{" "}
                      {Math.min(pagination.page * pagination.pageSize, pagination.total)} of{" "}
                      {pagination.total} templates
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(currentPage - 1)}
                        disabled={currentPage === 1}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(currentPage + 1)}
                        disabled={currentPage === pagination.totalPages}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12">
                <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No templates found</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {searchQuery || categoryFilter !== "all"
                    ? "Try adjusting your filters"
                    : "Create your first integration template to get started"}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </SuperAdminLayout>
  )
}

export default withSuperAdminPage(IntegrationTemplatesPage)

