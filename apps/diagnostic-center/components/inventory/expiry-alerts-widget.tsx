"use client";

import { useMemo } from "react";
import useSWR from "swr";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@healthai/ui";
import { Badge } from "@healthai/ui";
import { Button } from "@healthai/ui";
import { Clock, ArrowRight, AlertCircle } from "lucide-react";
import Link from "next/link";

interface ExpiringBatch {
  id: string;
  itemName: string;
  itemSku: string;
  batchNumber: string;
  expiryDate: string;
  remainingQuantity: number;
  unit: string;
}

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export function ExpiryAlertsWidget() {
  const { data, error, isLoading, mutate } = useSWR(
    "/api/inventory/expiring?days=30",
    fetcher,
    {
      refreshInterval: 60000, // Refresh every minute
      revalidateOnFocus: true,
    },
  );

  // Extract batches from items and get top 5
  const batches = useMemo(() => {
    if (!data) return [];

    const expiringBatches: ExpiringBatch[] = [];
    data.forEach((item: any) => {
      item.batches?.forEach((batch: any) => {
        expiringBatches.push({
          id: batch.id,
          itemName: item.name,
          itemSku: item.sku,
          batchNumber: batch.batchNumber,
          expiryDate: batch.expiryDate,
          remainingQuantity: batch.remainingQuantity,
          unit: item.unit,
        });
      });
    });
    return expiringBatches.slice(0, 5);
  }, [data]);

  const getDaysUntilExpiry = (expiryDate: string) => {
    const days = Math.ceil(
      (new Date(expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
    );
    return days;
  };

  const getExpiryBadge = (days: number) => {
    if (days < 0) return <Badge className="bg-red-700">Expired</Badge>;
    if (days <= 7) return <Badge className="bg-red-600">{days}d</Badge>;
    if (days <= 30) return <Badge className="bg-yellow-600">{days}d</Badge>;
    return <Badge className="bg-orange-600">{days}d</Badge>;
  };

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Clock className="h-4 w-4 text-yellow-600" />
            Expiry Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center gap-2 py-4">
            <AlertCircle className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Failed to load alerts
            </p>
            <Button variant="outline" size="sm" onClick={() => mutate()}>
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Expiry Alerts</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Loading...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4 text-yellow-600" />
              Expiry Alerts
            </CardTitle>
            <CardDescription className="text-xs">
              Items expiring in 30 days
            </CardDescription>
          </div>
          <Badge className="bg-yellow-600">{batches.length}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        {batches.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No items expiring soon
          </p>
        ) : (
          <div className="space-y-3">
            {batches.map((batch) => {
              const days = getDaysUntilExpiry(batch.expiryDate);
              return (
                <div
                  key={batch.id}
                  className="flex items-center justify-between"
                >
                  <div className="flex-1">
                    <p className="text-sm font-medium">{batch.itemName}</p>
                    <p className="text-xs text-muted-foreground">
                      Batch: {batch.batchNumber} • {batch.itemSku}
                    </p>
                  </div>
                  <div className="text-right flex items-center gap-2">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        {batch.remainingQuantity} {batch.unit}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(batch.expiryDate).toLocaleDateString()}
                      </p>
                    </div>
                    {getExpiryBadge(days)}
                  </div>
                </div>
              );
            })}
            <Link href="/dashboard/inventory?filter=expiring">
              <Button variant="outline" size="sm" className="w-full mt-2">
                View All
                <ArrowRight className="h-3 w-3 ml-2" />
              </Button>
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
