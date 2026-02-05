import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { HospitalConfigForm } from "@/components/hospital-config";

export const dynamic = "force-dynamic";

export default async function HospitalConfigPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Hospital Configuration
        </h1>
        <p className="text-muted-foreground mt-1">
          Configure your hospital&apos;s branding, contact information,
          operating hours, and facilities.
        </p>
      </div>

      <HospitalConfigForm />
    </div>
  );
}
