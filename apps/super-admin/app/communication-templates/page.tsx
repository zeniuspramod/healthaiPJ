import { CommunicationTemplateManager } from "./template-manager"
import { SuperAdminLayout } from "../../components/super-admin-layout"

export const metadata = {
    title: "Communication Templates | HealthAI Super Admin",
    description: "Manage system-wide communication templates for Email, SMS, WhatsApp, and Voice."
}

export default function CommunicationTemplatesPage() {
    return (
        <SuperAdminLayout>
            {/* Negative margin to counteract default layout padding if necessary, or just a wrapper */}
            <div className="-m-8 h-[calc(100vh-65px)]">
                <CommunicationTemplateManager />
            </div>
        </SuperAdminLayout>
    )
}
