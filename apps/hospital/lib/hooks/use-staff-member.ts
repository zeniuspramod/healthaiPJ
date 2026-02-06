/**
 * StaffMember SWR Hooks
 * Location: apps/hospital/lib/hooks/use-staff-member.ts
 */

import useSWR from "swr";
import type {
  QueryStaffMemberParams,
  StaffMemberResponse,
  StaffMemberListResponse,
} from "@/services/staff-member";

// =============================================================================
// FETCHER
// =============================================================================

const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) {
    const error = await res
      .json()
      .catch(() => ({ error: { message: "Failed to fetch" } }));
    throw new Error(error.error?.message || "Failed to fetch");
  }
  const json = await res.json();
  return json.data;
};

// =============================================================================
// HOOKS
// =============================================================================

/**
 * Fetch paginated list of staff members
 */
export function useStaffMemberList(
  params: Partial<QueryStaffMemberParams> = {},
) {
  const searchParams = new URLSearchParams();

  if (params.page) searchParams.set("page", String(params.page));
  if (params.pageSize) searchParams.set("pageSize", String(params.pageSize));
  if (params.search) searchParams.set("search", params.search);
  if (params.status) searchParams.set("status", params.status);
  if (params.category) searchParams.set("category", params.category);
  if (params.employmentType)
    searchParams.set("employmentType", params.employmentType);
  if (params.departmentId)
    searchParams.set("departmentId", params.departmentId);
  if (params.accessStatus)
    searchParams.set("accessStatus", params.accessStatus);
  if (params.sortBy) searchParams.set("sortBy", params.sortBy);
  if (params.sortOrder) searchParams.set("sortOrder", params.sortOrder);

  const queryString = searchParams.toString();
  const url = `/api/v1/staff-member${queryString ? `?${queryString}` : ""}`;

  return useSWR<StaffMemberListResponse>(url, fetcher, {
    revalidateOnFocus: false,
    dedupingInterval: 5000,
  });
}

/**
 * Fetch single staff member by ID
 */
export function useStaffMember(id: string | null | undefined) {
  return useSWR<StaffMemberResponse>(
    id ? `/api/v1/staff-member/${id}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
    },
  );
}

/**
 * Search staff members (for autocomplete)
 */
export function useStaffMemberSearch(query: string, limit = 10) {
  const shouldFetch = query.length >= 2;

  return useSWR<
    Array<{
      id: string;
      label: string;
      employeeId: string;
      designation: string;
    }>
  >(
    shouldFetch
      ? `/api/v1/staff-member/search?q=${encodeURIComponent(query)}&limit=${limit}`
      : null,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 1000,
    },
  );
}

/**
 * Mutate staff member data
 */
export async function createStaffMember(data: Record<string, unknown>) {
  const res = await fetch("/api/v1/staff-member", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const error = await res
      .json()
      .catch(() => ({ error: { message: "Failed to create" } }));
    throw new Error(error.error?.message || "Failed to create staff member");
  }

  return res.json();
}

export async function updateStaffMember(
  id: string,
  data: Record<string, unknown>,
) {
  const res = await fetch(`/api/v1/staff-member/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const error = await res
      .json()
      .catch(() => ({ error: { message: "Failed to update" } }));
    throw new Error(error.error?.message || "Failed to update staff member");
  }

  return res.json();
}

export async function deleteStaffMember(id: string) {
  const res = await fetch(`/api/v1/staff-member/${id}`, {
    method: "DELETE",
  });

  if (!res.ok) {
    const error = await res
      .json()
      .catch(() => ({ error: { message: "Failed to delete" } }));
    throw new Error(error.error?.message || "Failed to delete staff member");
  }

  return res.json();
}
