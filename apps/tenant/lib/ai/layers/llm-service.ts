import { OpenAIProvider } from "@healthai/integrations"
import { AgentContext, LLMExplanation } from "../types"

export class LLMService {
  private provider: OpenAIProvider | null = null

  constructor() {
    // Initialize OpenAI provider if API key is available
    const apiKey = process.env.OPENAI_API_KEY
    if (apiKey) {
      this.provider = new OpenAIProvider({
        apiKey,
        organizationId: process.env.OPENAI_ORG_ID,
        model: process.env.OPENAI_MODEL || "gpt-4-turbo-preview",
        temperature: 0.7,
        maxTokens: 1000,
      })
    }
  }

  async generateExplanation(context: AgentContext, prediction: any, rules: any): Promise<LLMExplanation> {
    // Fallback to mock if no provider configured (for dev/demo safety)
    if (!this.provider) {
      console.warn("No OpenAI provider configured, using mock LLM response.")
      return this.getMockResponse(prediction)
    }

    try {
      const prompt = this.constructPrompt(context, prediction, rules)

      // Use the OpenAI provider from @healthai/integrations
      const response = await this.provider.generateCompletion(prompt, {
        temperature: 0.7,
        maxTokens: 1000,
      })

      // Parse the JSON response
      const content = JSON.parse(response)

      return {
        summary: content.summary || "Analysis complete.",
        clinicalRationale: content.clinicalRationale || "Based on the provided data.",
        patientFriendlyExplanation: content.patientFriendlyExplanation,
        suggestedActions: content.suggestedActions || [],
      }
    } catch (error) {
      console.error("LLM Generation Failed:", error)
      return this.getMockResponse(prediction)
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
      `
  }

  private getMockResponse(prediction: any): LLMExplanation {
    return {
      summary: "Based on the clinical data, the patient shows signs of stability but requires monitoring.",
      clinicalRationale: `The risk score of ${prediction?.score || "N/A"} indicates moderate risk. Key factors include recent vitals and history.`,
      patientFriendlyExplanation:
        "You are doing better, but we want to keep an eye on you for a bit longer to be safe.",
      suggestedActions: ["Monitor vitals every 4 hours", "Review medication list", "Schedule follow-up in 1 week"],
    }
  }
}
