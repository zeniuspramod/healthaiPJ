import { getDiagnosticTenantContext } from '../src/client-factory'

async function verifyTables() {
    console.log('🔍 Verifying omni-channel tables...\n')

    try {
        // Use any tenant ID just to get db connection
        const { db } = await getDiagnosticTenantContext('test')

        // Check if Agent table exists
        const agentCount = await db.agent.count()
        console.log('✅ agents table exists -', agentCount, 'records')

        // Check if AgentHandoff table exists
        const handoffCount = await db.agentHandoff.count()
        console.log('✅ agent_handoffs table exists -', handoffCount, 'records')

        // Check if Conversation table exists
        const conversationCount = await db.conversation.count()
        console.log('✅ conversations table exists -', conversationCount, 'records')

        // Check if ConversationMessage table exists
        const messageCount = await db.conversationMessage.count()
        console.log('✅ conversation_messages table exists -', messageCount, 'records')

        // Check if VoiceAgentConfig still exists (should not)
        try {
            // @ts-ignore - This should fail
            const oldCount = await db.voiceAgentConfig.count()
            console.log('⚠️  voice_agent_configs table still exists -', oldCount, 'records')
        } catch (error) {
            console.log('✅ voice_agent_configs table removed (as expected)')
        }

        console.log('\n🎉 All omni-channel tables verified successfully!')

    } catch (error) {
        console.error('❌ Verification failed:', error)
        throw error
    }
}

verifyTables()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error)
        process.exit(1)
    })
