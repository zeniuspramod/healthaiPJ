/**
 * Survey Template SWR Hooks
 * Location: apps/hospital/lib/hooks/use-survey-template.ts
 * Requirements: 10.1, 10.2, 10.3
 */

"use client";

import useSWR, { mutate } from "swr";
import type {
  CreateSurveyTemplateRequest,
  UpdateSurveyTemplateRequest,
  QuerySurveyTemplateParams,
  SurveyTemplateResponse,
  SurveyTemplateListResponse,
  SurveyQuestionResponse,
  CreateSurveyQuestionRequest,
  UpdateSurveyQuestionRequest,
  ReorderQuestionsRequest,
  SurveyStatus,
} from "@/services/survey-template";

const API_BASE = "/api/v1/survey-template";

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}

const fetcher = async <T>(url: string): Promise<T> => {
  const res = await fetch(url);
  const json: ApiResponse<T> = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "Failed to fetch");
  }
  return json.data as T;
};

// =============================================================================
// LIST & DETAIL HOOKS
// =============================================================================

/** SWR hook for paginated survey template list */
export function useSurveyTemplates(
  params?: Partial<QuerySurveyTemplateParams>,
) {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.set(key, String(value));
      }
    });
  }
  const url = `${API_BASE}?${searchParams.toString()}`;

  return useSWR<SurveyTemplateListResponse>(url, fetcher);
}

/** SWR hook for single survey template with questions */
export function useSurveyTemplate(id: string | null) {
  return useSWR<SurveyTemplateResponse>(
    id ? `${API_BASE}/${id}` : null,
    fetcher,
  );
}

// =============================================================================
// TEMPLATE MUTATIONS
// =============================================================================

/** Create a new survey template */
export async function createSurveyTemplate(
  data: CreateSurveyTemplateRequest,
): Promise<SurveyTemplateResponse> {
  const res = await fetch(API_BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json: ApiResponse<SurveyTemplateResponse> = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "Failed to create survey template");
  }
  await mutate((key) => typeof key === "string" && key.startsWith(API_BASE));
  return json.data as SurveyTemplateResponse;
}

/** Update an existing survey template */
export async function updateSurveyTemplate(
  id: string,
  data: UpdateSurveyTemplateRequest,
): Promise<SurveyTemplateResponse> {
  const res = await fetch(`${API_BASE}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json: ApiResponse<SurveyTemplateResponse> = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "Failed to update survey template");
  }
  await mutate((key) => typeof key === "string" && key.startsWith(API_BASE));
  return json.data as SurveyTemplateResponse;
}

/** Delete a survey template */
export async function deleteSurveyTemplate(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/${id}`, { method: "DELETE" });
  const json: ApiResponse<{ deleted: boolean }> = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "Failed to delete survey template");
  }
  await mutate((key) => typeof key === "string" && key.startsWith(API_BASE));
}

/** Transition survey template status */
export async function transitionSurveyStatus(
  id: string,
  status: SurveyStatus,
): Promise<SurveyTemplateResponse> {
  const res = await fetch(`${API_BASE}/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  const json: ApiResponse<SurveyTemplateResponse> = await res.json();
  if (!json.success) {
    throw new Error(
      json.error?.message || "Failed to transition survey status",
    );
  }
  await mutate((key) => typeof key === "string" && key.startsWith(API_BASE));
  return json.data as SurveyTemplateResponse;
}

// =============================================================================
// QUESTION MUTATIONS
// =============================================================================

/** Create a new question within a survey template */
export async function createSurveyQuestion(
  surveyId: string,
  data: CreateSurveyQuestionRequest,
): Promise<SurveyQuestionResponse> {
  const res = await fetch(`${API_BASE}/${surveyId}/questions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json: ApiResponse<SurveyQuestionResponse> = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "Failed to create survey question");
  }
  await mutate(
    (key) =>
      typeof key === "string" && key.startsWith(`${API_BASE}/${surveyId}`),
  );
  return json.data as SurveyQuestionResponse;
}

/** Update an existing question within a survey template */
export async function updateSurveyQuestion(
  surveyId: string,
  questionId: string,
  data: UpdateSurveyQuestionRequest,
): Promise<SurveyQuestionResponse> {
  const res = await fetch(`${API_BASE}/${surveyId}/questions/${questionId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json: ApiResponse<SurveyQuestionResponse> = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "Failed to update survey question");
  }
  await mutate(
    (key) =>
      typeof key === "string" && key.startsWith(`${API_BASE}/${surveyId}`),
  );
  return json.data as SurveyQuestionResponse;
}

/** Delete a question from a survey template */
export async function deleteSurveyQuestion(
  surveyId: string,
  questionId: string,
): Promise<void> {
  const res = await fetch(`${API_BASE}/${surveyId}/questions/${questionId}`, {
    method: "DELETE",
  });
  const json: ApiResponse<{ deleted: boolean }> = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "Failed to delete survey question");
  }
  await mutate(
    (key) =>
      typeof key === "string" && key.startsWith(`${API_BASE}/${surveyId}`),
  );
}

/** Reorder questions within a survey template */
export async function reorderSurveyQuestions(
  surveyId: string,
  orders: ReorderQuestionsRequest,
): Promise<void> {
  const res = await fetch(`${API_BASE}/${surveyId}/questions/reorder`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(orders),
  });
  const json: ApiResponse<{ reordered: boolean }> = await res.json();
  if (!json.success) {
    throw new Error(
      json.error?.message || "Failed to reorder survey questions",
    );
  }
  await mutate(
    (key) =>
      typeof key === "string" && key.startsWith(`${API_BASE}/${surveyId}`),
  );
}
