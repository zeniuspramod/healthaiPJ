export interface AgentContext {
    patientId: string;
    encounterId?: string;
    tenantId: string;
    userRole?: string;
    [key: string]: any;
}

export interface AgentResult {
    recommendation: any;
    confidenceScore: number;
    rationale: {
        summary: string;
        factors: string[];
        evidence: string[];
    };
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    metadata: {
        agentVersion: string;
        modelVersion?: string;
        generatedAt: Date;
    };
}

export interface SafetyRule {
    id: string;
    name: string;
    description: string;
    severity: 'warning' | 'critical'; // critical rules block the action
    evaluate: (context: AgentContext) => Promise<RuleResult>;
}

export interface RuleResult {
    passed: boolean;
    reason?: string;
    ruleId: string;
    severity: 'warning' | 'critical';
}

export interface ModelPrediction {
    score: number;
    probability: number;
    factors: { [key: string]: number }; // Feature importance
    modelVersion: string;
}

export interface LLMExplanation {
    summary: string;
    clinicalRationale: string;
    patientFriendlyExplanation?: string;
    suggestedActions: string[];
}
