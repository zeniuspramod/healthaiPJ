import { createClient, DeepgramClient } from '@deepgram/sdk';
import { VoiceProviderAdapter } from '../../interfaces';

export class DeepgramAdapter implements VoiceProviderAdapter {
    private client: DeepgramClient;

    constructor(apiKey: string) {
        this.client = createClient(apiKey);
    }

    async textToSpeech(text: string): Promise<ArrayBuffer> {
        try {
            const response = await this.client.speak.request(
                { text },
                {
                    model: 'aura-asteria-en',
                    encoding: 'linear16',
                    container: 'wav',
                }
            );

            const stream = await response.getStream();
            if (!stream) {
                throw new Error('Deepgram: Failed to get audio stream');
            }

            const buffer = await this.streamToArrayBuffer(stream);
            return buffer;

        } catch (error) {
            console.error('Deepgram TTS Error:', error);
            throw error;
        }
    }

    private async streamToArrayBuffer(stream: ReadableStream): Promise<ArrayBuffer> {
        const reader = stream.getReader();
        const chunks = [];
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
        }

        const length = chunks.reduce((acc, chunk) => acc + chunk.length, 0);
        const result = new Uint8Array(length);
        let offset = 0;
        for (const chunk of chunks) {
            result.set(chunk, offset);
            offset += chunk.length;
        }
        return result.buffer;
    }
}
