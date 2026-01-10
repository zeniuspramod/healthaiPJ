"use client"

import { useState, useEffect } from "react"
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Textarea,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Badge,
  Card,
  CardContent,
  Checkbox,
  useToast,
} from "@healthai/ui"
import { Loader2, Plus, Trash2, X } from "lucide-react"

interface ConfigField {
  key: string
  label: string
  type: "text" | "password" | "number" | "select" | "url"
  placeholder?: string
  description?: string
  required: boolean
  options?: { label: string; value: string }[]
}

interface IntegrationTemplateFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  template?: {
    id: string
    name: string
    provider: string
    category: string
    description: string
    configSchema: ConfigField[]
    isPopular: boolean
    documentation?: string
  }
  onSuccess: () => void
}

export function IntegrationTemplateFormDialog({
  open,
  onOpenChange,
  template,
  onSuccess,
}: IntegrationTemplateFormDialogProps) {
  const { toast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Form state
  const [name, setName] = useState(template?.name || "")
  const [provider, setProvider] = useState(template?.provider || "")
  const [category, setCategory] = useState(template?.category || "")
  const [description, setDescription] = useState(template?.description || "")
  const [documentation, setDocumentation] = useState(template?.documentation || "")
  const [isPopular, setIsPopular] = useState(template?.isPopular || false)
  const [configFields, setConfigFields] = useState<ConfigField[]>(
    template?.configSchema || []
  )

  // New field state
  const [showNewField, setShowNewField] = useState(false)
  const [newField, setNewField] = useState<ConfigField>({
    key: "",
    label: "",
    type: "text",
    placeholder: "",
    description: "",
    required: false,
    options: [],
  })
  const [newOption, setNewOption] = useState({ label: "", value: "" })

  // Reset form when template changes or dialog opens
  useEffect(() => {
    if (open) {
      setName(template?.name || "")
      setProvider(template?.provider || "")
      setCategory(template?.category || "")
      setDescription(template?.description || "")
      setDocumentation(template?.documentation || "")
      setIsPopular(template?.isPopular || false)

      // Convert configSchema from object to array format if needed
      let fields: ConfigField[] = []
      if (template?.configSchema) {
        if (Array.isArray(template.configSchema)) {
          fields = template.configSchema
        } else {
          // Convert object-based schema to array format
          fields = Object.entries(template.configSchema as Record<string, any>).map(([key, config]: [string, any]) => ({
            key,
            label: config.label || key,
            type: config.type === 'secret' ? 'password' :
              config.type === 'select' ? 'select' :
                config.type === 'number' ? 'number' :
                  config.type === 'url' ? 'url' : 'text',
            placeholder: config.helpText || '',
            description: config.helpText || '',
            required: config.required || false,
            options: config.options?.map((opt: string) => ({ label: opt, value: opt })) || []
          }))
        }
      }
      setConfigFields(fields)
      setShowNewField(false)
    }
  }, [template, open])

  const categories = [
    { value: "llm", label: "LLM" },
    { value: "sms", label: "SMS" },
    { value: "email", label: "Email" },
    { value: "voice", label: "Voice" },
    { value: "video", label: "Video" },
    { value: "messaging", label: "Messaging" },
    { value: "payment", label: "Payment" },
    { value: "analytics", label: "Analytics" },
    { value: "storage", label: "Storage" },
  ]

  const fieldTypes = [
    { value: "text", label: "Text" },
    { value: "password", label: "Password" },
    { value: "number", label: "Number" },
    { value: "select", label: "Select" },
    { value: "url", label: "URL" },
  ]

  const handleAddField = () => {
    if (!newField.key || !newField.label) {
      toast({
        title: "Validation Error",
        description: "Field key and label are required",
        variant: "destructive",
      })
      return
    }

    if (newField.type === "select" && (!newField.options || newField.options.length === 0)) {
      toast({
        title: "Validation Error",
        description: "Select fields must have at least one option",
        variant: "destructive",
      })
      return
    }

    setConfigFields([...configFields, newField])
    setNewField({
      key: "",
      label: "",
      type: "text",
      placeholder: "",
      description: "",
      required: false,
      options: [],
    })
    setShowNewField(false)
  }

  const handleRemoveField = (index: number) => {
    setConfigFields(configFields.filter((_, i) => i !== index))
  }

  const handleAddOption = () => {
    if (!newOption.label || !newOption.value) {
      toast({
        title: "Validation Error",
        description: "Option label and value are required",
        variant: "destructive",
      })
      return
    }

    setNewField({
      ...newField,
      options: [...(newField.options || []), newOption],
    })
    setNewOption({ label: "", value: "" })
  }

  const handleRemoveOption = (index: number) => {
    setNewField({
      ...newField,
      options: newField.options?.filter((_, i) => i !== index) || [],
    })
  }

  const handleSubmit = async () => {
    // Validation
    if (!name || !provider || !category || !description) {
      toast({
        title: "Validation Error",
        description: "Name, provider, category, and description are required",
        variant: "destructive",
      })
      return
    }

    if (configFields.length === 0) {
      toast({
        title: "Validation Error",
        description: "At least one configuration field is required",
        variant: "destructive",
      })
      return
    }

    try {
      setIsSubmitting(true)

      const url = template
        ? `/api/integration-templates/${template.id}`
        : "/api/integration-templates"

      const method = template ? "PATCH" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          provider,
          category,
          description,
          documentation,
          isPopular,
          configFields,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || "Failed to save template")
      }

      toast({
        title: "Success",
        description: template
          ? "Template updated successfully"
          : "Template created successfully",
      })

      onSuccess()
      onOpenChange(false)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save template",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {template ? "Edit Integration Template" : "Create Integration Template"}
          </DialogTitle>
          <DialogDescription>
            {template
              ? "Update the integration template details and configuration schema"
              : "Create a new integration template with configuration schema"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[#1E3A5F]">Basic Information</h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">
                  Template Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., OpenAI GPT-4"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="provider">
                  Provider <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="provider"
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  placeholder="e.g., openai"
                  disabled={!!template}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">
                Category <span className="text-red-500">*</span>
              </Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a category" />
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

            <div className="space-y-2">
              <Label htmlFor="description">
                Description <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief description of the integration"
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="documentation">Documentation (Optional)</Label>
              <Textarea
                id="documentation"
                value={documentation}
                onChange={(e) => setDocumentation(e.target.value)}
                placeholder="Additional documentation or setup instructions"
                rows={4}
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="isPopular"
                checked={isPopular}
                onCheckedChange={(checked) => setIsPopular(checked as boolean)}
              />
              <Label htmlFor="isPopular" className="cursor-pointer">
                Mark as popular integration
              </Label>
            </div>
          </div>

          {/* Configuration Fields */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#1E3A5F]">
                Configuration Fields <span className="text-red-500">*</span>
              </h3>
              {!showNewField && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowNewField(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Field
                </Button>
              )}
            </div>

            {/* Existing Fields */}
            {configFields.length > 0 && (
              <div className="space-y-2">
                {configFields.map((field, index) => (
                  <Card key={index}>
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <code className="text-sm font-medium">{field.key}</code>
                            <Badge variant="outline">{field.type}</Badge>
                            {field.required && (
                              <Badge variant="outline" className="bg-red-50 text-red-700">
                                Required
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm font-medium">{field.label}</p>
                          {field.description && (
                            <p className="text-xs text-muted-foreground mt-1">
                              {field.description}
                            </p>
                          )}
                          {field.options && field.options.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {field.options.map((opt, i) => (
                                <Badge key={i} variant="outline" className="text-xs">
                                  {opt.label}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveField(index)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* New Field Form */}
            {showNewField && (
              <Card className="border-2 border-[#FF6B35]">
                <CardContent className="pt-4 space-y-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-semibold">New Configuration Field</h4>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setShowNewField(false)
                        setNewField({
                          key: "",
                          label: "",
                          type: "text",
                          placeholder: "",
                          description: "",
                          required: false,
                          options: [],
                        })
                      }}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="fieldKey">
                        Field Key <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="fieldKey"
                        value={newField.key}
                        onChange={(e) => setNewField({ ...newField, key: e.target.value })}
                        placeholder="e.g., api_key"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="fieldLabel">
                        Field Label <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="fieldLabel"
                        value={newField.label}
                        onChange={(e) => setNewField({ ...newField, label: e.target.value })}
                        placeholder="e.g., API Key"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="fieldType">Field Type</Label>
                    <Select
                      value={newField.type}
                      onValueChange={(value: any) => setNewField({ ...newField, type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {fieldTypes.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="fieldPlaceholder">Placeholder (Optional)</Label>
                    <Input
                      id="fieldPlaceholder"
                      value={newField.placeholder}
                      onChange={(e) =>
                        setNewField({ ...newField, placeholder: e.target.value })
                      }
                      placeholder="e.g., sk-..."
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="fieldDescription">Description (Optional)</Label>
                    <Textarea
                      id="fieldDescription"
                      value={newField.description}
                      onChange={(e) =>
                        setNewField({ ...newField, description: e.target.value })
                      }
                      placeholder="Help text for this field"
                      rows={2}
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="fieldRequired"
                      checked={newField.required}
                      onCheckedChange={(checked) =>
                        setNewField({ ...newField, required: checked as boolean })
                      }
                    />
                    <Label htmlFor="fieldRequired" className="cursor-pointer">
                      Required field
                    </Label>
                  </div>

                  {/* Options for Select Type */}
                  {newField.type === "select" && (
                    <div className="space-y-2 border-t pt-4">
                      <Label>
                        Options <span className="text-red-500">*</span>
                      </Label>

                      {newField.options && newField.options.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-2">
                          {newField.options.map((opt, i) => (
                            <Badge key={i} variant="outline" className="gap-1">
                              {opt.label}
                              <button
                                type="button"
                                onClick={() => handleRemoveOption(i)}
                                className="ml-1 hover:text-red-500"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </Badge>
                          ))}
                        </div>
                      )}

                      <div className="flex gap-2">
                        <Input
                          placeholder="Label"
                          value={newOption.label}
                          onChange={(e) =>
                            setNewOption({ ...newOption, label: e.target.value })
                          }
                        />
                        <Input
                          placeholder="Value"
                          value={newOption.value}
                          onChange={(e) =>
                            setNewOption({ ...newOption, value: e.target.value })
                          }
                        />
                        <Button type="button" variant="outline" onClick={handleAddOption}>
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowNewField(false)
                        setNewField({
                          key: "",
                          label: "",
                          type: "text",
                          placeholder: "",
                          description: "",
                          required: false,
                          options: [],
                        })
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      onClick={handleAddField}
                      className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
                    >
                      Add Field
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {configFields.length === 0 && !showNewField && (
              <p className="text-sm text-muted-foreground text-center py-4">
                No configuration fields added yet. Click "Add Field" to get started.
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {template ? "Update Template" : "Create Template"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

