-- AlterTable
ALTER TABLE "campaigns" ADD COLUMN     "agentId" TEXT,
ADD COLUMN     "voiceAnswered" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "voiceCallCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "voiceCompleted" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "voiceDuration" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "voiceScript" TEXT;

-- CreateTable
CREATE TABLE "voice_agent_configs" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "agentName" TEXT NOT NULL DEFAULT 'HealthAI Assistant',
    "systemPrompt" TEXT NOT NULL,
    "voiceId" TEXT NOT NULL DEFAULT 'aura-asteria-en',
    "allowedTools" JSONB NOT NULL DEFAULT '[]',
    "firstMessage" TEXT DEFAULT 'Hello! How can I help you today?',
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "voice_agent_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "agents" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "agentType" TEXT NOT NULL,
    "channels" TEXT[],
    "voiceConfig" JSONB,
    "chatConfig" JSONB,
    "whatsappConfig" JSONB,
    "emailConfig" JSONB,
    "systemPrompt" TEXT NOT NULL,
    "allowedTools" JSONB NOT NULL DEFAULT '[]',
    "isRouter" BOOLEAN NOT NULL DEFAULT false,
    "routingRules" JSONB,
    "maxTurns" INTEGER DEFAULT 50,
    "fallbackMessage" TEXT,
    "isOutbound" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "agent_handoffs" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "fromAgentId" TEXT NOT NULL,
    "toAgentId" TEXT NOT NULL,
    "intent" TEXT,
    "keywords" TEXT[],
    "confidence" DOUBLE PRECISION NOT NULL DEFAULT 0.7,
    "handoffMessage" TEXT,
    "returnToMaster" BOOLEAN NOT NULL DEFAULT true,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agent_handoffs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conversations" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "channelId" TEXT,
    "userId" TEXT,
    "contactPhone" TEXT,
    "contactEmail" TEXT,
    "contactName" TEXT,
    "agentId" TEXT,
    "agentPath" JSONB,
    "campaignId" TEXT,
    "status" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "duration" INTEGER,
    "messageCount" INTEGER NOT NULL DEFAULT 0,
    "outcome" JSONB,
    "sentiment" TEXT,
    "summary" TEXT,
    "provider" TEXT,
    "providerId" TEXT,
    "estimatedCost" DOUBLE PRECISION,
    "metadata" JSONB,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conversation_messages" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "contentType" TEXT NOT NULL DEFAULT 'text',
    "channel" TEXT NOT NULL,
    "channelData" JSONB,
    "toolCalls" JSONB,
    "toolResults" JSONB,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conversation_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "voice_agent_configs_tenantId_key" ON "voice_agent_configs"("tenantId");

-- CreateIndex
CREATE INDEX "voice_agent_configs_tenantId_idx" ON "voice_agent_configs"("tenantId");

-- CreateIndex
CREATE INDEX "agents_tenantId_agentType_idx" ON "agents"("tenantId", "agentType");

-- CreateIndex
CREATE INDEX "agents_tenantId_isActive_idx" ON "agents"("tenantId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "agents_tenantId_slug_key" ON "agents"("tenantId", "slug");

-- CreateIndex
CREATE INDEX "agent_handoffs_tenantId_idx" ON "agent_handoffs"("tenantId");

-- CreateIndex
CREATE INDEX "agent_handoffs_fromAgentId_idx" ON "agent_handoffs"("fromAgentId");

-- CreateIndex
CREATE INDEX "agent_handoffs_toAgentId_idx" ON "agent_handoffs"("toAgentId");

-- CreateIndex
CREATE INDEX "conversations_tenantId_channel_idx" ON "conversations"("tenantId", "channel");

-- CreateIndex
CREATE INDEX "conversations_tenantId_status_idx" ON "conversations"("tenantId", "status");

-- CreateIndex
CREATE INDEX "conversations_tenantId_startedAt_idx" ON "conversations"("tenantId", "startedAt");

-- CreateIndex
CREATE INDEX "conversations_agentId_idx" ON "conversations"("agentId");

-- CreateIndex
CREATE INDEX "conversations_campaignId_idx" ON "conversations"("campaignId");

-- CreateIndex
CREATE INDEX "conversations_channelId_idx" ON "conversations"("channelId");

-- CreateIndex
CREATE INDEX "conversations_contactPhone_idx" ON "conversations"("contactPhone");

-- CreateIndex
CREATE INDEX "conversations_contactEmail_idx" ON "conversations"("contactEmail");

-- CreateIndex
CREATE INDEX "conversation_messages_conversationId_idx" ON "conversation_messages"("conversationId");

-- CreateIndex
CREATE INDEX "conversation_messages_createdAt_idx" ON "conversation_messages"("createdAt");

-- CreateIndex
CREATE INDEX "campaigns_agentId_idx" ON "campaigns"("agentId");

-- AddForeignKey
ALTER TABLE "agent_handoffs" ADD CONSTRAINT "agent_handoffs_fromAgentId_fkey" FOREIGN KEY ("fromAgentId") REFERENCES "agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agent_handoffs" ADD CONSTRAINT "agent_handoffs_toAgentId_fkey" FOREIGN KEY ("toAgentId") REFERENCES "agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "agents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_messages" ADD CONSTRAINT "conversation_messages_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "agents"("id") ON DELETE SET NULL ON UPDATE CASCADE;
