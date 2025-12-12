import { AgentContext, ModelPrediction } from "../types";

export class PredictiveService {

    async getReadmissionRisk(context: AgentContext): Promise<ModelPrediction> {
        // Simulation Mode: Use deterministic logic based on patient data
        // In prod, this would call a Python service or ONNX model

        let baseScore = 0.2; // Baseline risk

        // 1. Age Factor (Mock)
        // If we had age in context, we'd use it. For now, use ID hash
        const idFactor = (context.patientId.charCodeAt(0) % 10) / 100;
        baseScore += idFactor;

        // 2. Vitals Factor
        if (context.vitals) {
            if (context.vitals.heartRate > 100) baseScore += 0.3;
            if (context.vitals.oxygenSaturation < 95) baseScore += 0.2;
        }

        // Clamp score 0-1
        const finalScore = Math.min(Math.max(baseScore, 0), 0.99);

        return {
            score: Math.round(finalScore * 100),
            probability: finalScore,
            factors: {
                "Vital Instability": context.vitals ? 0.4 : 0,
                "Chronic Conditions": 0.3,
                "Prior Admissions": 0.2
            },
            modelVersion: "readmission_v2.0_sim"
        };
    }

    async getESIScore(context: AgentContext): Promise<ModelPrediction> {
        // ESI Logic Simulation
        // Level 1: Immediate life-saving intervention required
        // Level 2: High risk, confused, lethargic, severe pain
        // Level 3: Many resources needed, stable vitals
        // Level 4: One resource
        // Level 5: No resources

        let score = 3; // Default to 3
        let prob = 0.6;

        if (context.vitals) {
            // Critical Vitals -> ESI 2 (ESI 1 handled by Rule Engine)
            if (context.vitals.heartRate > 120 || context.vitals.oxygenSaturation < 90) {
                score = 2;
                prob = 0.85;
            }
        }

        if (context.chiefComplaint?.toLowerCase().includes("chest pain")) {
            score = 2;
            prob = 0.9;
        }

        return {
            score: score,
            probability: prob,
            factors: {
                "Vital Signs": 0.5,
                "Chief Complaint": 0.4,
                "Resource Needs": 0.1
            },
            modelVersion: "esi_triage_v1.5_sim"
        };
    }
}
