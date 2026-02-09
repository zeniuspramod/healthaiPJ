/**
 * Queue Token Card
 * Location: apps/hospital/components/opd/queue/queue-token-card.tsx
 *
 * Displays a single queue token with patient name, token number,
 * priority badge, wait time estimate, and delay indicator.
 * Used within the queue dashboard status lanes.
 *
 * @module QueueTokenCard
 */

"use client";

import { Badge, Card, CardContent, Button } from "@healthai/ui";
import {
  User,
  Clock,
  AlertTriangle,
  Phone,
  Stethoscope,
  CheckCircle2,
} from "lucide-react";
import type { QueueTokenResponse } from "@/services/opd/queue";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Priority badge variant mapping */
const PRIORITY_VARIANTS: Record<
  string,
  "destructive" | "default" | "secondary"
> = {
  emergency: "destructive",
  urgent: "default",
  normal: "secondary",
};

/** Status icon mapping */
const STATUS_ICONS: Record<string, React.ReactNode> = {
  waiting: <Clock className="h-4 w-4" />,
  called: <Phone className="h-4 w-4" />,
  in_consultation: <Stethoscope className="h-4 w-4" />,
  completed: <CheckCircle2 className="h-4 w-4" />,
};

// =============================================================================
// TYPES
// =============================================================================

/** Props for the QueueTokenCard component */
interface QueueTokenCardProps {
  /** Queue token data to display */
  token: QueueTokenResponse;
  /** Optional callback when the card action button is clicked */
  onAction?: (tokenId: string, action: string) => void;
  /** Whether the action button is in a loading state */
  isActionLoading?: boolean;
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Formats wait time in minutes to a human-readable string
 *
 * @param minutes - Wait time in minutes (null if unavailable)
 * @returns Formatted string like "5 min", "1h 20m", or "—"
 */
function formatWaitTime(minutes: number | null): string {
  if (minutes === null || minutes === undefined) return "—";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return remaining > 0 ? `${hours}h ${remaining}m` : `${hours}h`;
}

/**
 * Returns the next action label based on current token status
 *
 * @param status - Current token status
 * @returns Action button label or null if no action available
 */
function getActionLabel(status: string): string | null {
  if (status === "waiting") return "Call";
  if (status === "called") return "Start Consult";
  if (status === "in_consultation") return "Complete";
  return null;
}

/**
 * Returns the next status for a given current status
 *
 * @param status - Current token status
 * @returns Next status string or null if terminal
 */
function getNextStatus(status: string): string | null {
  if (status === "waiting") return "called";
  if (status === "called") return "in_consultation";
  if (status === "in_consultation") return "completed";
  return null;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Queue token card displaying patient info, priority, and wait time
 *
 * Shows token number, patient name, priority badge, estimated wait time,
 * delay indicator, and an action button for status transitions.
 *
 * @component
 * @param {QueueTokenCardProps} props - Token data and action handler
 *
 * @example
 * ```tsx
 * <QueueTokenCard
 *   token={tokenData}
 *   onAction={(id, action) => handleAction(id, action)}
 * />
 * ```
 */
export function QueueTokenCard({
  token,
  onAction,
  isActionLoading,
}: QueueTokenCardProps) {
  const actionLabel = getActionLabel(token.status);
  const nextStatus = getNextStatus(token.status);

  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardContent className="p-3">
        <TokenHeader token={token} />
        <TokenDetails token={token} />
        {actionLabel && nextStatus && onAction && (
          <div className="mt-2 pt-2 border-t">
            <Button
              size="sm"
              variant="outline"
              className="w-full"
              disabled={isActionLoading}
              onClick={() => onAction(token.id, nextStatus)}
            >
              {actionLabel}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Token header with token number, priority badge, and delay indicator
 *
 * @component
 * @param props - Queue token data
 */
function TokenHeader({ token }: { token: QueueTokenResponse }) {
  return (
    <div className="flex items-center justify-between mb-2">
      <div className="flex items-center gap-2">
        <span className="font-mono font-bold text-sm">
          {token.displayToken}
        </span>
        {STATUS_ICONS[token.status]}
      </div>
      <div className="flex items-center gap-1">
        {token.isDelayed && (
          <Badge variant="destructive" className="text-xs px-1.5 py-0">
            <AlertTriangle className="h-3 w-3 mr-0.5" />
            Delayed
          </Badge>
        )}
        <Badge
          variant={PRIORITY_VARIANTS[token.priority] ?? "secondary"}
          className="text-xs capitalize"
        >
          {token.priority}
        </Badge>
      </div>
    </div>
  );
}

/**
 * Token details with patient name, provider, and wait time
 *
 * @component
 * @param props - Queue token data
 */
function TokenDetails({ token }: { token: QueueTokenResponse }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5 text-sm">
        <User className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="truncate font-medium">
          {token.patientName ?? "Unknown Patient"}
        </span>
      </div>
      {token.providerName && (
        <p className="text-xs text-muted-foreground truncate pl-5">
          Dr. {token.providerName}
        </p>
      )}
      {token.status === "waiting" && (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground pl-5">
          <Clock className="h-3 w-3" />
          <span>Est. wait: {formatWaitTime(token.estimatedWaitMinutes)}</span>
        </div>
      )}
      {token.counterNumber && (
        <p className="text-xs text-muted-foreground pl-5">
          Room: {token.counterNumber}
        </p>
      )}
    </div>
  );
}
