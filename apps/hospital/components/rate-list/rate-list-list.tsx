"use client";

/**
 * Rate List Component
 * Location: apps/hospital/components/rate-list/rate-list-list.tsx
 * Requirements: 9.4-9.11, 11.1-11.10
 */

import { useState } from "react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Badge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@healthai/ui";
import {
  Loader2,
  Plus,
  Search,
  MoreHorizontal,
  Pencil,
  Trash2,
  List,
  Eye,
} from "lucide-react";
import { useRateLists, deleteRateList } from "@/lib/hooks/use-rate-list";
import type { RateListResponse } from "@/services/rate-list";
import { RateListForm } from "./rate-list-form";
import { RateListItemManager } from "./rate-list-item-manager";

export function RateListList() {
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingRateList, setEditingRateList] =
    useState<RateListResponse | null>(null);
  const [viewingItems, setViewingItems] = useState<RateListResponse | null>(
    null,
  );

  const { data, isLoading, mutate } = useRateLists({
    search: search || undefined,
    pageSize: 50,
  });

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this rate list?")) return;
    try {
      await deleteRateList(id);
      await mutate();
    } catch (error) {
      console.error("Failed to delete:", error);
    }
  };

  const handleEdit = (rateList: RateListResponse) => {
    setEditingRateList(rateList);
    setShowForm(true);
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditingRateList(null);
    mutate();
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  if (viewingItems) {
    return (
      <RateListItemManager
        rateList={viewingItems}
        onClose={() => setViewingItems(null)}
      />
    );
  }

  if (showForm) {
    return (
      <RateListForm rateList={editingRateList} onClose={handleFormClose} />
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <List className="h-5 w-5" />
              Rate Lists
            </CardTitle>
            <CardDescription>
              Manage pricing rate lists with multi-tier pricing
            </CardDescription>
          </div>
          <Button onClick={() => setShowForm(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Rate List
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search rate lists..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Applicable For</TableHead>
                <TableHead>Effective From</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[70px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.data?.map((rateList) => (
                <TableRow key={rateList.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{rateList.name}</div>
                      {rateList.isDefault && (
                        <Badge variant="outline" className="mt-1">
                          Default
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <code className="rounded bg-muted px-2 py-1 text-sm">
                      {rateList.code}
                    </code>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {rateList.applicableFor.map((app) => (
                        <Badge
                          key={app}
                          variant="secondary"
                          className="text-xs"
                        >
                          {app}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>{formatDate(rateList.effectiveFrom)}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{rateList.itemCount} items</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={rateList.isActive ? "default" : "secondary"}
                    >
                      {rateList.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => setViewingItems(rateList)}
                        >
                          <Eye className="mr-2 h-4 w-4" />
                          View Items
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleEdit(rateList)}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleDelete(rateList.id)}
                          className="text-destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
              {(!data?.data || data.data.length === 0) && (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-center text-muted-foreground"
                  >
                    No rate lists found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
