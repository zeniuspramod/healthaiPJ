import { getCurrentUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { AnalyticsDashboard } from '../components/analytics-dashboard'

export const dynamic = 'force-dynamic'

export default async function AnalyticsPage() {
    const user = await getCurrentUser()
    if (!user?.tenantId) {
        redirect('/login')
    }

    return (
        <div className="container mx-auto py-10">
            <AnalyticsDashboard tenantId={user.tenantId} />
        </div>
    )
}
