import {
  LayoutDashboard,
  Users,
  TestTube,
  FileText,
  Settings,
  LogOut,
  Activity,
  Calendar,
  CalendarClock,
  CreditCard,
  Package,
  Stethoscope,
  Microscope,
  ClipboardList,
  UserPlus,
  Scan,
  Megaphone,
  UserCheck,
  Link2,
  MessageSquare,
  Mic,
  BarChart3,
  Package2,
  Building2,
  ShoppingCart,
  Home,
  MapPin,
  Wrench,
  Store,
} from "lucide-react";

// Define navigation items interface
export interface NavItem {
  href: string;
  title: string;
  icon: any;
  label: string;
  children?: NavItem[]; // Support for nested items
}

// Common items for all authenticated users
export const commonNavItems: NavItem[] = [
  {
    href: "/dashboard",
    title: "Dashboard",
    icon: LayoutDashboard,
    label: "Dashboard",
  },
];

// Role-based configuration with grouped structure
export const roleNavConfig: Record<string, NavItem[]> = {
  admin: [
    // Patient Care Group
    {
      href: "#patient-care",
      title: "Patient Care",
      icon: Users,
      label: "Patient Care",
      children: [
        {
          href: "/dashboard/patients",
          title: "Patients",
          icon: Users,
          label: "Patients",
        },
        {
          href: "/dashboard/appointments",
          title: "Appointments",
          icon: Calendar,
          label: "Appointments",
        },
        {
          href: "/dashboard/home-collection",
          title: "Home Collection",
          icon: Home,
          label: "Home Collection",
        },
        {
          href: "/dashboard/my-collections",
          title: "My Collections",
          icon: MapPin,
          label: "My Collections",
        },
        {
          href: "/dashboard/referring-providers",
          title: "Referring Providers",
          icon: UserPlus,
          label: "Referring Providers",
        },
      ],
    },
    // Operations Group
    {
      href: "#operations",
      title: "Operations",
      icon: Activity,
      label: "Operations",
      children: [
        {
          href: "/dashboard/orders",
          title: "Lab Orders",
          icon: TestTube,
          label: "Lab Orders",
        },
        {
          href: "/dashboard/imaging-queue",
          title: "Imaging Queue",
          icon: Scan,
          label: "Imaging Queue",
        },
        {
          href: "/dashboard/results",
          title: "Results",
          icon: FileText,
          label: "Results",
        },
        {
          href: "/dashboard/payments",
          title: "Payments",
          icon: CreditCard,
          label: "Payments",
        },
      ],
    },
    // Inventory & Procurement Group
    {
      href: "#inventory",
      title: "Inventory & Procurement",
      icon: Package2,
      label: "Inventory & Procurement",
      children: [
        {
          href: "/dashboard/inventory",
          title: "Inventory",
          icon: Package2,
          label: "Inventory",
        },
        {
          href: "/dashboard/vendors",
          title: "Vendors",
          icon: Building2,
          label: "Vendors",
        },
        {
          href: "/dashboard/purchase-orders",
          title: "Purchase Orders",
          icon: ShoppingCart,
          label: "Purchase Orders",
        },
      ],
    },
    // Marketing & Sales Group
    {
      href: "#marketing",
      title: "Marketing & Sales",
      icon: Megaphone,
      label: "Marketing & Sales",
      children: [
        {
          href: "/dashboard/campaigns",
          title: "Campaigns",
          icon: Megaphone,
          label: "Campaigns",
        },
        {
          href: "/dashboard/leads",
          title: "Leads",
          icon: UserCheck,
          label: "Leads",
        },
        {
          href: "/dashboard/packages",
          title: "Packages",
          icon: Package,
          label: "Packages",
        },
        {
          href: "/dashboard/discounts",
          title: "Discounts",
          icon: CreditCard,
          label: "Discounts",
        },
      ],
    },
    // AI & Automation Group
    {
      href: "#ai-automation",
      title: "AI & Automation",
      icon: Mic,
      label: "AI & Automation",
      children: [
        {
          href: "/dashboard/agents",
          title: "AI Agents",
          icon: Mic,
          label: "AI Agents",
        },
        {
          href: "/dashboard/agents/conversations",
          title: "Conversations",
          icon: MessageSquare,
          label: "Conversations",
        },
        {
          href: "/dashboard/agents/analytics",
          title: "Agent Analytics",
          icon: BarChart3,
          label: "Agent Analytics",
        },
        {
          href: "/dashboard/integrations",
          title: "Integrations",
          icon: Link2,
          label: "Integrations",
        },
      ],
    },
    // Settings Group
    {
      href: "#settings",
      title: "Settings",
      icon: Settings,
      label: "Settings",
      children: [
        {
          href: "/dashboard/settings/branding",
          title: "Branding",
          icon: Store,
          label: "Branding",
        },
        {
          href: "/dashboard/settings/tests",
          title: "Lab Tests",
          icon: TestTube,
          label: "Lab Tests",
        },
        {
          href: "/dashboard/settings/imaging",
          title: "Imaging Services",
          icon: Scan,
          label: "Imaging Services",
        },
        {
          href: "/dashboard/settings/capacity",
          title: "Capacity Management",
          icon: Calendar,
          label: "Capacity Management",
        },
        /*{
          href: "/dashboard/settings/serviceable-areas",
          title: "Serviceable Areas",
          icon: MapPin,
          label: "Serviceable Areas",
        },*/
        {
          href: "/dashboard/settings/equipment",
          title: "Equipment",
          icon: Wrench,
          label: "Equipment",
        },
        {
          href: "/dashboard/settings/whatsapp-templates",
          title: "WhatsApp Templates",
          icon: MessageSquare,
          label: "WhatsApp Templates",
        },
        {
          href: "/dashboard/settings/users",
          title: "Manage Users",
          icon: Users,
          label: "Manage Users",
        },
      ],
    },
    // Analytics (standalone)
    {
      href: "/dashboard/admin",
      title: "Analytics",
      icon: BarChart3,
      label: "Analytics",
    },
  ],
  doctor: [
    {
      href: "/dashboard/appointments",
      title: "My Appointments",
      icon: Calendar,
      label: "My Appointments",
    },
    {
      href: "/dashboard/my-collections",
      title: "My Collections",
      icon: MapPin,
      label: "My Collections",
    },
    {
      href: "/dashboard/results",
      title: "Verification Queue",
      icon: FileText,
      label: "Verification Queue",
    },
    {
      href: "/dashboard/orders",
      title: "Lab Orders",
      icon: TestTube,
      label: "Lab Orders",
    },
  ],
  technician: [
    {
      href: "/dashboard/orders",
      title: "Sample Collection",
      icon: TestTube,
      label: "Sample Collection",
    },
    {
      href: "/dashboard/my-collections",
      title: "My Collections",
      icon: MapPin,
      label: "My Collections",
    },
    {
      href: "/dashboard/results",
      title: "Result Entry",
      icon: Microscope,
      label: "Result Entry",
    },
  ],
  phlebotomist: [
    {
      href: "/phlebotomist/route",
      title: "My Route",
      icon: MapPin,
      label: "My Route",
    },
    {
      href: "/dashboard/home-collection/operations",
      title: "All Collections",
      icon: Home,
      label: "All Collections",
    },
  ],
  receptionist: [
    {
      href: "/dashboard/patients",
      title: "Patients",
      icon: Users,
      label: "Patients",
    },
    {
      href: "/dashboard/appointments",
      title: "Appointments",
      icon: Calendar,
      label: "Appointments",
    },
    {
      href: "/dashboard/home-collection",
      title: "Home Collection",
      icon: Home,
      label: "Home Collection",
    },
    {
      href: "/dashboard/my-collections",
      title: "My Collections",
      icon: MapPin,
      label: "My Collections",
    },
    {
      href: "/dashboard/orders",
      title: "New Order",
      icon: ClipboardList,
      label: "New Order",
    },
    {
      href: "/dashboard/imaging-queue",
      title: "Imaging Queue",
      icon: Scan,
      label: "Imaging Queue",
    },
    {
      href: "/dashboard/payments",
      title: "Payments",
      icon: CreditCard,
      label: "Payments",
    },
  ],
};

export const getNavItemsForRole = (role: string | undefined | null) => {
  if (!role) return commonNavItems;
  const specificItems =
    roleNavConfig[role] || roleNavConfig["receptionist"] || [];
  return [...commonNavItems, ...specificItems];
};
