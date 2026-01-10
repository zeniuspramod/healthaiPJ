import { notFound, redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { AgentService } from '@healthai/services'
import { AgentDetailsClient } from '../components/agent-details-client'

type PageProps = {
    params: Promise<{ id: string }>
}

export default async function AgentDetailsPage({ params }: PageProps) {
    const user = await getCurrentUser()

    if (!user?.tenantId) {
        redirect('/login')
    }

    const { id } = await params

    try {
        const agent = await AgentService.getAgentById(user.tenantId, id)

        return (
            <div className="container mx-auto py-6">
                <AgentDetailsClient agent={agent} tenantId={user.tenantId} />
            </div>
        )
    } catch (error) {
        notFound()
    }
}
