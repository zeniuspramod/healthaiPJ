import { GoogleGenerativeAI } from '@google/generative-ai';
import { LLMGenerateOptions, LLMProviderAdapter } from '../../interfaces';

export class GeminiAdapter implements LLMProviderAdapter {
    private genAI: GoogleGenerativeAI;
    private modelName: string;

    constructor(apiKey: string, modelName: string = 'gemini-1.5-flash') {
        this.genAI = new GoogleGenerativeAI(apiKey);
        this.modelName = modelName;
    }

    async generateText(prompt: string, options?: LLMGenerateOptions): Promise<string> {
        try {
            const model = this.genAI.getGenerativeModel({ model: this.modelName });

            const generationConfig = {
                maxOutputTokens: options?.maxTokens,
                temperature: options?.temperature,
            };

            const result = await model.generateContent({
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
                generationConfig
            });
            const response = await result.response;
            return response.text();
        } catch (error) {
            console.error('Gemini Generate Text Error:', error);
            throw error;
        }
    }

    async chat(messages: { role: 'user' | 'model'; content: string }[], options?: LLMGenerateOptions): Promise<string> {
        try {
            const model = this.genAI.getGenerativeModel({ model: this.modelName });

            // Convert 'model' role to 'model' (Gemini SDK expects 'user' or 'model')
            // Actually Gemini SDK uses 'user' and 'model'.
            const history = messages.slice(0, -1).map(m => ({
                role: m.role,
                parts: [{ text: m.content }]
            }));

            const lastMessage = messages[messages.length - 1];

            const chat = model.startChat({
                history: history,
                generationConfig: {
                    maxOutputTokens: options?.maxTokens,
                    temperature: options?.temperature,
                }
            });

            const result = await chat.sendMessage(lastMessage.content);
            const response = await result.response;
            return response.text();
        } catch (error) {
            console.error('Gemini Chat Error:', error);
            throw error;
        }
    }
}
