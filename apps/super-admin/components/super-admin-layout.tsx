'use client'

import type React from 'react'
// Force HMR refresh
import { useSession, signOut } from 'next-auth/react'
import {
  Button,
  Avatar,
  AvatarFallback,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Toaster,
} from "@healthai/ui"
import {
  Activity,
  BarChart3,
  Users,
  CreditCard,
  Shield,
  FileText,
  LogOut,
  Menu,
  X,
  Package,
  Stethoscope,
  Network,
  Settings,
  Database,
  Banknote,
  Megaphone,
  UserCheck,
  MessageSquare,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from "@/lib/utils"
import { useState } from 'react'

interface SuperAdminLayoutProps {
  children: React.ReactNode
}

function getInitials(name: string): string {
  const parts = name.split(' ')
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return name.substring(0, 2).toUpperCase()
}

export function SuperAdminLayout({ children }: SuperAdminLayoutProps) {
  const { data: session } = useSession()
  const pathname = usePathname()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: BarChart3 },
    { name: 'Tenants', href: '/tenants', icon: Users },
    { name: 'Tenant Hierarchy', href: '/tenant-hierarchy', icon: Network },
    { name: 'DB Management', href: '/db-management', icon: Database },
    { name: 'Finance', href: '/finance', icon: Banknote },
    { name: 'Campaigns', href: '/campaigns', icon: Megaphone },
    { name: 'Leads', href: '/leads', icon: UserCheck },
    { name: 'Specialties', href: '/specialties', icon: Stethoscope },
    { name: 'Subscriptions', href: '/subscriptions', icon: CreditCard },
    { name: 'Licenses', href: '/licenses', icon: Shield },
    { name: 'Integrations', href: '/integrations', icon: Package },
    { name: 'WhatsApp Templates', href: '/whatsapp-templates', icon: MessageSquare },
    { name: 'Analytics', href: '/analytics/tenants', icon: Activity },
    { name: 'Audit Logs', href: '/audit-logs', icon: FileText },
    { name: 'Settings', href: '/settings', icon: Settings },
  ]

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFB]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#FF6B35]"></div>
      </div>
    )
  }

  if (!session?.user) {
    // Optional: Redirect programmatically if not handled by middleware
    // window.location.href = '/login' 
    // For now, we return null but better to have a redirection or link.
    // However, usually middleware handles this. If we are here and no session, something is wrong.
    // Let's redirect safely.
    if (typeof window !== 'undefined') {
      window.location.href = '/login'
    }
    return null
  }

  return (
    <div className="min-h-screen bg-[#F8FAFB]">
      {/* Header */}
      <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-50">
        <div className="flex items-center justify-between px-4 py-3 lg:px-6">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>

            <Link href="/dashboard" className="flex items-center gap-2">
              <div className="bg-[#FF6B35] p-2 rounded-lg">
                <Shield className="h-5 w-5 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg font-bold text-[#1E3A5F]">Super Admin Portal</h1>
                <p className="text-xs text-muted-foreground">Zenius HealthAI Platform</p>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2">
                  <Avatar className="h-8 w-8 bg-[#FF6B35]">
                    <AvatarFallback className="bg-[#FF6B35] text-white text-sm">
                      {getInitials(session.user.name || 'SA')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden md:block text-left">
                    <p className="text-sm font-medium">{session.user.name}</p>
                    <p className="text-xs text-muted-foreground">Super Admin</p>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => signOut({ callbackUrl: '/login' })}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-40 bg-black/50" onClick={() => setIsMobileMenuOpen(false)}>
            <aside className="w-64 bg-sidebar text-sidebar-foreground h-full overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <nav className="p-4 space-y-2">
                {navigation.map((item) => {
                  const isActive = pathname === item.href
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                          : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                      )}
                    >
                      <item.icon className="h-5 w-5" />
                      {item.name}
                    </Link>
                  )
                })}
              </nav>
            </aside>
          </div>
        )}
      </header>

      <div className="flex">
        {/* Sidebar - Desktop */}
        <aside className="hidden lg:block bg-sidebar text-sidebar-foreground border-r border-sidebar-border w-64 h-[calc(100vh-57px)] overflow-y-auto">
          <nav className="p-4 space-y-2">
            {navigation.map((item) => {
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                      : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  {item.name}
                </Link>
              )
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>

    </div>
  )
}
