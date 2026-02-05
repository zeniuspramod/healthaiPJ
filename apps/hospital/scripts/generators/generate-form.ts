/**
 * Form Component Generator
 * Generates {domain}-form.tsx following template patterns
 * MAX LINES: 300
 * Uses react-hook-form + zod validation
 */

import { GeneratorConfig, FILE_LIMITS, FieldInfo } from './types';
import { writeFile } from './utils';

function getFormFields(fields: FieldInfo[]): FieldInfo[] {
  return fields.filter(f => 
    !f.isId && 
    !['tenantId', 'createdAt', 'updatedAt', 'deletedAt'].includes(f.name)
  );
}

function generateFieldInput(field: FieldInfo): string {
  const { name, type, isOptional, isSensitive } = field;
  const label = name.charAt(0).toUpperCase() + name.slice(1).replace(/([A-Z])/g, ' $1');
  const required = !isOptional ? `<span className="text-destructive">*</span>` : '';
  const lowerName = name.toLowerCase();

  // India-specific fields
  if (lowerName.includes('phone')) {
    return `
          <div className="space-y-2">
            <Label htmlFor="${name}">${label} ${required}</Label>
            <div className="flex">
              <span className="inline-flex items-center px-3 bg-muted border border-r-0 rounded-l-md text-sm">+91</span>
              <Input id="${name}" {...register('${name}')} placeholder="9876543210" className="rounded-l-none" disabled={isSubmitting} aria-invalid={!!errors.${name}} />
            </div>
            {errors.${name} && <p className="text-sm text-destructive">{errors.${name}.message}</p>}
          </div>`;
  }

  if (lowerName.includes('aadhaar')) {
    return `
          <div className="space-y-2">
            <Label htmlFor="${name}">${label}</Label>
            <Input id="${name}" {...register('${name}')} placeholder="123456789012" maxLength={12} disabled={isSubmitting} aria-invalid={!!errors.${name}} />
            {errors.${name} && <p className="text-sm text-destructive">{errors.${name}.message}</p>}
          </div>`;
  }

  if (lowerName.includes('abha')) {
    return `
          <div className="space-y-2">
            <Label htmlFor="${name}">${label}</Label>
            <Input id="${name}" {...register('${name}')} placeholder="12345678901234" maxLength={14} disabled={isSubmitting} aria-invalid={!!errors.${name}} />
            {errors.${name} && <p className="text-sm text-destructive">{errors.${name}.message}</p>}
          </div>`;
  }

  if (lowerName.includes('email')) {
    return `
          <div className="space-y-2">
            <Label htmlFor="${name}">${label}</Label>
            <Input id="${name}" type="email" {...register('${name}')} disabled={isSubmitting} aria-invalid={!!errors.${name}} />
            {errors.${name} && <p className="text-sm text-destructive">{errors.${name}.message}</p>}
          </div>`;
  }

  if (type === 'Boolean') {
    return `
          <div className="flex items-center space-x-2">
            <input type="checkbox" id="${name}" {...register('${name}')} disabled={isSubmitting} className="h-4 w-4" />
            <Label htmlFor="${name}">${label}</Label>
          </div>`;
  }

  // Default text input
  return `
          <div className="space-y-2">
            <Label htmlFor="${name}">${label} ${required}</Label>
            <Input id="${name}" {...register('${name}')} disabled={isSubmitting} aria-invalid={!!errors.${name}} />
            {errors.${name} && <p className="text-sm text-destructive">{errors.${name}.message}</p>}
          </div>`;
}

export function generateForm(config: GeneratorConfig, outputPath: string): boolean {
  const { pascalName, name, fields } = config;
  const formFields = getFormFields(fields);

  const fieldInputs = formFields.map(f => generateFieldInput(f)).join('\n');
  const defaultValues = formFields.map(f => {
    if (f.type === 'Boolean') return `      ${f.name}: initialData?.${f.name} || false,`;
    return `      ${f.name}: initialData?.${f.name} || '',`;
  }).join('\n');

  const content = `/**
 * ${pascalName} Form Component
 * Auto-generated - DO NOT EDIT DIRECTLY
 * Location: apps/hospital/components/${name}/${name}-form.tsx
 */

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Card, CardContent, CardHeader, CardTitle, CardFooter, Button, Input, Label } from '@healthai/ui'
import { Loader2, AlertCircle, CheckCircle } from 'lucide-react'
import { create${pascalName}RequestSchema, type Create${pascalName}Request } from '@/services/${name}'

interface ${pascalName}FormProps {
  mode: 'create' | 'edit'
  initialData?: Partial<Create${pascalName}Request>
  id?: string
  onSuccess?: () => void
  onCancel?: () => void
}

export function ${pascalName}Form({ mode, initialData, id, onSuccess, onCancel }: ${pascalName}FormProps) {
  const router = useRouter()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState(false)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Create${pascalName}Request>({
    resolver: zodResolver(create${pascalName}RequestSchema),
    defaultValues: {
${defaultValues}
    },
  })

  const onSubmit = async (data: Create${pascalName}Request) => {
    setSubmitError(null)
    setSubmitSuccess(false)
    try {
      const url = mode === 'create' ? '/api/v1/${name}' : \`/api/v1/${name}/\${id}\`
      const method = mode === 'create' ? 'POST' : 'PUT'
      const response = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error?.message || 'Failed to save')
      setSubmitSuccess(true)
      if (onSuccess) onSuccess()
      else router.push('/${name}')
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'An error occurred')
    }
  }

  const handleCancel = () => { if (onCancel) onCancel(); else router.back() }

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>{mode === 'create' ? 'Add New ${pascalName}' : 'Edit ${pascalName}'}</CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)}>
        <CardContent className="space-y-6">
          {submitError && (
            <div className="flex items-center gap-2 p-4 bg-destructive/10 border border-destructive/20 rounded-md">
              <AlertCircle className="h-5 w-5 text-destructive" />
              <p className="text-sm text-destructive">{submitError}</p>
            </div>
          )}
          {submitSuccess && (
            <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-md">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <p className="text-sm text-green-700">Saved successfully!</p>
            </div>
          )}
${fieldInputs}
        </CardContent>
        <CardFooter className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={handleCancel} disabled={isSubmitting}>Cancel</Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {mode === 'create' ? 'Create' : 'Save Changes'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
`;

  return writeFile(outputPath, content, FILE_LIMITS.form);
}
