import { RuleEngine } from "../layers/rule-engine";
import { AgentContext, AgentResult, SafetyRule } from "../types";

const infectionRules: SafetyRule[] = [
    {
        id: "infection_isolation",
        name: "Infection Control Isolation",
        description: "Infectious patients must be in isolation",
        severity: "critical",
        evaluate: async (context) => {
            // Mock logic: if patient has 'infection' tag, bed must be 'isolation'
            if (context.patientTags?.includes("infectious") && !context.targetBed?.isIsolation) {
                return {
                    passed: false,
                    reason: "Infectious patient requires isolation bed",
                    ruleId: "infection_isolation",
                    severity: "critical"
                };
            }
            return { passed: true, ruleId: "infection_isolation", severity: "critical" };
        }
    }
];

export class BedManagementAgent {
    private ruleEngine = new RuleEngine(infectionRules);

    async evaluate(context: AgentContext): Promise<AgentResult> {
        // 1. Infection Control Check
        const ruleResult = await this.ruleEngine.evaluate(context);

        if (!ruleResult.passed) {
            return {
                recommendation: { allowed: false, reason: "Infection Control Violation" },
                confidenceScore: 1.0,
                rationale: {
                    summary: "Bed assignment rejected due to safety protocols.",
                    factors: ruleResult.violations.map(v => v.reason || "Unknown"),
                    evidence: []
                },
                riskLevel: "high",
                metadata: {
                    agentVersion: "2.0",
                    generatedAt: new Date()
                }
            };
        }

        // 2. Optimization (Mock)
        // In real app, check unit specialty, distance, staffing, etc.

        return {
            recommendation: { allowed: true, bedId: context.targetBed?.id || "suggested-bed-123" },
            confidenceScore: 0.85,
            rationale: {
                summary: "Bed assignment is appropriate and safe.",
                factors: ["Specialty Match", "Capacity Available"],
                evidence: []
            },
            riskLevel: "low",
            metadata: {
                agentVersion: "2.0",
                generatedAt: new Date()
            }
        };
    }
}
