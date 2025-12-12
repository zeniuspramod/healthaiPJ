import { AgentContext, SafetyRule, RuleResult } from "../types";

export class RuleEngine {
    private rules: SafetyRule[];

    constructor(rules: SafetyRule[]) {
        this.rules = rules;
    }

    async evaluate(context: AgentContext): Promise<{ passed: boolean; violations: RuleResult[] }> {
        const results = await Promise.all(this.rules.map(rule => rule.evaluate(context)));

        const violations = results.filter(r => !r.passed);
        const criticalViolations = violations.filter(r => r.severity === 'critical');

        return {
            passed: criticalViolations.length === 0,
            violations
        };
    }
}

// Example Helper for common checks
export const isVitalSignUnstable = (vitals: any): boolean => {
    if (!vitals) return false;
    // Simple mock logic for instability
    if (vitals.heartRate > 120 || vitals.heartRate < 40) return true;
    if (vitals.oxygenSaturation < 90) return true;
    if (vitals.systolicBP < 90 || vitals.systolicBP > 180) return true;
    return false;
}
