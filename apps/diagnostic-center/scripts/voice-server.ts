import { WebSocketServer } from "ws";
import { createServer } from "http";
import {
  VoiceAgentOrchestrator,
  ToolRegistry,
  createTools,
  UnifiedAppointmentService,
} from "@healthai/services";
import { getDiagnosticTenantContext } from "@healthai/database";

// Configuration
// Configuration
const PORT = 8080;
// Note: Integrations are now fetched dynamically per tenant

const server = createServer();
const wss = new WebSocketServer({ server });

console.log(`[Voice Server] Starting on port ${PORT}...`);

wss.on("connection", async (ws, req) => {
  console.log("[Voice Server] New Connection");

  // Extract Tenant ID from query params or subdomain if possible,
  // For this PoC/Dev, we might hardcode or pass it in the stream URL params
  // url: wss://.../?tenantId=...
  const url = new URL(req.url || "", `http://${req.headers.host}`);
  const tenantId = url.searchParams.get("tenantId");

  if (!tenantId) {
    console.error("[Voice Server] Missing tenantId in connection URL");
    ws.close();
    return;
  }

  // Initialize Services for this connection
  const { db } = await getDiagnosticTenantContext(tenantId);

  // Create Adapter for Voice Tools
  const appointmentServiceAdapter = {
    getAvailableSlots: async (doctorId: string, date: Date) => {
      // Use UnifiedAppointmentService.getAvailableSlotsGeneric
      // Note: This returns capacity blocks, not doctor-specific slots
      return UnifiedAppointmentService.getAvailableSlotsGeneric(
        tenantId,
        "consultation", // DEFAULT service type
        date,
      );
    },
    confirmAppointment: async (appointmentId: string) => {
      return UnifiedAppointmentService.confirmAppointment(
        tenantId,
        appointmentId,
      );
    },
    findActiveAppointmentByPhone: async (phoneNumber: string) => {
      return UnifiedAppointmentService.findActiveAppointmentByPhone(
        tenantId,
        phoneNumber,
      );
    },
  };

  // Initialize Tools
  const toolRegistry = new ToolRegistry();
  const tools = createTools(appointmentServiceAdapter);
  tools.forEach((t) => toolRegistry.register(t));

  // Fetch Deepgram Integration
  const { IntegrationConfigurationService, decryptConfig } =
    await import("@healthai/services");

  const deepgramIntegration =
    await IntegrationConfigurationService.getIntegration(tenantId, "deepgram");

  if (!deepgramIntegration) {
    console.error(
      `[Voice Server] Deepgram integration not found or inactive for tenant ${tenantId}`,
    );
    ws.close();
    return;
  }

  let deepgramApiKey = "";
  try {
    const config = decryptConfig(deepgramIntegration.config as string);
    deepgramApiKey = config.apiKey;
  } catch (e) {
    console.error("[Voice Server] Failed to decrypt Deepgram config", e);
    ws.close();
    return;
  }

  // Initialize Orchestrator
  const orchestrator = new VoiceAgentOrchestrator(deepgramApiKey, toolRegistry);

  // Fetch Agent Config from DB
  const agentConfig = await db.voiceAgentConfig.findUnique({
    where: { tenantId },
  });

  if (!agentConfig || !agentConfig.isActive) {
    console.log(
      `[Voice Server] Agent not found or inactive for tenant ${tenantId}`,
    );
    ws.close();
    return;
  }

  // Handle the Connection
  orchestrator.handleConnection(ws, {
    systemPrompt: agentConfig.systemPrompt,
    voiceId: agentConfig.voiceId,
    // allowedTools: agentConfig.allowedTools // Filter tools if needed
  });
});

server.listen(PORT, () => {
  console.log(`[Voice Server] Listening on port ${PORT}`);
});
