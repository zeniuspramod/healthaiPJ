/**
 * Survey Template List — Sub-components
 * Location: apps/hospital/components/survey-template/survey-template-list-parts.tsx
 *
 * Internal sub-components extracted to keep the main list file under 300 lines.
 */

"use client";

import {
  Button,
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@healthai/ui";
import { Eye, Edit, Trash2, Search, Archive } from "lucide-react";
import {
  SURVEY_TYPE_LABELS,
  SURVEY_STATUS_LABELS,
  TARGET_AUDIENCE_LABELS,
  type SurveyType,
  type SurveyStatus,
  type TargetAudience,
  type SurveyTemplateListResponse,
} from "@/services/survey-template";

// --- Constants ---------------------------------------------------------------

export const ALL_TYPES = "__all__";
export const ALL_STATUS = "__all__";
export const ALL_AUDIENCES = "__all__";

const STATUS_BADGE_VARIANT: Record<
  SurveyStatus,
  "default" | "secondary" | "outline" | "destructive"
> = {
  draft: "secondary",
  active: "default",
  paused: "outline",
  completed: "secondary",
  archived: "destructive",
};

const EMPTY_STATE_COLSPAN = 8;
const SKELETON_ROW_COUNT = 5;

// --- Filter Bar --------------------------------------------------------------

interface FilterBarProps {
  search: string;
  onSearchChange: (v: string) => void;
  surveyType: string;
  onSurveyTypeChange: (v: string) => void;
  status: string;
  onStatusChange: (v: string) => void;
  targetAudience: string;
  onTargetAudienceChange: (v: string) => void;
}

export function FilterBar({
  search,
  onSearchChange,
  surveyType,
  onSurveyTypeChange,
  status,
  onStatusChange,
  targetAudience,
  onTargetAudienceChange,
}: FilterBarProps) {
  return (
    <div className="flex flex-wrap gap-3 mb-4">
      <div className="relative flex-1 min-w-[200px]">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search surveys..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>
      <Select value={surveyType} onValueChange={onSurveyTypeChange}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Survey Type" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_TYPES}>All Types</SelectItem>
          {Object.entries(SURVEY_TYPE_LABELS).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={status} onValueChange={onStatusChange}>
        <SelectTrigger className="w-[150px]">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_STATUS}>All Status</SelectItem>
          {Object.entries(SURVEY_STATUS_LABELS).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={targetAudience} onValueChange={onTargetAudienceChange}>
        <SelectTrigger className="w-[200px]">
          <SelectValue placeholder="Target Audience" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_AUDIENCES}>All Audiences</SelectItem>
          {Object.entries(TARGET_AUDIENCE_LABELS).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

// --- Loading Skeleton --------------------------------------------------------

export function LoadingSkeleton() {
  return (
    <div className="space-y-2">
      {[...Array(SKELETON_ROW_COUNT)].map((_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

// --- Row Actions (delete / archive confirmation dialog) ----------------------

interface RowActionsProps {
  templateId: string;
  templateName: string;
  responseCount: number;
  onView?: (id: string) => void;
  onEdit?: (id: string) => void;
  onDelete: (id: string, name: string, responseCount: number) => void;
}

export function RowActions({
  templateId,
  templateName,
  responseCount,
  onView,
  onEdit,
  onDelete,
}: RowActionsProps) {
  const hasResponses = responseCount > 0;
  return (
    <div className="flex items-center justify-end gap-1">
      {onView && (
        <Button variant="ghost" size="icon" onClick={() => onView(templateId)}>
          <Eye className="h-4 w-4" />
        </Button>
      )}
      {onEdit && (
        <Button variant="ghost" size="icon" onClick={() => onEdit(templateId)}>
          <Edit className="h-4 w-4" />
        </Button>
      )}
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="ghost" size="icon">
            {hasResponses ? (
              <Archive className="h-4 w-4" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {hasResponses ? "Archive Template?" : "Delete Template?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {hasResponses
                ? `"${templateName}" has ${responseCount} response(s). It cannot be deleted but will be archived instead.`
                : `Are you sure you want to delete "${templateName}"? This action cannot be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => onDelete(templateId, templateName, responseCount)}
            >
              {hasResponses ? "Archive" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// --- Template Table ----------------------------------------------------------

interface TemplateTableProps {
  data: SurveyTemplateListResponse | undefined;
  onView?: (id: string) => void;
  onEdit?: (id: string) => void;
  onDelete: (id: string, name: string, responseCount: number) => void;
}

export function TemplateTable({
  data,
  onView,
  onEdit,
  onDelete,
}: TemplateTableProps) {
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Code</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Audience</TableHead>
            <TableHead className="text-center">Questions</TableHead>
            <TableHead className="text-center">Responses</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {!data?.data?.length ? (
            <TableRow>
              <TableCell
                colSpan={EMPTY_STATE_COLSPAN}
                className="text-center py-8 text-muted-foreground"
              >
                No survey templates found
              </TableCell>
            </TableRow>
          ) : (
            data.data.map((template) => (
              <TableRow key={template.id}>
                <TableCell className="font-medium">{template.name}</TableCell>
                <TableCell className="font-mono text-sm">
                  {template.code}
                </TableCell>
                <TableCell>
                  {SURVEY_TYPE_LABELS[template.surveyType as SurveyType] ||
                    template.surveyType}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      STATUS_BADGE_VARIANT[template.status as SurveyStatus] ??
                      "secondary"
                    }
                  >
                    {SURVEY_STATUS_LABELS[template.status as SurveyStatus] ||
                      template.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  {TARGET_AUDIENCE_LABELS[
                    template.targetAudience as TargetAudience
                  ] ||
                    template.targetAudience ||
                    "—"}
                </TableCell>
                <TableCell className="text-center">
                  {template.questionCount}
                </TableCell>
                <TableCell className="text-center">
                  {template.responseCount}
                </TableCell>
                <TableCell className="text-right">
                  <RowActions
                    templateId={template.id}
                    templateName={template.name}
                    responseCount={template.responseCount}
                    onView={onView}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

// --- Pagination Controls -----------------------------------------------------

interface PaginationControlsProps {
  page: number;
  totalPages: number;
  total: number;
  count: number;
  hasNext: boolean;
  hasPrevious: boolean;
  onPageChange: (p: number) => void;
}

export function PaginationControls({
  page,
  totalPages,
  total,
  count,
  hasNext,
  hasPrevious,
  onPageChange,
}: PaginationControlsProps) {
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
      <span>
        Showing {count} of {total} templates
      </span>
      {totalPages > 1 && (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!hasPrevious}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </Button>
          <span>
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={!hasNext}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
