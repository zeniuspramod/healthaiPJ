export enum IntegrationType {
    EMAIL = 'EMAIL',
    SMS = 'SMS',
    VIDEO = 'VIDEO',
    VOICE = 'VOICE',
    LLM = 'LLM'
}

export enum IntegrationProvider {
    RESEND = 'resend',
    TWILIO = 'twilio',
    DAILY = 'daily',
    DEEPGRAM = 'deepgram',
    GEMINI = 'gemini'
}

// === Email ===
export interface EmailOptions {
    to: string | string[];
    subject: string;
    html: string;
    from?: string;
    replyTo?: string;
}

export interface EmailProviderAdapter {
    sendEmail(options: EmailOptions): Promise<{ success: boolean; messageId?: string; error?: any }>;
}

// === SMS ===
export interface SMSOptions {
    to: string;
    body: string;
}

export interface SMSProviderAdapter {
    sendSMS(options: SMSOptions): Promise<{ success: boolean; messageId?: string; error?: any }>;
}

// === Video ===
export interface VideoRoomOptions {
    maxParticipants?: number;
    exp?: number; // expiration in epoch seconds
}

export interface VideoProviderAdapter {
    createRoom(options?: VideoRoomOptions): Promise<{ url: string; name: string; token?: string }>;
}

// === LLM ===
export interface LLMGenerateOptions {
    temperature?: number;
    maxTokens?: number;
}

export interface LLMProviderAdapter {
    generateText(prompt: string, options?: LLMGenerateOptions): Promise<string>;
    chat(messages: { role: 'user' | 'model'; content: string }[], options?: LLMGenerateOptions): Promise<string>;
}

// === Voice ===
export interface VoiceProviderAdapter {
    // Simple STT/TTS for now
    textToSpeech(text: string): Promise<ArrayBuffer>;
}
