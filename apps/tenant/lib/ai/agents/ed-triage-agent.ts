import { RuleEngine, isVitalSignUnstable } from "../layers/rule-engine";
import { PredictiveService } from "../layers/predictive-models";
import { LLMService } from "../layers/llm-service";
import { AgentContext, AgentResult, SafetyRule } from "../types";

const triageRules: SafetyRule[] = [
    {
        id: "critical_vitals",
        name: "Critical Vitals Check",
        description: "Immediate ESI 1 for critical vitals",
        severity: "critical",
        evaluate: async (context) => {
            const unstable = isVitalSignUnstable(context.vitals);
            return {
                passed: !unstable,
                reason: unstable ? "Critical vitals - Immediate Resuscitation" : undefined,
                ruleId: "critical_vitals",
                severity: "critical"
            };
        }
    }
];

export class EDTriageAgent {
    private ruleEngine = new RuleEngine(triageRules);
    private predictiveService = new PredictiveService();
    private llmService = new LLMService();

    async evaluate(context: AgentContext): Promise<AgentResult> {
        // 1. Critical Rule Check (ESI 1 Detection)
        const ruleResult = await this.ruleEngine.evaluate(context);
        if (!ruleResult.passed) {
            return {
                recommendation: { esiLevel: 1, category: "Resuscitation" },
                confidenceScore: 0.99,
                rationale: {
                    summary: "CRITICAL: Patient requires immediate life-saving intervention.",
                    factors: ["Unstable Vitals"],
                    evidence: ["Rule: critical_vitals triggered"]
                },
                riskLevel: "critical",
                metadata: {
                    agentVersion: "1.8",
                    generatedAt: new Date()
                }
            };
        }

        // 2. ESI Prediction
        const prediction = await this.predictiveService.getESIScore(context);

        // 3. LLM Explanation
        const explanation = await this.llmService.generateExplanation(context, prediction, ruleResult);

        return {
            recommendation: { esiLevel: prediction.score, category: "Urgent" },
            confidenceScore: prediction.probability,
            rationale: {
                summary: explanation.summary,
                factors: Object.keys(prediction.factors),
                evidence: explanation.suggestedActions
            },
            riskLevel: prediction.score <= 2 ? "high" : "medium",
            metadata: {
                agentVersion: "1.8",
                modelVersion: prediction.modelVersion,
                generatedAt: new Date()
            }
        };
    }
}
