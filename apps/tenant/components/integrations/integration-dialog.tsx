"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const INTEGRATION_TYPES = ["EMAIL", "SMS", "VIDEO", "VOICE", "LLM"];

const PROVIDERS: Record<string, string[]> = {
    EMAIL: ["resend"],
    SMS: ["twilio"],
    VIDEO: ["daily"],
    VOICE: ["deepgram"],
    LLM: ["gemini"],
};

export function IntegrationDialog({ open, onOpenChange, onSuccess, initialData }: any) {
    const [formData, setFormData] = useState({
        name: "",
        type: "EMAIL",
        provider: "resend",
        priority: 0,
        config: {},
    });

    // Dynamic config fields based on provider
    const [configFields, setConfigFields] = useState<any>({});

    useEffect(() => {
        if (initialData) {
            setFormData({
                name: initialData.name,
                type: initialData.type,
                provider: initialData.provider,
                priority: initialData.priority,
                config: initialData.config || {},
            });
            setConfigFields(initialData.config || {});
        } else {
            setFormData({
                name: "",
                type: "EMAIL",
                provider: "resend",
                priority: 0,
                config: {},
            });
            setConfigFields({});
        }
    }, [initialData, open]);

    const handleTypeChange = (type: string) => {
        setFormData(prev => ({
            ...prev,
            type,
            provider: PROVIDERS[type]?.[0] || "",
            config: {}
        }));
        setConfigFields({});
    };

    const handleConfigChange = (key: string, value: string) => {
        setConfigFields((prev: any) => ({ ...prev, [key]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const payload = {
            ...formData,
            config: configFields
        };

        const url = initialData ? `/api/integrations/${initialData.id}` : "/api/integrations";
        const method = initialData ? "PUT" : "POST";

        await fetch(url, {
            method,
            body: JSON.stringify(payload),
        });

        onOpenChange(false);
        onSuccess();
    };

    const renderConfigInputs = () => {
        switch (formData.provider) {
            case "resend":
                return (
                    <>
                        <div className="grid gap-2">
                            <Label>API Key</Label>
                            <Input value={configFields.apiKey || ""} onChange={e => handleConfigChange("apiKey", e.target.value)} required />
                        </div>
                        <div className="grid gap-2">
                            <Label>Default From Email</Label>
                            <Input value={configFields.defaultFrom || ""} onChange={e => handleConfigChange("defaultFrom", e.target.value)} placeholder="Onboarding <onboarding@resend.dev>" />
                        </div>
                    </>
                );
            case "twilio":
                return (
                    <>
                        <div className="grid gap-2">
                            <Label>Account SID</Label>
                            <Input value={configFields.accountSid || ""} onChange={e => handleConfigChange("accountSid", e.target.value)} required />
                        </div>
                        <div className="grid gap-2">
                            <Label>Auth Token</Label>
                            <Input value={configFields.authToken || ""} type="password" onChange={e => handleConfigChange("authToken", e.target.value)} required />
                        </div>
                        <div className="grid gap-2">
                            <Label>From Number</Label>
                            <Input value={configFields.fromNumber || ""} onChange={e => handleConfigChange("fromNumber", e.target.value)} required />
                        </div>
                    </>
                );
            case "daily":
                return (
                    <div className="grid gap-2">
                        <Label>API Key</Label>
                        <Input value={configFields.apiKey || ""} onChange={e => handleConfigChange("apiKey", e.target.value)} required />
                    </div>
                );
            case "deepgram":
                return (
                    <div className="grid gap-2">
                        <Label>API Key</Label>
                        <Input value={configFields.apiKey || ""} onChange={e => handleConfigChange("apiKey", e.target.value)} required />
                    </div>
                );
            case "gemini":
                return (
                    <>
                        <div className="grid gap-2">
                            <Label>API Key</Label>
                            <Input value={configFields.apiKey || ""} onChange={e => handleConfigChange("apiKey", e.target.value)} required />
                        </div>
                        <div className="grid gap-2">
                            <Label>Model Name</Label>
                            <Input value={configFields.model || ""} onChange={e => handleConfigChange("model", e.target.value)} placeholder="gemini-1.5-flash" />
                        </div>
                    </>
                );
            default:
                return <p className="text-sm text-muted-foreground">No specific configuration for this provider.</p>;
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{initialData ? "Edit Integration" : "Add Integration"}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid gap-2">
                        <Label>Name</Label>
                        <Input
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="My Email Provider"
                            required
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label>Type</Label>
                            <Select value={formData.type} onValueChange={handleTypeChange} disabled={!!initialData}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {INTEGRATION_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid gap-2">
                            <Label>Provider</Label>
                            <Select
                                value={formData.provider}
                                onValueChange={(v) => setFormData({ ...formData, provider: v })}
                                disabled={!!initialData}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {(PROVIDERS[formData.type] || []).map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="p-4 border rounded-md space-y-4 bg-muted/50">
                        <h4 className="text-sm font-medium">Configuration</h4>
                        {renderConfigInputs()}
                    </div>

                    <div className="grid gap-2">
                        <Label>Priority (0-100)</Label>
                        <Input
                            type="number"
                            value={formData.priority}
                            onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) })}
                        />
                        <p className="text-xs text-muted-foreground">Higher priority integrations are used first.</p>
                    </div>

                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                        <Button type="submit">Save</Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
