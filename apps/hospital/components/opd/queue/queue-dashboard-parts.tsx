/**
 * Queue Dashboard Sub-Components
 * Location: apps/hospital/components/opd/queue/queue-dashboard-parts.tsx
 *
 * Internal sub-components for the queue dashboard: header with "Call Next",
 * summary stats cards, status lanes with token cards, loading skeleton,
 * and error state.
 *
 * @module QueueDashboardParts
 */

"use client";

import { useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Skeleton,
} from "@healthai/ui";
import { Users, Clock, PhoneCall, AlertCircle, Timer } from "lucide-react";
import type {
  QueueDashboardResponse,
  QueueTokenResponse,
  UpdateTokenStatus,
} from "@/services/opd/queue";
import { useUpdateTokenStatus } from "@/lib/hooks/use-opd-queue";
import { QueueTokenCard } from "./queue-token-card";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Status lane configuration matching QueueDashboardResponse keys */
const LANE_CONFIG = [
  { key: "waiting" as const, label: "Waiting", color: "border-yellow-400" },
  { key: "called" as const, label: "Called", color: "border-blue-400" },
  {
    key: "inConsultation" as const,
    label: "In Consultation",
    color: "border-purple-400",
  },
  { key: "completed" as const, label: "Completed", color: "border-green-400" },
];

// =============================================================================
// DASHBOARD HEADER
// =============================================================================

/** Props for the DashboardHeader component */
interface DashboardHeaderProps {
  onCallNext: () => void;
  isCallingNext: boolean;
  hasProvider: boolean;
  waitingCount: number;
}

/**
 * Dashboard header with title and "Call Next" action button
 *
 * @component
 * @param {DashboardHeaderProps} props - Call-next handler and state
 *
 * @example
 * ```tsx
 * <DashboardHeader onCallNext={fn} isCallingNext={false} hasProvider waitingCount={5} />
 * ```
 */
export function DashboardHeader({
  onCallNext,
  isCallingNext,
  hasProvider,
  waitingCount,
}: DashboardHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">OPD Queue</h2>
        <p className="text-sm text-muted-foreground">
          Today&apos;s real-time queue management
        </p>
      </div>
      <Button
        onClick={onCallNext}
        disabled={isCallingNext || !hasProvider || waitingCount === 0}
        size="lg"
      >
        <PhoneCall className="h-4 w-4 mr-2" />
        {isCallingNext ? "Calling..." : "Call Next"}
      </Button>
    </div>
  );
}

// =============================================================================
// SUMMARY STATS
// =============================================================================

/**
 * Summary statistics cards showing queue metrics
 *
 * Displays total patients today, waiting count, average wait time,
 * and longest current wait.
 *
 * @component
 * @param props - Dashboard summary data
 *
 * @example
 * ```tsx
 * <SummaryStats summary={data.summary} />
 * ```
 */
export function SummaryStats({
  summary,
}: {
  summary: QueueDashboardResponse["summary"];
}) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <StatCard
        icon={<Users className="h-4 w-4" />}
        label="Total Today"
        value={summary.totalToday}
      />
      <StatCard
        icon={<Clock className="h-4 w-4" />}
        label="Waiting"
        value={summary.waitingCount}
        highlight={summary.waitingCount > 10}
      />
      <StatCard
        icon={<Timer className="h-4 w-4" />}
        label="Avg Wait"
        value={formatMinutes(summary.avgWaitMinutes)}
      />
      <StatCard
        icon={<AlertCircle className="h-4 w-4" />}
        label="Longest Wait"
        value={formatMinutes(summary.longestWaitMinutes)}
        highlight={Boolean(
          summary.longestWaitMinutes && summary.longestWaitMinutes > 30,
        )}
      />
    </div>
  );
}

// =============================================================================
// STATUS LANES
// =============================================================================

/** Props for the StatusLanes component */
interface StatusLanesProps {
  data: QueueDashboardResponse;
  onMutate: () => void;
}

