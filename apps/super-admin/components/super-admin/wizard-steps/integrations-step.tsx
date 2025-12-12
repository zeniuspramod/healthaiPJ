"use client";

import { useEffect, useState } from "react";
import { StepProps, IntegrationAssignment } from "../tenant-onboarding-wizard";
import { Checkbox } from "@/components/ui";
import { Label } from "@/components/ui";
import { Loader2, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui";
import { Button } from "@/components/ui";
import { Alert, AlertDescription } from "@/components/ui";

interface IntegrationTemplate {
  id: string;
  name: string;
  provider: string;
  category: string;
  description: string;
  isPopular: boolean;
}

export function IntegrationsStep({ data, onChange }: StepProps) {
  const [templates, setTemplates] = useState<IntegrationTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await fetch('/api/integration-templates?pageSize=100');
      
      if (!response.ok) {
        throw new Error(`Failed to fetch integration templates: ${response.statusText}`);
      }
      
      const result = await response.json();
      
      // Handle both array response and object with templates property
      const templatesData = Array.isArray(result) ? result : (result.templates || []);
      
      // Ensure we have an array of templates
      if (Array.isArray(templatesData)) {
        setTemplates(templatesData);
      } else {
        console.warn('Invalid templates data received:', templatesData);
        setTemplates([]);
      }
    } catch (error) {
      console.error('Error fetching integration templates:', error);
      setError(error instanceof Error ? error.message : 'Failed to load integration templates');
    } finally {
      setIsLoading(false);
    }
  };

  const isTemplateSelected = (templateId: string) => {
    return data.integrations?.some(i => i.templateId === templateId) || false;
  };

  const toggleTemplate = (template: IntegrationTemplate) => {
    const currentIntegrations = data.integrations || [];
    const isSelected = isTemplateSelected(template.id);

    if (isSelected) {
      // Remove integration
      onChange({
        integrations: currentIntegrations.filter(i => i.templateId !== template.id)
      });
    } else {
      // Add integration
      const newIntegration: IntegrationAssignment = {
        templateId: template.id,
        name: template.name
      };
      onChange({
        integrations: [...currentIntegrations, newIntegration]
      });
    }
  };

  // Group templates by category - ensure templates is an array
  const groupedTemplates = (Array.isArray(templates) ? templates : []).reduce((acc, template) => {
    if (!acc[template.category]) {
      acc[template.category] = [];
    }
    acc[template.category].push(template);
    return acc;
  }, {} as Record<string, IntegrationTemplate[]>);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2 text-[#1E3A5F]">Integrations (Optional)</h3>
        <p className="text-sm text-muted-foreground">
          Select integration templates to assign to this tenant. You can skip this step and configure integrations later.
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>{error}</span>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={fetchTemplates}
              className="ml-4"
            >
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : !error && templates.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <p>No integration templates available.</p>
          <p className="text-xs mt-2">Integration templates can be created from the Integration Templates page.</p>
        </div>
      ) : !error && (
        <div className="space-y-6">
          {Object.entries(groupedTemplates).map(([category, categoryTemplates]) => (
            <div key={category}>
              <h4 className="font-medium mb-3 text-[#1E3A5F] capitalize">{category}</h4>
              <div className="grid grid-cols-2 gap-4">
                {categoryTemplates.map((template) => {
                  const isSelected = isTemplateSelected(template.id);

                  return (
                    <div key={template.id} className="flex items-start gap-3 p-4 border rounded-lg hover:bg-accent/50 transition-colors">
                      <Checkbox
                        id={template.id}
                        checked={isSelected}
                        onCheckedChange={() => toggleTemplate(template)}
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Label htmlFor={template.id} className="font-medium cursor-pointer">
                            {template.name}
                          </Label>
                          {template.isPopular && (
                            <Badge variant="secondary" className="text-xs">Popular</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">{template.description}</p>
                        <p className="text-xs text-muted-foreground mt-1">Provider: {template.provider}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {data.integrations && data.integrations.length > 0 && (
        <div className="text-sm text-muted-foreground">
          {data.integrations.length} {data.integrations.length === 1 ? 'integration' : 'integrations'} selected
        </div>
      )}
    </div>
  );
}
