"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { IntegrationTemplateFormDialog } from "@/components/super-admin/integration-template-form-dialog"

export default function NewIntegrationTemplatePage() {
  const router = useRouter()

  return (
    <IntegrationTemplateFormDialog
      open={true}
      onOpenChange={(open) => {
        if (!open) {
          router.push("/super-admin/integration-templates")
        }
      }}
      onSuccess={() => {
        router.push("/super-admin/integration-templates")
      }}
    />
  )
}

