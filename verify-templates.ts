import { CommunicationTemplateService } from './packages/services/src/platform/communication-template-service';

async function verify() {
    console.log("Starting Verification...");

    // Set up environment manually if needed
    process.env.MANAGEMENT_DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/healthai_super_admin";

    try {
        const template = await CommunicationTemplateService.createTemplate({
            name: "Test Email Template",
            type: "EMAIL",
            category: "verification",
            content: "Hello {{name}}, this is a test.",
            subject: "Test Subject",
            createdBy: "system-test"
        });

        console.log("Created Template:", template.id, template.name);

        const list = await CommunicationTemplateService.listTemplates({ type: "EMAIL" });
        console.log("List found:", list.length, "templates");

        const found = list.find(t => t.id === template.id);
        if (found) {
            console.log("✅ Verification Successful: Template created and listed.");
        } else {
            console.error("❌ Verification Failed: Template not found in list.");
        }

        // Clean up
        await CommunicationTemplateService.deleteTemplate(template.id);
        console.log("Cleaned up template.");

    } catch (e) {
        console.error("❌ Verification Failed with Error:", e);
    }
}

verify();
