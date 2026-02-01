/**
 * Branding Settings Page
 *
 * Server component for branding configuration
 */

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { BrandingConfigForm } from "@/components/settings/branding-config-form";

export const metadata = {
  title: "Branding & Configuration | Settings",
  description: "Manage your center's business information and branding",
};

export default async function BrandingSettingsPage() {
  // Authentication check
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="space-y-6 p-8">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold">Branding & Configuration</h1>
        <p className="text-gray-600 mt-2">
          Manage your center's business information that appears on reports
        </p>
      </div>

      {/* Branding Form */}
      <BrandingConfigForm />
    </div>
  );
}
