/**
 * Migration Script: Email Configuration to Platform Integration
 * 
 * This script migrates the existing EmailProviderConfig to the new
 * PlatformIntegration system for unified integration management.
 * 
 * Run this script ONCE after deploying the PlatformIntegration table.
 */

import { getManagementClient } from '@healthai/services'
import { DatabaseEncryptionService } from '@healthai/services'
import { encryptConfig } from '@healthai/services'

async function migrateEmailConfig() {
    const managementClient = getManagementClient()

    console.log('🔄 Starting email config migration to platform integrations...')
    console.log('')

    try {
        // Get existing email config
        const emailConfig = await managementClient.emailProviderConfig.findFirst({
            where: { isActive: true },
            orderBy: { createdAt: 'desc' }
        })

        if (!emailConfig) {
            console.log('⚠️  No active email config found')
            console.log('   This is normal if you haven\'t configured email yet.')
            console.log('   You can configure email in Settings → Platform Integrations.')
            return
        }

        console.log(`📧 Found active email config:`)
        console.log(`   Provider: ${emailConfig.provider}`)
        console.log(`   From: ${emailConfig.fromName} <${emailConfig.fromEmail}>`)
        console.log(`   Created: ${emailConfig.createdAt.toISOString()}`)
        console.log('')

        // Check if already migrated
        const existing = await managementClient.platformIntegration.findFirst({
            where: {
                category: 'email',
                provider: emailConfig.provider
            }
        })

        if (existing) {
            console.log('✅ Email config already migrated!')
            console.log(`   Integration ID: ${existing.id}`)
            console.log(`   Status: ${existing.status}`)
            return
        }

        // Decrypt API key from old system
        console.log('🔐 Decrypting API key from old system...')
        const encryptedData = DatabaseEncryptionService.deserialize(emailConfig.apiKeyEncrypted)
        const apiKey = DatabaseEncryptionService.decrypt(encryptedData)

        // Create integration config
        const integrationConfig = {
            apiKey,
            fromEmail: emailConfig.fromEmail,
            fromName: emailConfig.fromName,
            replyToEmail: emailConfig.replyToEmail || undefined
        }

        // Encrypt for new system
        console.log('🔐 Encrypting config for new system...')
        const encryptedConfig = encryptConfig(integrationConfig)

        // Create platform integration
        console.log('💾 Creating platform integration...')
        const integration = await managementClient.platformIntegration.create({
            data: {
                name: `Platform Email - ${emailConfig.provider}`,
                provider: emailConfig.provider,
                category: 'email',
                status: emailConfig.emailSendingEnabled ? 'active' : 'inactive',
                isPrimary: true,
                priority: 100,
                config: encryptedConfig,
                metadata: {
                    migratedFrom: 'EmailProviderConfig',
                    migratedAt: new Date().toISOString(),
                    originalId: emailConfig.id,
                    originalCreatedAt: emailConfig.createdAt.toISOString()
                },
                createdBy: emailConfig.createdBy
            }
        })

        console.log('')
        console.log('✅ Migration successful!')
        console.log(`   New Integration ID: ${integration.id}`)
        console.log(`   Status: ${integration.status}`)
        console.log(`   Primary: ${integration.isPrimary}`)
        console.log('')

        // Deactivate old config (don't delete for safety)
        console.log('🔒 Deactivating old email config (keeping for backup)...')
        await managementClient.emailProviderConfig.update({
            where: { id: emailConfig.id },
            data: {
                isActive: false,
                emailSendingEnabled: false
            }
        })

        console.log('')
        console.log('✅ Migration complete!')
        console.log('')
        console.log('📝 Summary:')
        console.log(`   - Old config deactivated: ${emailConfig.id}`)
        console.log(`   - New integration created: ${integration.id}`)
        console.log(`   - Provider: ${integration.provider}`)
        console.log(`   - Category: ${integration.category}`)
        console.log(`   - Status: ${integration.status}`)
        console.log('')
        console.log('🎯 Next steps:')
        console.log('   1. Test email sending in Settings → Platform Integrations')
        console.log('   2. Verify platform emails are working')
        console.log('   3. After confirmation, you can delete the old EmailProviderConfig')
        console.log('')

    } catch (error) {
        console.error('')
        console.error('❌ Migration failed!')
        console.error('')
        console.error('Error:', error)
        console.error('')
        console.error('The old email configuration is still active.')
        console.error('Please check the error and try again.')
        console.error('')
        throw error
    }
}

// Run migration
console.log('')
console.log('═══════════════════════════════════════════════════════')
console.log('  Email Config → Platform Integration Migration')
console.log('═══════════════════════════════════════════════════════')
console.log('')

migrateEmailConfig()
    .then(() => {
        console.log('═══════════════════════════════════════════════════════')
        console.log('')
        process.exit(0)
    })
    .catch((error) => {
        console.error('═══════════════════════════════════════════════════════')
        console.error('')
        process.exit(1)
    })
