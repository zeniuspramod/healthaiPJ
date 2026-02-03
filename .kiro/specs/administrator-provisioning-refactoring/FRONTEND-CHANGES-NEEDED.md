# Frontend Changes Needed for Password Reset API

**Date**: 2026-02-02  
**Status**: 📋 ANALYSIS COMPLETE

---

## Overview

The **administrator-initiated** password reset API (in super-admin portal) has been refactored to use a simpler, more secure flow. The backend now always generates a reset token and sends an email with a reset link. The frontend needs to be updated to match this new behavior.

**Note**: This document covers the **super-admin portal** password reset functionality. The **healthai portal** has a separate user-facing password reset flow (`/api/auth/reset-password`) which is working correctly and does NOT need changes.

---

## Two Different Password Reset Flows

### 1. User-Facing Password Reset (healthai portal) ✅ NO CHANGES NEEDED

**Location**: `apps/healthai/app/api/auth/reset-password/route.ts`

**Flow**:

1. User clicks "Forgot Password"
2. User enters email
3. System sends reset link via email
4. User clicks link and sets new password
5. ✅ This flow is working correctly

**Status**: ✅ **NO CHANGES NEEDED** - This is a different flow and is working correctly.

### 2. Admin-Initiated Password Reset (super-admin portal) ❌ NEEDS UPDATES

**Location**: `apps/super-admin/app/api/tenants/[id]/admins/[userId]/reset-password/route.ts`

**Flow**:

1. Super admin clicks "Reset Password" for a tenant administrator
2. System generates reset token
3. System sends email with reset link to administrator
4. Administrator clicks link and sets new password
5. ❌ Frontend needs updates to match new API

**Status**: ❌ **FRONTEND UPDATES NEEDED** - See below for details.

---

## Backend Changes (Already Complete)

### Old API Behavior

```typescript
POST /api/tenants/[id]/admins/[userId]/reset-password
Body: {
  generatePassword: boolean,
  customPassword?: string,
  sendEmail: boolean
}

Response: {
  success: boolean,
  emailSent: boolean,
  password: string  // Could be link or password
}
```

### New API Behavior

```typescript
POST /api/tenants/[id]/admins/[userId]/reset-password
Body: (none - no body needed)

Response: {
  success: boolean,
  emailSent: true,  // Always true
  resetLink: string,  // Full reset link
  expiresAt: Date,
  message: string,
  note: string
}
```

---

## Frontend Files That Need Updates

### 1. ✅ tenant-administrators-list.tsx (ALREADY CORRECT!)

**Location**: `apps/super-admin/components/super-admin/tenant-administrators-list.tsx`

**Current Code** (lines 118-125):

```typescript
const response = await fetch(
  `/api/tenants/${tenantId}/admins/${resettingAdmin.id}/reset-password`,
  {
    method: "POST",
  },
);
```

**Status**: ✅ **NO CHANGES NEEDED**

This component is already correct! It:

- Doesn't send any request body
- Shows a simple confirmation dialog
- Displays a success message that email was sent
- Doesn't try to display or copy a password

---

### 2. ❌ tenant-admin-password-reset-dialog.tsx (NEEDS MAJOR UPDATES)

**Location**: `apps/super-admin/components/super-admin/tenant-admin-password-reset-dialog.tsx`

**Current Behavior**:

- Has tabs for "Generate Password" vs "Custom Password"
- Sends `generatePassword`, `customPassword`, `sendEmail` in request body
- Expects `password` in response
- Shows password to copy after reset

**New Behavior Should Be**:

- Remove all password generation/custom password UI
- Remove `sendEmail` toggle (always sends email)
- Don't send any request body
- Show success message with reset link expiration
- Explain that user will receive email with reset link

**Required Changes**:

#### A. Remove Unused State

```typescript
// REMOVE these:
const [activeTab, setActiveTab] = useState("generate");
const [generatedPassword, setGeneratedPassword] = useState("");
const [customPassword, setCustomPassword] = useState("");
const [confirmPassword, setConfirmPassword] = useState("");
const [sendEmail, setSendEmail] = useState(true);
const [showPassword, setShowPassword] = useState(false);
const [showConfirmPassword, setShowConfirmPassword] = useState(false);
const [passwordStrength, setPasswordStrength] =
  useState<PasswordStrengthResult | null>(null);

// KEEP only:
const [isLoading, setIsLoading] = useState(false);
const [resetResult, setResetResult] = useState<{
  success: boolean;
  emailSent: boolean;
  expiresAt?: Date;
  resetLink?: string;
} | null>(null);
```

