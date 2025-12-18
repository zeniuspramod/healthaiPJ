"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Trash2, Edit } from "lucide-react";
import { useState } from "react";
import { IntegrationDialog } from "./integration-dialog";

export function IntegrationList({ integrations, onUpdate }: { integrations: any[], onUpdate: () => void }) {
    const [editingIntegration, setEditingIntegration] = useState<any | null>(null);

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this integration?")) return;

        await fetch(`/api/integrations/${id}`, { method: "DELETE" });
        onUpdate();
    };

    const toggleStatus = async (integration: any) => {
        await fetch(`/api/integrations/${integration.id}`, {
            method: "PUT",
            body: JSON.stringify({ ...integration, isEnabled: !integration.isEnabled }),
        });
        onUpdate();
    };

    if (integrations.length === 0) {
        return (
            <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                    No integrations configured yet.
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {integrations.map((integration) => (
                <Card key={integration.id}>
                    <CardHeader className="pb-2">
                        <div className="flex justify-between items-start">
                            <div>
                                <CardTitle className="text-lg">{integration.name}</CardTitle>
                                <CardDescription className="capitalize">{integration.provider.toLowerCase()}</CardDescription>
                            </div>
                            <Badge variant="outline">{integration.type}</Badge>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-muted-foreground">Priority: {integration.priority}</span>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-muted-foreground">{integration.isEnabled ? "Active" : "Inactive"}</span>
                                    <Switch
                                        checked={integration.isEnabled}
                                        onCheckedChange={() => toggleStatus(integration)}
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <Button variant="ghost" size="icon" onClick={() => setEditingIntegration(integration)}>
                                    <Edit className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => handleDelete(integration.id)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            ))}

            {editingIntegration && (
                <IntegrationDialog
                    open={!!editingIntegration}
                    onOpenChange={(open) => !open && setEditingIntegration(null)}
                    initialData={editingIntegration}
                    onSuccess={() => {
                        setEditingIntegration(null);
                        onUpdate();
                    }}
                />
            )}
        </div>
    );
}
