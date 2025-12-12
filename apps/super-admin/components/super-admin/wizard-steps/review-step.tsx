"use client";

import { StepProps } from "../tenant-onboarding-wizard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";

export function ReviewStep({ data }: StepProps) {

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2 text-[#1E3A5F]">Review & Submit</h3>
        <p className="text-sm text-muted-foreground">
          Review all information before creating the tenant. You can go back to any step to make changes.
        </p>
      </div>

      {/* Basic Details */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Basic Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm">
          <div className="grid grid-cols-3 gap-2">
            <span className="text-muted-foreground">Organization Name:</span>
            <span className="col-span-2 font-medium">{data.name}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <span className="text-muted-foreground">Type:</span>
            <span className="col-span-2 font-medium capitalize">{data.type}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <span className="text-muted-foreground">Email:</span>
            <span className="col-span-2 font-medium">{data.email}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <span className="text-muted-foreground">Phone:</span>
            <span className="col-span-2 font-medium">{data.phone}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <span className="text-muted-foreground">Address:</span>
            <span className="col-span-2 font-medium">
              {data.street}<br />
              {data.city}, {data.state} {data.zipCode}<br />
              {data.country}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <span className="text-muted-foreground">Timezone:</span>
            <span className="col-span-2 font-medium">{data.timezone}</span>
          </div>
        </CardContent>
      </Card>

      {/* Contacts */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Contacts</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div>
            <p className="font-medium mb-2">Primary Contact</p>
            <div className="grid gap-1 text-muted-foreground">
              <p>{data.primaryContact.name} {data.primaryContact.title && `(${data.primaryContact.title})`}</p>
              <p>{data.primaryContact.email}</p>
              <p>{data.primaryContact.phone}</p>
            </div>
          </div>
          
          {data.adminContact && data.adminContact.name && (
            <div>
              <p className="font-medium mb-2">Admin Contact</p>
              <div className="grid gap-1 text-muted-foreground">
                <p>{data.adminContact.name} {data.adminContact.title && `(${data.adminContact.title})`}</p>
                <p>{data.adminContact.email}</p>
                <p>{data.adminContact.phone}</p>
              </div>
            </div>
          )}
          
          {data.billingContact && data.billingContact.name && (
            <div>
              <p className="font-medium mb-2">Billing Contact</p>
              <div className="grid gap-1 text-muted-foreground">
                <p>{data.billingContact.name} {data.billingContact.title && `(${data.billingContact.title})`}</p>
                <p>{data.billingContact.email}</p>
                <p>{data.billingContact.phone}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Deployment Model */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Deployment Model</CardTitle>
        </CardHeader>
        <CardContent className="text-sm">
          <div className="grid grid-cols-3 gap-2">
            <span className="text-muted-foreground">Model:</span>
            <span className="col-span-2 font-medium capitalize">
              {data.deploymentModel || 'shared'}
            </span>
          </div>
          {data.deploymentModel === 'isolated' && (
            <div className="mt-3 p-3 bg-purple-50 rounded-md">
              <p className="text-xs text-purple-900">
                <strong>Note:</strong> This tenant will use an isolated deployment with dedicated database and portal instances.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Specialties */}
      {data.specialtyIds && data.specialtyIds.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Specialties</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <p className="text-muted-foreground">
              {data.specialtyIds.length} {data.specialtyIds.length === 1 ? 'specialty' : 'specialties'} selected
            </p>
          </CardContent>
        </Card>
      )}

      {/* Licenses */}
      {data.licenses && data.licenses.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Licenses</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <p className="text-muted-foreground">
              {data.licenses.length} {data.licenses.length === 1 ? 'license' : 'licenses'} selected
            </p>
          </CardContent>
        </Card>
      )}

      {/* Integrations */}
      {data.integrations && data.integrations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Integrations</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <p className="text-muted-foreground">
              {data.integrations.length} {data.integrations.length === 1 ? 'integration' : 'integrations'} selected
            </p>
          </CardContent>
        </Card>
      )}

      {/* Administrators */}
      {data.administrators && data.administrators.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Tenant Administrators</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <div className="space-y-2">
              {data.administrators.map((admin, index) => (
                <div key={index} className="text-muted-foreground">
                  <p className="font-medium text-foreground">{admin.firstName} {admin.lastName}</p>
                  <p>{admin.email}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

    </div>
  );
}
