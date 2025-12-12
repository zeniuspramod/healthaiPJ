'use client'

import { SuperAdminLayout } from '@/components/super-admin-layout'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui"
import { Users, Building2, CreditCard, Shield } from 'lucide-react'

export default function DashboardPage() {
  const dashboardStats = [
    {
      title: 'Total Tenants',
      value: '0',
      icon: Building2,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Active Users',
      value: '0',
      icon: Users,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: 'Active Subscriptions',
      value: '0',
      icon: CreditCard,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
    {
      title: 'License Assignments',
      value: '0',
      icon: Shield,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },
  ]

  return (
    <SuperAdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-[#1E3A5F]">Super Admin Dashboard</h1>
          <p className="text-muted-foreground">Platform overview and key metrics</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {dashboardStats.map((stat) => (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
                <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-[#1E3A5F]">{stat.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F]">Welcome to Super Admin Portal</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              This is the Super Admin Portal for managing tenants, subscriptions, licenses, and integrations.
              Full functionality will be implemented in subsequent tasks.
            </p>
          </CardContent>
        </Card>
      </div>
    </SuperAdminLayout>
  )
}

