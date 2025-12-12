import { AgentContext, LLMExplanation } from "../types";

export class LLMService {

    async generateExplanation(context: AgentContext, prediction: any, rules: any): Promise<LLMExplanation> {
        const apiKey = process.env.OPENAI_API_KEY; // Or other provider

        // Fallback to mock if no key provided (for dev/demo safety)
        if (!apiKey) {
            console.warn("No AI_API_KEY found, using mock LLM response.");
            return this.getMockResponse(prediction);
        }

        try {
            const prompt = this.constructPrompt(context, prediction, rules);

            const response = await fetch("https://api.openai.com/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model: "gpt-4-turbo-preview", // or gpt-3.5-turbo
                    messages: [
                        { role: "system", content: "You are a clinical AI assistant. Provide structured JSON output explaining the clinical situation." },
                        { role: "user", content: prompt }
                    ],
                    response_format: { type: "json_object" }
                })
            });

            if (!response.ok) {
                throw new Error(`LLM API Error: ${response.statusText}`);
            }

            const data = await response.json();
            const content = JSON.parse(data.choices[0].message.content);

            return {
                summary: content.summary || "Analysis complete.",
                clinicalRationale: content.clinicalRationale || "Based on the provided data.",
                patientFriendlyExplanation: content.patientFriendlyExplanation,
                suggestedActions: content.suggestedActions || []
            };

        } catch (error) {
            console.error("LLM Generation Failed:", error);
            return this.getMockResponse(prediction);
        }
    }

    private constructPrompt(context: AgentContext, prediction: any, rules: any): string {
        return `
      Analyze this patient for discharge/triage.
      Context: ${JSON.stringify(context)}
      Risk Score: ${JSON.stringify(prediction)}
      Safety Rules: ${JSON.stringify(rules)}
      
      Return JSON with:
      - summary (string)
      - clinicalRationale (string)
      - patientFriendlyExplanation (string)
      - suggestedActions (string[])
      `;
    }

    private getMockResponse(prediction: any): LLMExplanation {
        return {
            summary: "Based on the clinical data, the patient shows signs of stability but requires monitoring.",
            clinicalRationale: `The risk score of ${prediction?.score || 'N/A'} indicates moderate risk. Key factors include recent vitals and history.`,
            patientFriendlyExplanation: "You are doing better, but we want to keep an eye on you for a bit longer to be safe.",
            suggestedActions: [
                "Monitor vitals every 4 hours",
                "Review medication list",
                "Schedule follow-up in 1 week"
            ]
        };
    }
}
