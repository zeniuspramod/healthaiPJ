"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { IntegrationDialog } from "@/components/integrations/integration-dialog";
import { IntegrationList } from "@/components/integrations/integration-list";

export default function IntegrationsPage() {
    const [integrations, setIntegrations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const fetchIntegrations = async () => {
        try {
            const res = await fetch("/api/integrations");
            const data = await res.json();
            setIntegrations(data);
        } catch (error) {
            console.error("Failed to fetch integrations", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchIntegrations();
    }, []);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Integrations</h2>
                    <p className="text-muted-foreground">
                        Manage your third-party integrations (Email, SMS, Video, LLM, Voice).
                    </p>
                </div>
                <Button onClick={() => setIsDialogOpen(true)}>
                    <Plus className="mr-2 h-4 w-4" /> Add Integration
                </Button>
            </div>

            <IntegrationList
                integrations={integrations}
                onUpdate={fetchIntegrations}
            />

            <IntegrationDialog
                open={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                onSuccess={fetchIntegrations}
            />
        </div>
    );
}
