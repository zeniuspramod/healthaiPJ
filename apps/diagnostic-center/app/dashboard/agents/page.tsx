import { getCurrentUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { AgentList } from './components/agent-list'

export const dynamic = 'force-dynamic'

export default async function AgentsPage() {
    const user = await getCurrentUser()
    if (!user?.tenantId) {
        redirect('/login')
    }

    return (
        <div className="container mx-auto py-10">
            <AgentList tenantId={user.tenantId} />
        </div>
    )
}
