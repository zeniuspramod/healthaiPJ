"use client";

import { useState } from "react";
import { StepProps, TenantAdminInfo } from "../tenant-onboarding-wizard";
import {
  Button,
  Input,
  Label,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@healthai/ui"
import { Plus, Trash2 } from "lucide-react";

export function AdministratorsStep({ data, onChange }: StepProps) {
  const [newAdmin, setNewAdmin] = useState<TenantAdminInfo>({
    firstName: '',
    lastName: '',
    email: '',
    phone: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePhone = (phone: string, countryCode: string = 'USA'): boolean => {
    if (!phone) return false;

    // Simple regex mapping for common countries
    const patterns: Record<string, RegExp> = {
      'USA': /^\+?1?\d{10}$/,
      'IN': /^\+?91?\d{10}$/,
      'UK': /^\+?44?\d{10,11}$/,
      'CA': /^\+?1?\d{10}$/,
      'AU': /^\+?61?\d{9}$/,
    }

    // Default to generic international format +[1-9] followed by 6-14 digits
    const defaultPattern = /^\+?[1-9]\d{6,14}$/

    const pattern = patterns[countryCode] || defaultPattern
    return pattern.test(phone.replace(/[\s()-]/g, '')) // Strip format chars for check
  };

  const getPhonePlaceholder = (country: string) => {
    switch (country) {
      case 'IN': return '+91 98765 43210';
      case 'UK': return '+44 7911 123456';
      case 'AU': return '+61 412 345 678';
      default: return '+1 (555) 123-4567';
    }
  };

  const handleAddAdmin = () => {
    const newErrors: Record<string, string> = {};

    if (!newAdmin.firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }

    if (!newAdmin.lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    }

    if (!newAdmin.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!validateEmail(newAdmin.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!newAdmin.phone.trim()) {
      newErrors.phone = 'Phone is required';
    } else if (!validatePhone(newAdmin.phone, data.country)) {
      newErrors.phone = `Invalid phone number format for ${data.country || 'selected country'}`;
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Check for duplicate email
    const currentAdmins = data.administrators || [];
    if (currentAdmins.some(admin => admin.email === newAdmin.email)) {
      setErrors({ email: 'An administrator with this email already exists' });
      return;
    }

    // Add administrator
    onChange({
      administrators: [...currentAdmins, newAdmin]
    });

    // Reset form
    setNewAdmin({
      firstName: '',
      lastName: '',
      email: '',
      phone: ''
    });
    setErrors({});
  };

  const handleRemoveAdmin = (index: number) => {
    const currentAdmins = data.administrators || [];
    onChange({
      administrators: currentAdmins.filter((_, i) => i !== index)
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2 text-[#1E3A5F]">Tenant Administrators (Optional)</h3>
        <p className="text-sm text-muted-foreground">
          Add tenant administrators who will have administrative access to this tenant. You can skip this step and add administrators later.
        </p>
      </div>

      {/* Add Administrator Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add Administrator</CardTitle>
          <CardDescription>Enter the details of the tenant administrator</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName" className="text-foreground">
                First Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="firstName"
                value={newAdmin.firstName}
                onChange={(e) => setNewAdmin({ ...newAdmin, firstName: e.target.value })}
                placeholder="John"
                className={errors.firstName ? 'border-destructive' : ''}
              />
              {errors.firstName && (
                <p className="text-sm text-destructive">{errors.firstName}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="lastName" className="text-foreground">
                Last Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="lastName"
                value={newAdmin.lastName}
                onChange={(e) => setNewAdmin({ ...newAdmin, lastName: e.target.value })}
                placeholder="Doe"
                className={errors.lastName ? 'border-destructive' : ''}
              />
              {errors.lastName && (
                <p className="text-sm text-destructive">{errors.lastName}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email" className="text-foreground">
              Email <span className="text-red-500">*</span>
            </Label>
            <Input
              id="email"
              type="email"
              value={newAdmin.email}
              onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
              placeholder="john.doe@example.com"
              className={errors.email ? 'border-destructive' : ''}
            />
            {errors.email && (
              <p className="text-sm text-destructive">{errors.email}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone" className="text-foreground">
              Phone <span className="text-red-500">*</span>
            </Label>
            <Input
              id="phone"
              value={newAdmin.phone}
              onChange={(e) => setNewAdmin({ ...newAdmin, phone: e.target.value })}
              placeholder={getPhonePlaceholder(data.country || 'USA')}
              className={errors.phone ? 'border-destructive' : ''}
            />
            {errors.phone && (
              <p className="text-sm text-destructive">{errors.phone}</p>
            )}
            <p className="text-xs text-muted-foreground">
              Required for account recovery and security alerts.
            </p>
          </div>

          <Button onClick={handleAddAdmin} className="w-full bg-[#FF6B35] text-white hover:bg-[#FF6B35]/90">
            <Plus className="h-4 w-4 mr-2" />
            Add Administrator
          </Button>
        </CardContent>
      </Card>

      {/* List of Added Administrators */}
      {data.administrators && data.administrators.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Added Administrators ({data.administrators.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.administrators.map((admin, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">{admin.firstName} {admin.lastName}</p>
                    <p className="text-sm text-muted-foreground">{admin.email}</p>
                    <p className="text-sm text-muted-foreground">{admin.phone}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveAdmin(index)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
