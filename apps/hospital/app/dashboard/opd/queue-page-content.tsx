/**
 * Queue Page Content
 * Location: apps/hospital/app/dashboard/opd/queue-page-content.tsx
 *
 * Client component assembling the QueueDashboard with a check-in
 * dialog. Keeps the server-rendered page.tsx thin while providing
 * the interactive dashboard and modal check-in form.
 *
 * @module QueuePageContent
 */

"use client";

import { useState, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Button,
} from "@healthai/ui";
import { UserPlus } from "lucide-react";
import { QueueDashboard } from "@/components/opd/queue/queue-dashboard";
import { AppointmentCheckInForm } from "@/components/appointments/check-in-form";

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Queue page content with dashboard and check-in dialog
 *
 * Renders the real-time queue dashboard and provides a dialog trigger
 * for the appointment check-in form. The dialog closes automatically
 * on successful check-in.
 *
 * @component
 *
 * @example
 * ```tsx
 * <QueuePageContent />
 * ```
 */
export function QueuePageContent() {
  const [checkInOpen, setCheckInOpen] = useState(false);

  const handleCheckInSuccess = useCallback(() => {
    setCheckInOpen(false);
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <Dialog open={checkInOpen} onOpenChange={setCheckInOpen}>
          <DialogTrigger asChild>
            <Button>
              <UserPlus className="h-4 w-4 mr-2" />
              Check In Patient
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Patient Check-In</DialogTitle>
            </DialogHeader>
            <AppointmentCheckInForm onSuccess={handleCheckInSuccess} />
          </DialogContent>
        </Dialog>
      </div>
      <QueueDashboard />
    </div>
  );
}
