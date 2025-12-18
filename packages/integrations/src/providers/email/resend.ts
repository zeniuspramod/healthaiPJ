import { Resend } from 'resend';
import { EmailOptions, EmailProviderAdapter } from '../../interfaces';

export class ResendAdapter implements EmailProviderAdapter {
    private client: Resend;
    private defaultFrom: string;

    constructor(apiKey: string, defaultFrom: string = 'HealthAI <onboarding@resend.dev>') {
        this.client = new Resend(apiKey);
        this.defaultFrom = defaultFrom;
    }

    async sendEmail(options: EmailOptions) {
        try {
            const { to, subject, html, from, replyTo } = options;

            const data = await this.client.emails.send({
                from: from || this.defaultFrom,
                to,
                subject,
                html,
                reply_to: replyTo,
            });

            if (data.error) {
                console.error('Resend Error:', data.error);
                return { success: false, error: data.error };
            }

            return { success: true, messageId: data.data?.id };
        } catch (error) {
            console.error('Resend Exception:', error);
            return { success: false, error };
        }
    }
}