/**
 * Status lanes displaying tokens grouped by status
 *
 * Renders four columns (waiting, called, in-consultation, completed)
 * each containing token cards with action buttons.
 *
 * @component
 * @param {StatusLanesProps} props - Dashboard data and mutate callback
 *
 * @example
 * ```tsx
 * <StatusLanes data={dashboardData} onMutate={mutate} />
 * ```
 */
export function StatusLanes({ data, onMutate }: StatusLanesProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {LANE_CONFIG.map((lane) => (
        <StatusLane
          key={lane.key}
          label={lane.label}
          color={lane.color}
          tokens={data[lane.key]}
          onMutate={onMutate}
        />
      ))}
    </div>
  );
}

// =============================================================================
// LOADING & ERROR STATES
// =============================================================================

/**
 * Loading skeleton for the queue dashboard
 *
 * @component
 */
export function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-lg" />
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-64 rounded-lg" />
        ))}
      </div>
    </div>
  );
}

/**
 * Error state display for the queue dashboard
 *
 * @component
 * @param props - Error message to display
 */
export function ErrorState({ message }: { message: string }) {
  return (
    <Card className="border-destructive">
      <CardContent className="flex items-center gap-3 p-6">
        <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0" />
        <div>
          <p className="font-medium text-destructive">Failed to load queue</p>
          <p className="text-sm text-muted-foreground">{message}</p>
        </div>
      </CardContent>
    </Card>
  );
}

// =============================================================================
// INTERNAL SUB-COMPONENTS
// =============================================================================

/**
 * Single status lane column with header and token cards
 *
 * @component
 * @param props - Lane label, color, tokens, and mutate callback
 */
function StatusLane({
  label,
  color,
  tokens,
  onMutate,
}: {
  label: string;
  color: string;
  tokens: QueueTokenResponse[];
  onMutate: () => void;
}) {
  return (
    <Card className={`border-t-4 ${color}`}>
      <CardHeader className="pb-2 pt-3 px-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">{label}</CardTitle>
          <span className="text-xs text-muted-foreground font-mono">
            {tokens.length}
          </span>
        </div>
      </CardHeader>
      <CardContent className="px-3 pb-3 space-y-2 max-h-[500px] overflow-y-auto">
        {tokens.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-4">
            No tokens
          </p>
        ) : (
          tokens.map((token) => (
            <TokenCardWithAction
              key={token.id}
              token={token}
              onMutate={onMutate}
            />
          ))
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Token card wrapper that handles status update actions
 *
 * @component
 * @param props - Token data and mutate callback
 */
function TokenCardWithAction({
  token,
  onMutate,
}: {
  token: QueueTokenResponse;
  onMutate: () => void;
}) {
  const { trigger, isMutating } = useUpdateTokenStatus(token.id);

  const handleAction = useCallback(
    async (_tokenId: string, nextStatus: string) => {
      await trigger({
        status: nextStatus as UpdateTokenStatus["status"],
      });
      onMutate();
    },
    [trigger, onMutate],
  );

  return (
    <QueueTokenCard
      token={token}
      onAction={handleAction}
      isActionLoading={isMutating}
    />
  );
}

/**
 * Single stat card for the summary row
 *
 * @component
 * @param props - Icon, label, value, and optional highlight flag
 */
function StatCard({
  icon,
  label,
  value,
  highlight,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  highlight?: boolean;
}) {
  return (
    <Card>
      <CardContent className="p-3">
        <div className="flex items-center gap-2 text-muted-foreground mb-1">
          {icon}
          <span className="text-xs">{label}</span>
        </div>
        <p
          className={`text-xl font-bold ${highlight ? "text-destructive" : ""}`}
        >
          {value}
        </p>
      </CardContent>
    </Card>
  );
}

/**
 * Formats minutes to a display string
 *
 * @param minutes - Minutes value or null
 * @returns Formatted string like "12 min" or "—"
 */
function formatMinutes(minutes: number | null): string {
  if (minutes === null || minutes === undefined) return "—";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return remaining > 0 ? `${hours}h ${remaining}m` : `${hours}h`;
}
