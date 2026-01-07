"use client";

import { TenantOnboardingWizard, WizardStep, TenantFormData } from "./tenant-onboarding-wizard";
import {
  BasicDetailsStep,
  DatabaseConfigStep,
  AdministratorsStep,
  ReviewStep
} from "./wizard-steps";

interface CreateTenantWizardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (tenantId: string) => void;
  initialData?: Partial<TenantFormData>;
}

const wizardSteps: WizardStep[] = [
  {
    id: 'organization-profile',
    title: 'Organization Profile',
    description: 'Basic info & contacts',
    optional: false,
    component: BasicDetailsStep
  },
  {
    id: 'platform-configuration',
    title: 'Platform Configuration',
    description: 'Deployment & subscription',
    optional: false,
    component: DatabaseConfigStep
  },
  {
    id: 'administrators',
    title: 'Administrator',
    description: 'Tenant admin access',
    optional: false,
    component: AdministratorsStep
  },
  {
    id: 'review',
    title: 'Review',
    description: 'Review and confirm',
    optional: false,
    component: ReviewStep
  }
];

export function CreateTenantWizardDialog({
  open,
  onOpenChange,
  onSuccess,
  initialData
}: CreateTenantWizardDialogProps) {
  return (
    <TenantOnboardingWizard
      open={open}
      onOpenChange={onOpenChange}
      onSuccess={onSuccess}
      steps={wizardSteps}
      initialData={initialData}
    />
  );
}
