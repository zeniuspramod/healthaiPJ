
import { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: 'HealthAI Diagnostic Center',
        short_name: 'HealthAI',
        description: 'Advanced diagnostic center management platform',
        start_url: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#2563EB',
        icons: [
            {
                src: '/icons/icon.svg',
                sizes: 'any',
                type: 'image/svg+xml',
            },
        ],
    }
}
