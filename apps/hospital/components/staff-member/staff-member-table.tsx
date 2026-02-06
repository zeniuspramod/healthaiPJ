/**
 * StaffMember Table Sub-Components
 * Location: apps/hospital/components/staff-member/staff-member-table.tsx
 * Requirements: 6.1, 6.2, 6.3, 6.4
 */

"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Button,
  Badge,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@healthai/ui";
import {
  Building2,
  Phone,
  Mail,
  MoreHorizontal,
  ShieldCheck,
  ShieldOff,
  UserCog,
  KeyRound,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type {
  StaffMemberResponse,
  StaffStatus,
} from "@/services/staff-member/staff-member.contract";
import { formatDate } from "@/lib/infrastructure/india-formatters";

// =============================================================================
// CONSTANTS
// =============================================================================

const STATUS_VARIANTS: Record<
  StaffStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  active: "default",
  on_leave: "secondary",
  suspended: "destructive",
  terminated: "outline",
};

const STATUS_LABELS: Record<StaffStatus, string> = {
  active: "Active",
  on_leave: "On Leave",
  suspended: "Suspended",
  terminated: "Terminated",
};

// =============================================================================
// TYPES
// =============================================================================

export interface StaffAccessCallbacks {
  onGrantAccess?: (staffMember: StaffMemberResponse) => void;
  onRevokeAccess?: (staffMember: StaffMemberResponse) => void;
  onManageRoles?: (staffMember: StaffMemberResponse) => void;
}

// =============================================================================
// ACCESS STATUS BADGE
// =============================================================================

export function AccessStatusBadge({ hasAccess }: { hasAccess: boolean }) {
  if (hasAccess) {
    return (
      <Badge
        variant="default"
        className="bg-green-100 text-green-800 hover:bg-green-100"
      >
        <ShieldCheck className="h-3 w-3 mr-1" />
        Has Access
      </Badge>
    );
  }
  return (
    <Badge
      variant="secondary"
      className="bg-gray-100 text-gray-600 hover:bg-gray-100"
    >
      <ShieldOff className="h-3 w-3 mr-1" />
      No Access
    </Badge>
  );
}

// =============================================================================
// QUICK ACTIONS MENU
// =============================================================================

function StaffQuickActions({
  item,
  onGrantAccess,
  onRevokeAccess,
  onManageRoles,
}: { item: StaffMemberResponse } & StaffAccessCallbacks) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" onClick={(e) => e.stopPropagation()}>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        {item.hasSystemAccess ? (
          <>
            <DropdownMenuItem onClick={() => onManageRoles?.(item)}>
              <UserCog className="h-4 w-4 mr-2" />
              Manage Roles
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onRevokeAccess?.(item)}
              variant="destructive"
            >
              <ShieldOff className="h-4 w-4 mr-2" />
              Revoke Access
            </DropdownMenuItem>
          </>
        ) : (
          <DropdownMenuItem onClick={() => onGrantAccess?.(item)}>
            <KeyRound className="h-4 w-4 mr-2" />
            Grant Access
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// =============================================================================
// TABLE
// =============================================================================

export function StaffMemberTable({
  items,
  onRowClick,
  ...callbacks
}: {
  items: StaffMemberResponse[];
  onRowClick: (id: string) => void;
} & StaffAccessCallbacks) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Employee ID</TableHead>
          <TableHead>Name</TableHead>
          <TableHead>Category</TableHead>
          <TableHead>Department</TableHead>
          <TableHead>Contact</TableHead>
          <TableHead>Joining Date</TableHead>
          <TableHead>Access</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="w-[50px]" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <StaffMemberRow
            key={item.id}
            item={item}
            onRowClick={onRowClick}
            {...callbacks}
          />
        ))}
      </TableBody>
    </Table>
  );
}

function StaffMemberRow({
  item,
  onRowClick,
  ...callbacks
}: {
  item: StaffMemberResponse;
  onRowClick: (id: string) => void;
} & StaffAccessCallbacks) {
  return (
    <TableRow
      className="cursor-pointer hover:bg-muted/50"
      onClick={() => onRowClick(item.id)}
    >
      <TableCell className="font-mono text-sm">{item.employeeId}</TableCell>
      <TableCell>
        <div>
          <div className="font-medium">{item.fullName}</div>
          <div className="text-xs text-muted-foreground">
            {item.designation}
          </div>
        </div>
      </TableCell>
      <TableCell>
        <Badge variant="outline" className="capitalize">
          {item.category.replace("_", " ")}
        </Badge>
      </TableCell>
      <TableCell>
        {item.departmentName ? (
          <div className="flex items-center gap-1">
            <Building2 className="h-3 w-3 text-muted-foreground" />
            <span className="text-sm">{item.departmentName}</span>
          </div>
        ) : (
          <span className="text-muted-foreground">-</span>
        )}
      </TableCell>
      <TableCell>
        <div className="text-sm space-y-0.5">
          <div className="flex items-center gap-1">
            <Phone className="h-3 w-3 text-muted-foreground" />
            <span>+91 {item.phone}</span>
          </div>
          {item.email && (
            <div className="flex items-center gap-1 text-muted-foreground text-xs">
              <Mail className="h-3 w-3" />
              <span>{item.email}</span>
            </div>
          )}
        </div>
      </TableCell>
      <TableCell className="text-sm">{formatDate(item.joiningDate)}</TableCell>
      <TableCell>
        <AccessStatusBadge hasAccess={item.hasSystemAccess} />
      </TableCell>
      <TableCell>
        <Badge variant={STATUS_VARIANTS[item.status]}>
          {STATUS_LABELS[item.status]}
        </Badge>
      </TableCell>
      <TableCell>
        <StaffQuickActions item={item} {...callbacks} />
      </TableCell>
    </TableRow>
  );
}

// =============================================================================
// PAGINATION
// =============================================================================

export function StaffMemberPagination({
  page,
  pageSize,
  pagination,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  pagination: {
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
  onPageChange: (page: number) => void;
}) {
  return (
    <div className="flex items-center justify-between mt-4">
      <p className="text-sm text-muted-foreground">
        Showing {(page - 1) * pageSize + 1} to{" "}
        {Math.min(page * pageSize, pagination.total)} of {pagination.total}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={!pagination.hasPrevious}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-sm">
          Page {page} of {pagination.totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={!pagination.hasNext}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