#### B. Simplify Dialog Content

```typescript
// REPLACE the entire Tabs section with:
<div className="space-y-4 py-4">
  <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
    <Mail className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
    <div className="space-y-1">
      <p className="font-medium text-blue-900">Password Reset Email</p>
      <p className="text-sm text-blue-700">
        A password reset email will be sent to <strong>{admin.email}</strong>
      </p>
      <p className="text-sm text-blue-700">
        The administrator will receive a secure link to set a new password.
        The link will expire in 1 hour.
      </p>
    </div>
  </div>

  <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
    <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
    <div className="space-y-1">
      <p className="font-medium text-amber-900">Important</p>
      <p className="text-sm text-amber-700">
        The administrator must click the link in the email to set their new password.
        They will not be able to log in until they complete this step.
      </p>
    </div>
  </div>
</div>
```

#### C. Simplify API Call

```typescript
const handlePasswordReset = async () => {
  if (!admin) return;

  setIsLoading(true);
  try {
    const response = await fetch(
      `/api/tenants/${tenantId}/admins/${admin.id}/reset-password`,
      {
        method: "POST",
        // No body needed!
      },
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || "Failed to reset password");
    }

    const result = await response.json();

    // Show success
    toast({
      title: "Success",
      description: `Password reset email sent to ${admin.email}`,
    });

    // Close dialog and refresh
    onSuccess?.();
    onOpenChange(false);
  } catch (error) {
    console.error("Error resetting password:", error);
    toast({
      title: "Error",
      description:
        error instanceof Error ? error.message : "Failed to reset password",
      variant: "destructive",
    });
  } finally {
    setIsLoading(false);
  }
};
```

#### D. Update Success View (if keeping it)

```typescript
// If you want to show a success view before closing:
if (resetResult) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-green-600">
            <CheckCircle className="h-5 w-5" />
            Password Reset Email Sent
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="bg-green-50 text-green-800 p-4 rounded-md">
            <div className="flex gap-3">
              <Mail className="h-5 w-5 mt-0.5 flex-shrink-0" />
              <div className="space-y-1">
                <p className="font-medium">Email sent successfully</p>
                <p className="text-sm">
                  {admin?.name} will receive an email at <strong>{admin?.email}</strong> with
                  instructions to reset their password.
                </p>
                <p className="text-sm mt-2">
                  The reset link will expire at: <strong>{new Date(resetResult.expiresAt!).toLocaleString()}</strong>
                </p>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={() => {
            setResetResult(null)
            onSuccess?.()
            onOpenChange(false)
          }}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```

---

## Summary of Changes

### Files to Update

1. ✅ **tenant-administrators-list.tsx** - NO CHANGES NEEDED (already correct)
2. ❌ **tenant-admin-password-reset-dialog.tsx** - NEEDS MAJOR SIMPLIFICATION

### Changes to tenant-admin-password-reset-dialog.tsx

**Remove**:

- ❌ Password generation UI
- ❌ Custom password input
- ❌ Password strength validation
- ❌ Send email toggle
- ❌ Password display/copy functionality
- ❌ Tabs for generate vs custom

**Keep/Add**:

- ✅ Simple confirmation dialog
- ✅ Email notification message
- ✅ Success toast
- ✅ Optional success view with expiration time

**Benefits**:

- 🔒 More secure (no passwords shown in UI)
- 🎯 Simpler UX (one-click reset)
- ✅ Consistent with activation flow
- 📧 Self-service for administrators
- 🧹 Much less code to maintain

---

## Testing Checklist

After making changes:

1. ✅ Click "Reset Password" button
2. ✅ Confirm in dialog
3. ✅ Verify success toast appears
4. ✅ Check that email is sent (if email configured)
5. ✅ Verify administrator receives email with reset link
6. ✅ Click reset link and set new password
7. ✅ Login with new password

---

## Migration Notes

**Breaking Changes**:

- Super admins can no longer set custom passwords for tenant administrators
- Super admins can no longer see/copy the generated password
- All password resets now require email verification

**Why These Changes**:

- **Security**: Passwords are never exposed in the UI or logs
- **Compliance**: Better audit trail (email sent, link clicked, password set)
- **Self-Service**: Administrators set their own passwords
- **Consistency**: Same flow as initial activation

---

## Status

📋 **ANALYSIS COMPLETE**  
🔧 **READY FOR IMPLEMENTATION**

The frontend changes are straightforward - mainly removing complexity rather than adding it. The new flow is simpler, more secure, and more consistent with modern authentication practices.
