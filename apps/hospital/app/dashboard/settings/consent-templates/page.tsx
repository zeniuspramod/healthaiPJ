/**
 * Consent Templates Settings Page
 * Location: apps/hospital/app/dashboard/settings/consent-templates/page.tsx
 * Requirements: 10.1-10.11
 */

"use client";

import { useState } from "react";
import {
  ConsentTemplateList,
  ConsentTemplateForm,
} from "@/components/consent-template";
import { useConsentTemplate } from "@/lib/hooks/use-consent-template";

type ViewMode = "list" | "create" | "edit";

export default function ConsentTemplatesPage() {
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [editId, setEditId] = useState<string | null>(null);

  const { data: editTemplate } = useConsentTemplate(editId);

  const handleCreate = () => {
    setEditId(null);
    setViewMode("create");
  };

  const handleEdit = (id: string) => {
    setEditId(id);
    setViewMode("edit");
  };

  const handleSuccess = () => {
    setEditId(null);
    setViewMode("list");
  };

  const handleCancel = () => {
    setEditId(null);
    setViewMode("list");
  };

  if (viewMode === "create") {
    return (
      <div className="space-y-4">
        <ConsentTemplateForm
          onSuccess={handleSuccess}
          onCancel={handleCancel}
        />
      </div>
    );
  }

  if (viewMode === "edit" && editId) {
    return (
      <div className="space-y-4">
        <ConsentTemplateForm
          template={editTemplate}
          onSuccess={handleSuccess}
          onCancel={handleCancel}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ConsentTemplateList onCreate={handleCreate} onEdit={handleEdit} />
    </div>
  );
}
