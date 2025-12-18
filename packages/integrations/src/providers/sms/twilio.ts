import twilio from 'twilio';
import { SMSOptions, SMSProviderAdapter } from '../../interfaces';

export class TwilioAdapter implements SMSProviderAdapter {
    private client: twilio.Twilio;
    private fromNumber: string;

    constructor(accountSid: string, authToken: string, fromNumber: string) {
        this.client = twilio(accountSid, authToken);
        this.fromNumber = fromNumber;
    }

    async sendSMS(options: SMSOptions) {
        try {
            const message = await this.client.messages.create({
                body: options.body,
                from: this.fromNumber,
                to: options.to,
            });

            return { success: true, messageId: message.sid };
        } catch (error) {
            console.error('Twilio Error:', error);
            return { success: false, error };
        }
    }
}
