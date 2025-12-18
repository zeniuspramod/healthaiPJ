import { VideoProviderAdapter, VideoRoomOptions } from '../../interfaces';

export class DailyAdapter implements VideoProviderAdapter {
    private apiKey: string;
    private baseUrl: string = 'https://api.daily.co/v1';

    constructor(apiKey: string) {
        this.apiKey = apiKey;
    }

    async createRoom(options?: VideoRoomOptions): Promise<{ url: string; name: string; token?: string }> {
        try {
            const body: any = {
                properties: {
                    exp: options?.exp || Math.floor(Date.now() / 1000) + 3600 // Default 1 hour
                }
            };

            const response = await fetch(`${this.baseUrl}/rooms`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify(body)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(`Daily API Error: ${data.error_info || response.statusText}`);
            }

            return {
                url: data.url,
                name: data.name
            };
        } catch (error) {
            console.error('Daily.co Create Room Error:', error);
            throw error;
        }
    }
}
