import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { AgentDetailsClient } from '../components/agent-details-client'

export default async function NewAgentPage() {
    const user = await getCurrentUser()

    if (!user?.tenantId) {
        redirect('/login')
    }

    return (
        <div className="container mx-auto py-6">
            <AgentDetailsClient agent={null} tenantId={user.tenantId} />
        </div>
    )
}
