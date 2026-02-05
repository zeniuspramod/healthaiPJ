/**
 * Consent Template List Component
 * Location: apps/hospital/components/consent-template/consent-template-list.tsx
 * Requirements: 10.1-10.11
 */

"use client";

import { useState } from "react";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Badge,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Skeleton,
} from "@healthai/ui";
import {
  Plus,
  Search,
  FileText,
  Edit,
  Trash2,
  Eye,
  AlertCircle,
} from "lucide-react";
import {
  useConsentTemplates,
  deleteConsentTemplate,
} from "@/lib/hooks/use-consent-template";
import {
  CONSENT_TYPE_LABELS,
  TRIGGER_EVENT_LABELS,
  type ConsentType,
  type TriggerEvent,
} from "@/services/consent-template";

// Constants for "all" filter values
const ALL_TYPES = "__all__";
const ALL_EVENTS = "__all__";
const ALL_STATUS = "__all__";

interface ConsentTemplateListProps {
  onEdit?: (id: string) => void;
  onView?: (id: string) => void;
  onCreate?: () => void;
}

export function ConsentTemplateList({
  onEdit,
  onView,
  onCreate,
}: ConsentTemplateListProps) {
  const [search, setSearch] = useState("");
  const [consentType, setConsentType] = useState<string>(ALL_TYPES);
  const [triggerEvent, setTriggerEvent] = useState<string>(ALL_EVENTS);
  const [isActiveFilter, setIsActiveFilter] = useState<string>(ALL_STATUS);

  const { data, error, isLoading, mutate } = useConsentTemplates({
    search: search || undefined,
    consentType:
      consentType === ALL_TYPES ? undefined : (consentType as ConsentType),
    triggerEvent:
      triggerEvent === ALL_EVENTS ? undefined : (triggerEvent as TriggerEvent),
    isActive:
      isActiveFilter === ALL_STATUS ? undefined : isActiveFilter === "true",
    pageSize: 50,
  });

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) return;
    try {
      await deleteConsentTemplate(id);
      mutate();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete");
    }
  };

  if (error) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex items-center justify-center gap-2 text-destructive">
            <AlertCircle className="h-5 w-5" />
            <span>Failed to load consent templates</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Consent Templates
          </CardTitle>
          {onCreate && (
            <Button onClick={onCreate} size="sm">
              <Plus className="h-4 w-4 mr-1" />
              Add Template
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search templates..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={consentType} onValueChange={setConsentType}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Consent Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_TYPES}>All Types</SelectItem>
              {Object.entries(CONSENT_TYPE_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={triggerEvent} onValueChange={setTriggerEvent}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Trigger Event" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_EVENTS}>All Events</SelectItem>
              {Object.entries(TRIGGER_EVENT_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={isActiveFilter} onValueChange={setIsActiveFilter}>
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_STATUS}>All</SelectItem>
              <SelectItem value="true">Active</SelectItem>
              <SelectItem value="false">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        {isLoading ? (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Trigger</TableHead>
                  <TableHead>Version</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Usage</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.data?.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="text-center py-8 text-muted-foreground"
                    >
                      No consent templates found
                    </TableCell>
                  </TableRow>
                ) : (
                  data?.data?.map((template) => (
                    <TableRow key={template.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          {template.name}
                          {template.isRequired && (
                            <Badge variant="destructive" className="text-xs">
                              Required
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {template.code}
                      </TableCell>
                      <TableCell>
                        {CONSENT_TYPE_LABELS[
                          template.consentType as ConsentType
                        ] || template.consentType}
                      </TableCell>
                      <TableCell>
                        {TRIGGER_EVENT_LABELS[
                          template.triggerEvent as TriggerEvent
                        ] || template.triggerEvent}
                      </TableCell>
                      <TableCell>v{template.version}</TableCell>
                      <TableCell>
                        <Badge
                          variant={template.isActive ? "default" : "secondary"}
                        >
                          {template.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>{template.usageCount}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {onView && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => onView(template.id)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          )}
                          {onEdit && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => onEdit(template.id)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              handleDelete(template.id, template.name)
                            }
                            disabled={template.usageCount > 0}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Pagination info */}
        {data?.pagination && (
          <div className="mt-4 text-sm text-muted-foreground">
            Showing {data.data.length} of {data.pagination.total} templates
          </div>
        )}
      </CardContent>
    </Card>
  );
}
