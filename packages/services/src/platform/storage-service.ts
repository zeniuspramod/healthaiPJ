import { PlatformIntegrationService } from './platform-integration-service'

/**
 * Storage Service
 * Handles file uploads using the configured platform integration
 */
export class StorageService {
    /**
     * Upload a file
     */
    static async uploadFile(
        filename: string, // Standardizing on 'filename' (or 'key') - effectively the path
        file: Buffer,
        contentType: string
    ) {
        const provider = await PlatformIntegrationService.getStorageProvider()

        if (!provider) {
            console.warn('[StorageService] No storage provider configured. Upload disabled.')
            return {
                success: false,
                error: 'Storage is not configured on the platform.'
            }
        }

        // Both AWS and GCP providers support (string, Buffer, string) signature
        // despite generic naming differences (key vs filename)
        return await provider.uploadFile(filename, file, contentType)
    }

    /**
     * Get a signed URL for a file
     */
    static async getSignedUrl(filename: string, expiresIn: number = 3600) {
        const provider = await PlatformIntegrationService.getStorageProvider()

        if (!provider) {
            return {
                success: false,
                error: 'Storage is not configured on the platform.'
            }
        }

        return await provider.getSignedUrl(filename, expiresIn)
    }

    /**
     * Delete a file
     */
    static async deleteFile(filename: string) {
        const provider = await PlatformIntegrationService.getStorageProvider()

        if (!provider) {
            return {
                success: false,
                error: 'Storage is not configured on the platform.'
            }
        }

        return await provider.deleteFile(filename)
    }
}
