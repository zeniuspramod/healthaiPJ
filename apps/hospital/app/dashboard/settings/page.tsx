import { redirect } from "next/navigation";
import Link from "next/link";
import {
  Building,
  UsersRound,
  Layers,
  Link2,
  Palette,
  Clock,
  CalendarDays,
  Users,
  FolderTree,
  FileText,
  ClipboardList,
} from "lucide-react";

import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const SETTINGS_ITEMS = [
  {
    id: "hospital",
    label: "Hospital Profile",
    icon: Building,
    href: "/dashboard/settings/hospital",
    description: "Configure hospital details, logo, and contact info",
  },
  {
    id: "departments",
    label: "Departments",
    icon: Layers,
    href: "/dashboard/settings/departments",
    description: "Configure hospital departments",
  },
  {
    id: "staff",
    label: "Staff Members",
    icon: Users,
    href: "/dashboard/settings/staff",
    description: "Manage hospital staff and employees",
  },
  {
    id: "roles",
    label: "Roles & Permissions",
    icon: UsersRound,
    href: "/dashboard/settings/roles",
    description: "Manage roles and access permissions",
  },
  {
    id: "shifts",
    label: "Shifts",
    icon: Clock,
    href: "/dashboard/settings/shifts",
    description: "Configure work shifts and assignments",
  },
  {
    id: "attendance",
    label: "Attendance",
    icon: Clock,
    href: "/dashboard/settings/attendance",
    description: "Track staff attendance and working hours",
  },
  {
    id: "leave",
    label: "Leave Management",
    icon: CalendarDays,
    href: "/dashboard/settings/leave",
    description: "Manage leave requests and approvals",
  },
  {
    id: "service-catalog",
    label: "Service Catalog",
    icon: FolderTree,
    href: "/dashboard/settings/service-catalog",
    description: "Manage service categories and rate lists",
  },
  {
    id: "consent-templates",
    label: "Consent Templates",
    icon: FileText,
    href: "/dashboard/settings/consent-templates",
    description: "Manage consent form templates for DPDP compliance",
  },
  {
    id: "survey-templates",
    label: "Survey Templates",
    icon: ClipboardList,
    href: "/dashboard/settings/survey-templates",
    description: "Manage patient feedback survey templates and questions",
  },
  {
    id: "integrations",
    label: "Integrations",
    icon: Link2,
    href: "/dashboard/settings/integrations",
    description: "Connect third-party services",
  },
  {
    id: "theme",
    label: "Appearance",
    icon: Palette,
    href: "/dashboard/settings/theme",
    description: "Customize theme, font size, and density",
  },
];

export default async function SettingsPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-muted-foreground mt-1">
          Manage your hospital configuration and preferences.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {SETTINGS_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.id}
              href={item.href}
              className="flex items-start gap-4 p-4 rounded-lg border bg-card hover:border-primary hover:bg-primary/5 transition-colors"
            >
              <div className="p-2 rounded-lg bg-primary/10">
                <Icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="font-medium text-foreground">{item.label}</p>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {item.description}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
