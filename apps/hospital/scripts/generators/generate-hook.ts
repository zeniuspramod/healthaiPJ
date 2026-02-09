/**
 * SWR Hook Generator
 * Generates use-{domain}.ts following template patterns
 * MAX LINES: 100
 */

import { GeneratorConfig, FILE_LIMITS } from './types';
import { writeFile } from './utils';

export function generateHook(config: GeneratorConfig, outputPath: string): boolean {
  const { pascalName, name } = config;

  const content = `/**
 * ${pascalName} SWR Hooks
 * Auto-generated - DO NOT EDIT DIRECTLY
 * Location: apps/hospital/lib/hooks/use-${name}.ts
 */

import useSWR, { SWRConfiguration } from 'swr'
import useSWRMutation from 'swr/mutation'
import type { ${pascalName}Response, ${pascalName}ListResponse } from '@/services/${name}'

interface ApiResponse<T> { success: boolean; data?: T; error?: { code: string; message: string } }
interface QueryParams { page?: number; pageSize?: number; search?: string; [key: string]: string | number | boolean | undefined }

async function fetcher<T>(url: string): Promise<T> {
  const response = await fetch(url, { credentials: 'include' })
  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    const error = new Error(data.error?.message || 'Fetch failed') as any
    error.status = response.status
    throw error
  }
  const result: ApiResponse<T> = await response.json()
  if (!result.success) throw new Error(result.error?.message || 'Request failed')
  return result.data as T
}

async function mutationFetcher<T, A>(url: string, { arg }: { arg: { method: string; body?: A } }): Promise<T> {
  const response = await fetch(url, {
    method: arg.method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: arg.body ? JSON.stringify(arg.body) : undefined,
  })
  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    throw new Error(data.error?.message || 'Request failed')
  }
  const result: ApiResponse<T> = await response.json()
  return result.data as T
}

export function use${pascalName}(id: string | undefined, config?: SWRConfiguration) {
  return useSWR(id ? \`/api/v1/${name}/\${id}\` : null, fetcher<${pascalName}Response>, { revalidateOnFocus: false, ...config })
}

export function use${pascalName}List(params: QueryParams = {}, config?: SWRConfiguration) {
  const queryString = Object.entries(params).filter(([_, v]) => v !== undefined).map(([k, v]) => \`\${k}=\${encodeURIComponent(String(v))}\`).join('&')
  const url = \`/api/v1/${name}\${queryString ? \`?\${queryString}\` : ''}\`
  return useSWR(url, fetcher<${pascalName}ListResponse>, { revalidateOnFocus: false, ...config })
}

export function use${pascalName}Mutation(id?: string) {
  const url = id ? \`/api/v1/${name}/\${id}\` : '/api/v1/${name}'
  return useSWRMutation(url, mutationFetcher<${pascalName}Response, any>)
}

export function use${pascalName}Search(query: string, enabled: boolean = true) {
  return useSWR(
    enabled && query.length >= 2 ? \`/api/v1/${name}/search?q=\${encodeURIComponent(query)}\` : null,
    fetcher<Array<{ id: string; label: string }>>,
    { revalidateOnFocus: false, dedupingInterval: 300 }
  )
}
`;

  return writeFile(outputPath, content, FILE_LIMITS.hook);
}
