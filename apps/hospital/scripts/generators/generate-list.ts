/**
 * List Component Generator
 * Generates {domain}-list.tsx following template patterns
 * MAX LINES: 250
 * Uses SWR for data fetching
 */

import { GeneratorConfig, FILE_LIMITS, FieldInfo } from './types';
import { writeFile } from './utils';

function getDisplayFields(fields: FieldInfo[]): FieldInfo[] {
  return fields
    .filter(f => !f.isId && !f.isSensitive && !['tenantId', 'deletedAt', 'updatedAt'].includes(f.name))
    .slice(0, 4);
}

export function generateList(config: GeneratorConfig, outputPath: string): boolean {
  const { pascalName, name, fields } = config;
  const displayFields = getDisplayFields(fields);

  const tableHeaders = displayFields.map(f => 
    `                  <TableHead>${f.name.charAt(0).toUpperCase() + f.name.slice(1).replace(/([A-Z])/g, ' $1')}</TableHead>`
  ).join('\n');

  const tableCells = displayFields.map(f => {
    if (f.type === 'Boolean') {
      return `                    <TableCell>{item.${f.name} ? 'Yes' : 'No'}</TableCell>`;
    }
    if (f.type === 'DateTime') {
      return `                    <TableCell>{new Date(item.${f.name}).toLocaleDateString('en-IN')}</TableCell>`;
    }
    return `                    <TableCell>{item.${f.name}}</TableCell>`;
  }).join('\n');

  const content = `/**
 * ${pascalName} List Component
 * Auto-generated - DO NOT EDIT DIRECTLY
 * Location: apps/hospital/components/${name}/${name}-list.tsx
 */

'use client'

import { useState, useCallback } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import useSWR from 'swr'
import { Card, CardContent, CardHeader, CardTitle, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Button, Input, Skeleton } from '@healthai/ui'
import { Search, Plus, RefreshCw, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react'
import { useDebounce } from '@/lib/hooks/use-debounce'

interface ${pascalName}ListProps {
  tenantId: string
  initialPage?: number
  initialSearch?: string
}

const fetcher = async (url: string) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to fetch')
  return res.json()
}

export function ${pascalName}List({ tenantId, initialPage = 1, initialSearch = '' }: ${pascalName}ListProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [search, setSearch] = useState(initialSearch)
  const [page, setPage] = useState(initialPage)
  const pageSize = 20
  const debouncedSearch = useDebounce(search, 300)

  const apiUrl = \`/api/v1/${name}?page=\${page}&pageSize=\${pageSize}\${debouncedSearch ? \`&search=\${encodeURIComponent(debouncedSearch)}\` : ''}\`
  const { data, error, isLoading, mutate } = useSWR(apiUrl, fetcher, { revalidateOnFocus: false })

  const updateUrl = useCallback((newPage: number, newSearch: string) => {
    const params = new URLSearchParams()
    if (newPage > 1) params.set('page', String(newPage))
    if (newSearch) params.set('search', newSearch)
    router.push(\`\${pathname}\${params.toString() ? \`?\${params.toString()}\` : ''}\`, { scroll: false })
  }, [router, pathname])

  const handleSearchChange = (value: string) => { setSearch(value); setPage(1); updateUrl(1, value) }
  const handlePageChange = (newPage: number) => { setPage(newPage); updateUrl(newPage, search) }
  const handleRefresh = () => mutate()
  const handleAddNew = () => router.push(\`\${pathname}/new\`)
  const handleRowClick = (id: string) => router.push(\`\${pathname}/\${id}\`)

  if (isLoading) return <${pascalName}ListSkeleton />

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <p className="text-sm text-muted-foreground">Failed to load data</p>
          <Button onClick={handleRefresh} variant="outline" size="sm"><RefreshCw className="h-4 w-4 mr-2" />Try Again</Button>
        </CardContent>
      </Card>
    )
  }

  const { data: items = [], pagination } = data || {}
  const { total = 0, totalPages = 0, hasNext = false, hasPrevious = false } = pagination || {}

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>${pascalName} List</CardTitle>
          <div className="flex items-center gap-2">
            <Button onClick={handleRefresh} variant="outline" size="sm"><RefreshCw className="h-4 w-4" /></Button>
            <Button onClick={handleAddNew} size="sm"><Plus className="h-4 w-4 mr-2" />Add New</Button>
          </div>
        </div>
        <div className="relative mt-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search..." value={search} onChange={(e) => handleSearchChange(e.target.value)} className="pl-9" />
        </div>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8"><p className="text-sm text-muted-foreground">No items found</p></div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
${tableHeaders}
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item: any) => (
                  <TableRow key={item.id} className="cursor-pointer hover:bg-muted/50" onClick={() => handleRowClick(item.id)}>
${tableCells}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of {total}</p>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => handlePageChange(page - 1)} disabled={!hasPrevious}><ChevronLeft className="h-4 w-4" /></Button>
                <span className="text-sm">Page {page} of {totalPages}</span>
                <Button variant="outline" size="sm" onClick={() => handlePageChange(page + 1)} disabled={!hasNext}><ChevronRight className="h-4 w-4" /></Button>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

export function ${pascalName}ListSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between"><Skeleton className="h-6 w-32" /><div className="flex items-center gap-2"><Skeleton className="h-9 w-9" /><Skeleton className="h-9 w-24" /></div></div>
        <Skeleton className="h-10 w-full mt-4" />
      </CardHeader>
      <CardContent><div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div></CardContent>
    </Card>
  )
}
`;

  return writeFile(outputPath, content, FILE_LIMITS.list);
}
