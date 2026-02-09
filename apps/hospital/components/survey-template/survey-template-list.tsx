/**
 * Survey Template List Component
 * Location: apps/hospital/components/survey-template/survey-template-list.tsx
 * Requirements: 1.2, 2.1, 2.2, 2.3, 2.4, 10.3, 10.4
 */

"use client";

import { useState } from "react";
import { Button, Card, CardContent, CardHeader, CardTitle } from "@healthai/ui";
import { Plus, AlertCircle, ClipboardList } from "lucide-react";
import {
  useSurveyTemplates,
  deleteSurveyTemplate,
  transitionSurveyStatus,
} from "@/lib/hooks/use-survey-template";
import type {
  SurveyType,
  SurveyStatus,
  TargetAudience,
} from "@/services/survey-template";
import {
  ALL_TYPES,
  ALL_STATUS,
  ALL_AUDIENCES,
  FilterBar,
  LoadingSkeleton,
  TemplateTable,
  PaginationControls,
} from "./survey-template-list-parts";

// =============================================================================
// CONSTANTS
// =============================================================================

const DEFAULT_PAGE_SIZE = 20;

// =============================================================================
// TYPES
// =============================================================================

interface SurveyTemplateListProps {
  onEdit?: (id: string) => void;
  onView?: (id: string) => void;
  onCreate?: () => void;
}

// =============================================================================
// COMPONENT
// =============================================================================

export function SurveyTemplateList({
  onEdit,
  onView,
  onCreate,
}: SurveyTemplateListProps) {
  const [search, setSearch] = useState("");
  const [surveyType, setSurveyType] = useState<string>(ALL_TYPES);
  const [status, setStatus] = useState<string>(ALL_STATUS);
  const [targetAudience, setTargetAudience] = useState<string>(ALL_AUDIENCES);
  const [page, setPage] = useState(1);

  const { data, error, isLoading, mutate } = useSurveyTemplates({
    search: search || undefined,
    surveyType:
      surveyType === ALL_TYPES ? undefined : (surveyType as SurveyType),
    status: status === ALL_STATUS ? undefined : (status as SurveyStatus),
    targetAudience:
      targetAudience === ALL_AUDIENCES
        ? undefined
        : (targetAudience as TargetAudience),
    page,
    pageSize: DEFAULT_PAGE_SIZE,
  });

  const handleDelete = async (
    id: string,
    name: string,
    responseCount: number,
  ): Promise<void> => {
    try {
      if (responseCount > 0) {
        await transitionSurveyStatus(id, "archived");
      } else {
        await deleteSurveyTemplate(id);
      }
      mutate();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to process request");
    }
  };

  if (error) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex items-center justify-center gap-2 text-destructive">
            <AlertCircle className="h-5 w-5" />
            <span>Failed to load survey templates</span>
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
            <ClipboardList className="h-5 w-5" />
            Survey Templates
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
        <FilterBar
          search={search}
          onSearchChange={setSearch}
          surveyType={surveyType}
          onSurveyTypeChange={setSurveyType}
          status={status}
          onStatusChange={setStatus}
          targetAudience={targetAudience}
          onTargetAudienceChange={setTargetAudience}
        />

        {isLoading ? (
          <LoadingSkeleton />
        ) : (
          <TemplateTable
            data={data}
            onView={onView}
            onEdit={onEdit}
            onDelete={handleDelete}
          />
        )}

        {data?.pagination && (
          <PaginationControls
            page={page}
            totalPages={data.pagination.totalPages}
            total={data.pagination.total}
            count={data.data.length}
            hasNext={data.pagination.hasNext}
            hasPrevious={data.pagination.hasPrevious}
            onPageChange={setPage}
          />
        )}
      </CardContent>
    </Card>
  );
}
