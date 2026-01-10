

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
    BarChart3
} from 'lucide-react'

// Define navigation items interface
export interface NavItem {
    href: string
    title: string
    icon: any
    label: string // For backward compatibility if needed, or alias to title
}

// Common items for all authenticated users
export const commonNavItems = [
    { href: '/dashboard', title: 'Dashboard', icon: LayoutDashboard, label: 'Dashboard' }
]

// Role-based configuration
export const roleNavConfig: Record<string, NavItem[]> = {
    admin: [
        { href: '/dashboard/patients', title: 'Patients', icon: Users, label: 'Patients' },
        { href: '/dashboard/appointments', title: 'Appointments', icon: Calendar, label: 'Appointments' },
        { href: '/dashboard/schedules', title: 'Schedules', icon: CalendarClock, label: 'Schedules' },
        { href: '/dashboard/orders', title: 'Lab Orders', icon: TestTube, label: 'Lab Orders' },
        { href: '/dashboard/imaging-queue', title: 'Imaging Queue', icon: Scan, label: 'Imaging Queue' },
        { href: '/dashboard/results', title: 'Results', icon: FileText, label: 'Results' },
        { href: '/dashboard/payments', title: 'Payments', icon: CreditCard, label: 'Payments' },
        { href: '/dashboard/referring-providers', title: 'Referring Providers', icon: UserPlus, label: 'Referring Providers' },
        { href: '/dashboard/packages', title: 'Packages', icon: Package, label: 'Packages' },
        { href: '/dashboard/discounts', title: 'Discounts', icon: CreditCard, label: 'Discounts' },
        { href: '/dashboard/campaigns', title: 'Campaigns', icon: Megaphone, label: 'Campaigns' },
        { href: '/dashboard/leads', title: 'Leads', icon: UserCheck, label: 'Leads' },
        { href: '/dashboard/integrations', title: 'Integrations', icon: Link2, label: 'Integrations' },
        { href: '/dashboard/agents', title: 'AI Agents', icon: Mic, label: 'AI Agents' },
        { href: '/dashboard/agents/conversations', title: 'Conversations', icon: MessageSquare, label: 'Conversations' },
        { href: '/dashboard/agents/analytics', title: 'Agent Analytics', icon: BarChart3, label: 'Agent Analytics' },
        { href: '/dashboard/settings/tests', title: 'Lab Tests', icon: TestTube, label: 'Lab Tests' },
        { href: '/dashboard/settings/imaging', title: 'Imaging Services', icon: Activity, label: 'Imaging Services' },
        { href: '/dashboard/settings/equipment', title: 'Equipment', icon: Settings, label: 'Equipment' },
        { href: '/dashboard/settings/whatsapp-templates', title: 'WhatsApp Templates', icon: MessageSquare, label: 'WhatsApp Templates' },
        { href: '/dashboard/settings/users', title: 'Manage Users', icon: Users, label: 'Manage Users' },
        { href: '/dashboard/admin', title: 'Analytics', icon: Activity, label: 'Analytics' },
    ],
    doctor: [
        { href: '/dashboard/appointments', title: 'My Appointments', icon: Calendar, label: 'My Appointments' },
        { href: '/dashboard/results', title: 'Verification Queue', icon: FileText, label: 'Verification Queue' },
        { href: '/dashboard/orders', title: 'Lab Orders', icon: TestTube, label: 'Lab Orders' }
    ],
    technician: [
        { href: '/dashboard/orders', title: 'Sample Collection', icon: TestTube, label: 'Sample Collection' },
        { href: '/dashboard/results', title: 'Result Entry', icon: Microscope, label: 'Result Entry' }
    ],
    receptionist: [
        { href: '/dashboard/patients', title: 'Patients', icon: Users, label: 'Patients' },
        { href: '/dashboard/appointments', title: 'Appointments', icon: Calendar, label: 'Appointments' },
        { href: '/dashboard/orders', title: 'New Order', icon: ClipboardList, label: 'New Order' },
        { href: '/dashboard/imaging-queue', title: 'Imaging Queue', icon: Scan, label: 'Imaging Queue' },
        { href: '/dashboard/payments', title: 'Payments', icon: CreditCard, label: 'Payments' }
    ],
    // Add other roles as needed
}

export const getNavItemsForRole = (role: string | undefined | null) => {
    if (!role) return commonNavItems
    const specificItems = roleNavConfig[role] || roleNavConfig['receptionist'] || []
    return [...commonNavItems, ...specificItems]
}
