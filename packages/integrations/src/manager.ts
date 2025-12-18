import { PrismaClient, Integration } from '@prisma/client';
import {
    EmailProviderAdapter,
    SMSProviderAdapter,
    VideoProviderAdapter,
    LLMProviderAdapter,
    VoiceProviderAdapter,
    IntegrationType,
    IntegrationProvider
} from './interfaces';
import { ResendAdapter } from './providers/email/resend';
import { TwilioAdapter } from './providers/sms/twilio';
import { DailyAdapter } from './providers/video/daily';
import { GeminiAdapter } from './providers/llm/gemini';
import { DeepgramAdapter } from './providers/voice/deepgram';

export class IntegrationManager {
    private prisma: PrismaClient;

    constructor(prismaClient: PrismaClient) {
        this.prisma = prismaClient;
    }

    async getEmailProvider(tenantId: string): Promise<EmailProviderAdapter | null> {
        const config = await this.getIntegrationConfig(tenantId, IntegrationType.EMAIL);
        if (!config) return null;

        if (config.provider === IntegrationProvider.RESEND) {
            const apiKey = (config.config as any).apiKey;
            const defaultFrom = (config.config as any).defaultFrom;
            return new ResendAdapter(apiKey, defaultFrom);
        }

        return null;
    }

    async getSMSProvider(tenantId: string): Promise<SMSProviderAdapter | null> {
        const config = await this.getIntegrationConfig(tenantId, IntegrationType.SMS);
        if (!config) return null;

        if (config.provider === IntegrationProvider.TWILIO) {
            const { accountSid, authToken, fromNumber } = config.config as any;
            return new TwilioAdapter(accountSid, authToken, fromNumber);
        }

        return null;
    }

    async getVideoProvider(tenantId: string): Promise<VideoProviderAdapter | null> {
        const config = await this.getIntegrationConfig(tenantId, IntegrationType.VIDEO);
        if (!config) return null;

        if (config.provider === IntegrationProvider.DAILY) {
            const apiKey = (config.config as any).apiKey;
            return new DailyAdapter(apiKey);
        }

        return null;
    }

    async getLLMProvider(tenantId: string): Promise<LLMProviderAdapter | null> {
        const config = await this.getIntegrationConfig(tenantId, IntegrationType.LLM);
        if (!config) return null;

        if (config.provider === IntegrationProvider.GEMINI) {
            const { apiKey, model } = config.config as any;
            return new GeminiAdapter(apiKey, model);
        }

        return null;
    }

    async getVoiceProvider(tenantId: string): Promise<VoiceProviderAdapter | null> {
        const config = await this.getIntegrationConfig(tenantId, IntegrationType.VOICE);
        if (!config) return null;

        if (config.provider === IntegrationProvider.DEEPGRAM) {
            const apiKey = (config.config as any).apiKey;
            return new DeepgramAdapter(apiKey);
        }

        return null;
    }

    private async getIntegrationConfig(tenantId: string, type: IntegrationType): Promise<Integration | null> {
        const integrations = await this.prisma.integration.findMany({
            where: {
                tenantId,
                type,
                isEnabled: true
            },
            orderBy: {
                priority: 'desc'
            },
            take: 1
        });

        return integrations.length > 0 ? integrations[0] : null;
    }
}
