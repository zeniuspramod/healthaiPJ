import { getCurrentUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { ConversationsList } from '../components/conversations-list'

export const dynamic = 'force-dynamic'

export default async function ConversationsPage() {
    const user = await getCurrentUser()
    if (!user?.tenantId) {
        redirect('/login')
    }

    return (
        <div className="container mx-auto py-10">
            <ConversationsList tenantId={user.tenantId} />
        </div>
    )
}
