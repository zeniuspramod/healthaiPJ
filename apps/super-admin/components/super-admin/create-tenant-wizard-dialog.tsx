"use client";

import { TenantOnboardingWizard, WizardStep } from "./tenant-onboarding-wizard";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@healthai/ui";
import {
  BasicDetailsStep,
  ContactsStep,
  SpecialtiesStep,
  DatabaseConfigStep,
  LicensesStep,
  IntegrationsStep,
  AdministratorsStep,
  ReviewStep
} from "./wizard-steps";

interface CreateTenantWizardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (tenantId: string) => void;
}

const wizardSteps: WizardStep[] = [
  {
    id: 'basic-details',
    title: 'Basic Details',
    description: 'Organization information',
    optional: false,
    component: BasicDetailsStep
  },
  {
    id: 'contacts',
    title: 'Contacts',
    description: 'Contact information',
    optional: false,
    component: ContactsStep
  },
  {
    id: 'specialties',
    title: 'Specialties',
    description: 'Medical specialties',
    optional: true,
    component: SpecialtiesStep
  },
  {
    id: 'database',
    title: 'Database',
    description: 'Database configuration',
    optional: false,
    component: DatabaseConfigStep
  },
  {
    id: 'licenses',
    title: 'Licenses',
    description: 'License assignment',
    optional: true,
    component: LicensesStep
  },
  {
    id: 'integrations',
    title: 'Integrations',
    description: 'Integration setup',
    optional: true,
    component: IntegrationsStep
  },
  {
    id: 'administrators',
    title: 'Administrators',
    description: 'Tenant admins',
    optional: true,
    component: AdministratorsStep
  },
  {
    id: 'review',
    title: 'Review',
    description: 'Review and submit',
    optional: false,
    component: ReviewStep
  }
];

export function CreateTenantWizardDialog({
  open,
  onOpenChange,
  onSuccess
}: CreateTenantWizardDialogProps) {
  return (
    <TenantOnboardingWizard
      open={open}
      onOpenChange={onOpenChange}
      onSuccess={onSuccess}
      steps={wizardSteps}
    />
  );
}

