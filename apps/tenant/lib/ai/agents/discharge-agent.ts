import { RuleEngine, isVitalSignUnstable } from "../layers/rule-engine";
import { PredictiveService } from "../layers/predictive-models";
import { LLMService } from "../layers/llm-service";
import { AgentContext, AgentResult, SafetyRule } from "../types";

const safetyRules: SafetyRule[] = [
    {
        id: "vital_stability",
        name: "Vital Sign Stability",
        description: "Patient must have stable vitals for 24h",
        severity: "critical",
        evaluate: async (context) => {
            // Mock check - in real app, query DB for last 24h vitals
            const unstable = isVitalSignUnstable(context.vitals);
            return {
                passed: !unstable,
                reason: unstable ? "Unstable vitals detected" : undefined,
                ruleId: "vital_stability",
                severity: "critical"
            };
        }
    }
];

export class DischargeAgent {
    private ruleEngine = new RuleEngine(safetyRules);
    private predictiveService = new PredictiveService();
    private llmService = new LLMService();

    async evaluate(context: AgentContext): Promise<AgentResult> {
        // 1. Safety Check
        const safetyResult = await this.ruleEngine.evaluate(context);
        if (!safetyResult.passed) {
            return {
                recommendation: { status: "DEFERRED", reason: "Safety Rules Failed" },
                confidenceScore: 1.0,
                rationale: {
                    summary: "Discharge deferred due to safety violations.",
                    factors: safetyResult.violations.map(v => v.reason || "Unknown safety issue"),
                    evidence: []
                },
                riskLevel: "critical",
                metadata: {
                    agentVersion: "2.1",
                    generatedAt: new Date()
                }
            };
        }

        // 2. Risk Prediction
        const risk = await this.predictiveService.getReadmissionRisk(context);

        // 3. LLM Rationale
        const explanation = await this.llmService.generateExplanation(context, risk, safetyResult);

        // 4. Final Recommendation Logic
        let status = "READY";
        if (risk.score > 70) status = "REVIEW_REQUIRED"; // High risk

        return {
            recommendation: { status, targetDate: new Date(Date.now() + 86400000) }, // +1 day
            confidenceScore: risk.probability,
            rationale: {
                summary: explanation.summary,
                factors: Object.keys(risk.factors),
                evidence: explanation.suggestedActions
            },
            riskLevel: risk.score > 70 ? "high" : "low",
            metadata: {
                agentVersion: "2.1",
                modelVersion: risk.modelVersion,
                generatedAt: new Date()
            }
        };
    }
}
