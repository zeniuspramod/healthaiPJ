"use client";

import { useState } from "react";
import { StepProps, ContactInfo } from "../tenant-onboarding-wizard";
import { Input } from "@/components/ui";
import { Label } from "@/components/ui";
import { Button } from "@/components/ui";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { Copy } from "lucide-react";

interface ContactFormProps {
  value: ContactInfo;
  onChange: (contact: ContactInfo) => void;
  required?: boolean;
  errors?: Record<string, string>;
}

function ContactForm({ value, onChange, required, errors = {} }: ContactFormProps) {
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>
            Name {required && <span className="text-destructive">*</span>}
          </Label>
          <Input
            value={value.name}
            onChange={(e) => onChange({ ...value, name: e.target.value })}
            placeholder="Full name"
            className={errors.name ? 'border-destructive' : ''}
          />
          {errors.name && (
            <p className="text-sm text-destructive">{errors.name}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label>Title</Label>
          <Input
            value={value.title || ''}
            onChange={(e) => onChange({ ...value, title: e.target.value })}
            placeholder="e.g., CEO, Administrator"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>
          Email {required && <span className="text-destructive">*</span>}
        </Label>
        <Input
          type="email"
          value={value.email}
          onChange={(e) => onChange({ ...value, email: e.target.value })}
          placeholder="email@example.com"
          className={errors.email ? 'border-destructive' : ''}
        />
        {errors.email && (
          <p className="text-sm text-destructive">{errors.email}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label>
          Phone {required && <span className="text-destructive">*</span>}
        </Label>
        <Input
          value={value.phone}
          onChange={(e) => onChange({ ...value, phone: e.target.value })}
          placeholder="+1 (555) 123-4567"
          className={errors.phone ? 'border-destructive' : ''}
        />
        {errors.phone && (
          <p className="text-sm text-destructive">{errors.phone}</p>
        )}
      </div>
    </div>
  );
}

export function ContactsStep({ data, onChange }: StepProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const copyFromPrimary = (target: 'admin' | 'billing') => {
    const copiedContact = { ...data.primaryContact };
    
    if (target === 'admin') {
      onChange({ adminContact: copiedContact });
    } else {
      onChange({ billingContact: copiedContact });
    }
  };

  const getPrimaryErrors = () => ({
    name: errors['primary.name'],
    email: errors['primary.email'],
    phone: errors['primary.phone']
  });

  const getAdminErrors = () => ({
    name: errors['admin.name'],
    email: errors['admin.email'],
    phone: errors['admin.phone']
  });

  const getBillingErrors = () => ({
    name: errors['billing.name'],
    email: errors['billing.email'],
    phone: errors['billing.phone']
  });

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2 text-[#1E3A5F]">Contact Information</h3>
        <p className="text-sm text-muted-foreground">
          Provide contact details for the organization. Primary contact is required.
        </p>
      </div>

      {/* Primary Contact */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Primary Contact <span className="text-destructive">*</span>
          </CardTitle>
          <CardDescription>
            Main point of contact for the organization
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ContactForm
            value={data.primaryContact}
            onChange={(contact) => onChange({ primaryContact: contact })}
            required
            errors={getPrimaryErrors()}
          />
        </CardContent>
      </Card>

      {/* Admin Contact */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Admin Contact</CardTitle>
              <CardDescription>
                Administrative contact for system management
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => copyFromPrimary('admin')}
              className="flex items-center gap-2"
            >
              <Copy className="h-4 w-4" />
              Copy from Primary
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <ContactForm
            value={data.adminContact || { name: '', email: '', phone: '', title: '' }}
            onChange={(contact) => onChange({ adminContact: contact })}
            errors={getAdminErrors()}
          />
        </CardContent>
      </Card>

      {/* Billing Contact */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Billing Contact</CardTitle>
              <CardDescription>
                Contact for billing and payment matters
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => copyFromPrimary('billing')}
              className="flex items-center gap-2"
            >
              <Copy className="h-4 w-4" />
              Copy from Primary
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <ContactForm
            value={data.billingContact || { name: '', email: '', phone: '', title: '' }}
            onChange={(contact) => onChange({ billingContact: contact })}
            errors={getBillingErrors()}
          />
        </CardContent>
      </Card>

    </div>
  );
}
