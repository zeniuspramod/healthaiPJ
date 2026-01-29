import { getDiagnosticTenantContext } from "@healthai/database";

async function main() {
  const tenantId = "cmkwid8wm001cvo2zlhqb7v2p"; // Your tenant ID from the error
  console.log(`Fixing master agent for tenant: ${tenantId}`);

  try {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Find the agent with type 'master'
    const masterAgent = await db.agent.findFirst({
      where: {
        tenantId: tenantId,
        agentType: "master",
      },
    });

    if (!masterAgent) {
      console.log('No agent with type "master" found.');
      return;
    }

    console.log(`Found master agent: ${masterAgent.id} (${masterAgent.name})`);
    console.log(`Current isRouter: ${masterAgent.isRouter}`);
    console.log(`Current isActive: ${masterAgent.isActive}`);

    if (masterAgent.isRouter) {
      console.log("Agent is already a router. No changes needed.");
      return;
    }

    // Update isRouter to true
    const updated = await db.agent.update({
      where: { id: masterAgent.id },
      data: { isRouter: true },
    });

    console.log(`✅ Updated agent ${updated.id}`);
    console.log(`   Name: ${updated.name}`);
    console.log(`   isRouter: ${updated.isRouter}`);
    console.log(`   isActive: ${updated.isActive}`);
    console.log(`   agentType: ${updated.agentType}`);
  } catch (error) {
    console.error("Error fixing agent:", error);
  }
}

main();
